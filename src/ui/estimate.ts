import { estError, estFeedback, estScore, idNum, type EstimateState, type PostEstimate } from "../core/estimate";
import { sceneScale, sceneSvg, targetSvg, targetX } from "../map/silhouettes";
import { esc } from "./dom";

/*
 * "Size It Up" screens inside the post window: Tebak (resize the red silhouette, lock once),
 * Ungkap (animated reveal with the error and score), and the summary card shown while the
 * group calculates (Hitung) with the automatic Refleksi once the post is done.
 */

/** Slider positions (the slider never shows metres while guessing). */
const STEPS = 400;
/** Fine adjustment of the +/- buttons, in slider positions. */
const FINE = 2;

const STAGES = ["Jelajah", "Tebak", "Ungkap", "Hitung", "Refleksi"];

/** The five stages, with the current one marked. */
export function stepsHtml(active: number): string {
  return `<ol class="siu-steps" aria-label="Tahap pos">${STAGES.map((s, i) =>
    `<li class="${i < active ? "done" : i === active ? "now" : ""}"${i === active ? ` aria-current="step"` : ""}><span>${i + 1}</span>${s}</li>`).join("")}</ol>`;
}

const valueAt = (e: PostEstimate, pos: number) => e.range[0] + ((e.range[1] - e.range[0]) * pos) / STEPS;

/** Formatted size: two decimals below 10, one below 100, whole numbers above. */
export const fmtSize = (v: number, unit: string): string => `${idNum(v, v < 10 ? 2 : v < 100 ? 1 : 0)} ${unit}`;

/** Starting slider position per post, kept while the window is open; never close to the answer. */
const starts = new Map<string, number>();
function startPos(key: string, e: PostEstimate): number {
  let pos = starts.get(key);
  if (pos == null) {
    for (let i = 0; i < 30; i++) {
      pos = Math.round(STEPS * (0.1 + Math.random() * 0.8));
      if (estError(valueAt(e, pos), e.value) >= 25) break;
    }
    starts.set(key, pos!);
  }
  return pos!;
}

/** The silhouettes for the media column: the target at the slider's start (Tebak) or at the guess (Ungkap). */
export function sceneHtml(key: string, e: PostEstimate, st: EstimateState | null): string {
  const svg = st
    ? sceneSvg(e, st.guess, { ghost: st.guess, label: `Tebakan dan ukuran sebenarnya ${e.what}` })
    : sceneSvg(e, valueAt(e, startPos(key, e)), { label: `Siluet ${e.ref.name.toLowerCase()} dan ${e.what}` });
  return `<div class="frame siu-scene" id="siuScene">${svg}</div>`;
}

/** Body of the Tebak stage; `look` is a small copy of the post's picture (Jelajah). */
export function guessHtml(key: string, e: PostEstimate, look = ""): string {
  const pos = startPos(key, e);
  return `${stepsHtml(1)}
    <section class="siu" aria-labelledby="siuQ">
      ${look ? `<div class="siu-look">${look}</div>` : ""}
      <h3 id="siuQ" class="siu-q">Tebak ukuran: ${esc(e.what)}</h3>
      <p class="siu-how">Geser sampai siluet <b class="siu-red">merah</b> terlihat seukuran ${esc(e.what)} yang sebenarnya, dibandingkan dengan ${esc(e.ref.name.toLowerCase())} (<b class="siu-blue">biru</b>, ±${idNum(e.ref.size)} ${esc(e.unit)}). Angka tebakanmu baru muncul setelah dikunci.</p>
      <div class="siu-ctl">
        <button type="button" class="btn siu-step" id="siuMinus" aria-label="Perkecil sedikit">−</button>
        <input type="range" id="siuRange" min="0" max="${STEPS}" step="1" value="${pos}" aria-label="Ukuran siluet merah" aria-valuetext="${valueText(pos)}">
        <button type="button" class="btn siu-step" id="siuPlus" aria-label="Perbesar sedikit">+</button>
      </div>
      <div class="siu-lock"><button type="button" class="btn tape" id="siuLock">Kunci jawaban</button><small>Satu kali kunci per pos. Setelah itu ukuran sebenarnya ditampilkan.</small></div>
    </section>`;
}

/** Screen-reader text for the slider: position only, no metres. */
const valueText = (pos: number) => `posisi ${Math.round((pos / STEPS) * 100)} dari 100`;

/** Wire the Tebak controls; `onLock` gets the guessed size. */
export function bindGuess(key: string, e: PostEstimate, onLock: (guess: number) => void): void {
  const range = document.getElementById("siuRange") as HTMLInputElement;
  const target = document.querySelector<SVGGElement>("#siuScene [data-target]")!;
  const s = sceneScale(e), tx = targetX(e, s);
  const draw = () => {
    const pos = +range.value;
    starts.set(key, pos);
    range.setAttribute("aria-valuetext", valueText(pos));
    target.innerHTML = targetSvg(e.target.shape, tx, valueAt(e, pos) * s);
  };
  range.addEventListener("input", draw);
  const nudge = (d: number) => { range.value = String(Math.max(0, Math.min(STEPS, +range.value + d))); draw(); };
  document.getElementById("siuMinus")!.onclick = () => nudge(-FINE);
  document.getElementById("siuPlus")!.onclick = () => nudge(FINE);
  document.getElementById("siuLock")!.onclick = () => { starts.delete(key); onLock(valueAt(e, +range.value)); };
}

/** The locked estimate for a guess. */
export function lockEstimate(e: PostEstimate, guess: number): EstimateState {
  const err = estError(guess, e.value);
  return { guess, err, score: estScore(err) };
}

/** Body of the Ungkap stage. */
export function revealHtml(e: PostEstimate, st: EstimateState): string {
  const dir = st.guess > e.value ? "lebih besar" : st.guess < e.value ? "lebih kecil" : "tepat";
  return `${stepsHtml(2)}
    <section class="siu" aria-labelledby="siuR">
      <h3 id="siuR" class="siu-q">Ungkap: ${esc(e.what)}</h3>
      <p class="siu-legend"><span class="siu-key ghost"></span>tebakanmu <span class="siu-key real"></span>ukuran sebenarnya</p>
      <dl class="siu-nums" id="siuNums">
        <div><dt>Tebakanmu</dt><dd>${fmtSize(st.guess, esc(e.unit))}</dd></div>
        <div><dt>Sebenarnya</dt><dd>${fmtSize(e.value, esc(e.unit))}</dd></div>
        <div><dt>Galat</dt><dd>${idNum(st.err, 1)}%</dd></div>
        <div class="siu-score"><dt>Skor estimasi</dt><dd>${st.score}</dd></div>
      </dl>
      <p class="siu-dir" aria-live="polite">Tebakanmu ${dir === "tepat" ? "tepat sama" : `${idNum(st.err, 0)}% ${dir}`} dari ukuran sebenarnya.</p>
      <div class="row"><button type="button" class="btn primary" id="siuNext">Lanjut ke soal</button></div>
    </section>`;
}

/** Grow or shrink the red silhouette from the guess to the real size, then show the numbers. */
export function animateReveal(e: PostEstimate, st: EstimateState, onNext: () => void): void {
  const target = document.querySelector<SVGGElement>("#siuScene [data-target]")!, nums = document.getElementById("siuNums")!;
  const s = sceneScale(e), tx = targetX(e, s);
  document.getElementById("siuNext")!.onclick = onNext;
  const reduce = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const end = () => { target.innerHTML = targetSvg(e.target.shape, tx, e.value * s); nums.classList.add("shown"); };
  if (reduce) { end(); return; }
  const t0 = performance.now(), dur = 1100;
  const frame = (t: number) => {
    if (!target.isConnected) return;
    const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
    target.innerHTML = targetSvg(e.target.shape, tx, (st.guess + (e.value - st.guess) * ease) * s);
    if (k < 1) requestAnimationFrame(frame); else end();
  };
  requestAnimationFrame(frame);
}

/** Compact card above the question (Hitung), with the automatic Refleksi once the post is done. */
export function estCardHtml(e: PostEstimate, st: EstimateState, done: boolean): string {
  return `${stepsHtml(done ? 4 : 3)}
    <div class="siu-card">
      <div class="siu-card-row"><span>Estimasi ${esc(e.what)}</span><span>Tebakan <b>${fmtSize(st.guess, esc(e.unit))}</b> · sebenarnya <b>${fmtSize(e.value, esc(e.unit))}</b> · galat <b>${idNum(st.err, 1)}%</b> · skor <b>${st.score}</b></span></div>
      ${done ? `<p class="siu-refl"><b>Refleksi</b> ${esc(estFeedback(e, st.guess))}</p>` : ""}
    </div>`;
}
