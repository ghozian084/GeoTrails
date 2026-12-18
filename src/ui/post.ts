import type { Game } from "../render2d/game";
import { closeness, CLOSENESS_MSG, percentDiff } from "../core/compare";
import { grade } from "../core/grade";
import { isPanorama } from "../core/image";
import { parseNumber } from "../core/parseNumber";
import { greenScore, HINT_COST, orangeScore } from "../core/score";
import type { Zone } from "../core/types";
import { calcHtml, mountCalc } from "./calculator";
import { $, esc, fmt, toast } from "./dom";
import { mountPano } from "./panorama";
import { SCENES } from "./scenes";
import { photoFor } from "../map/photos";
import { control } from "../map/control";
import { app, isGateDone, map, persist, S } from "../map/session";
import { maybeFinish } from "./finish";
import { updateHud } from "./hud";
import { renderFigure } from "../map/figures";
import { animateReveal, bindGuess, estCardHtml, guessHtml, lockEstimate, revealHtml, sceneHtml } from "./estimate";
import { sceneSvg } from "../map/silhouettes";

/*
 * Post modal for the Peta app: the original src/ui/post.ts adapted to maps with any number
 * of posts. Pos 0 is the gate and has free hints, as in the original trail.
 */
const isFreePost = (id: number) => id === 0;

/** Max length of a worksheet note. */
const WORK_MAX = 2000;

let game: Game;
export const setGame = (g: Game): void => { game = g; };

let cur: number | null = null, openedAt = 0;
/** Feedback for the last non-green check, shown until revised or locked. */
let lastFb: { id: number; zone: Zone; title: string; msg: string } | null = null;

/** Posts opened from a scanned QR card: the field measurement can be saved before the post is solved. */
const fieldPosts = new Set<number>();

/** "Size It Up": the post whose reveal (Ungkap) is on screen. */
let revealing: number | null = null;

export function openPost(id: number, opts: { field?: boolean } = {}): void {
  if (control().locked.has(id)) { toast(`Pos ${id} sedang dikunci guru.`); return; }
  if (opts.field) fieldPosts.add(id);
  if (id > 0 && !isGateDone() && !fieldPosts.has(id)) { toast(`Selesaikan Pos 0 (${app.posts[0].title}) dulu`); return; }
  game.stop(); cur = id; openedAt = Date.now(); renderPost(); $("postOv").hidden = false;
  setTimeout(() => {
    const ph = document.getElementById("phys") as HTMLInputElement | null, i = document.getElementById("ans") as HTMLInputElement | null;
    const guess = document.getElementById("siuRange");
    if (guess) guess.focus(); else if (opts.field && ph) ph.focus(); else if (i && !i.disabled) i.focus();
  }, 50);
}

export function closePost(): void {
  if (cur == null) return;
  const st = S().posts[cur];
  st.time += Math.round((Date.now() - openedAt) / 1000);
  cur = null; revealing = null; $("postOv").hidden = true; persist(); updateHud(); game.resetPrompt(); game.focus(); maybeFinish();
}

export function closeAll(): void {
  if (!$("postOv").hidden) closePost();
  $("logOv").hidden = true; $("finOv").hidden = true;
}

function renderPost(): void {
  const id = cur!;
  const p = app.posts[id], st = S().posts[id], done = !!st.result, free = isFreePost(id);
  // Opened from a QR card before Pos 0 is done: only the field measurement, the answer waits.
  const field = fieldPosts.has(id), gated = id > 0 && !isGateDone(), noAnswer = done || gated;
  const mp = map().posts[id], photo = photoFor(map().id, mp.uid);
  // Illustration when there is no photo: the teacher's template figure, else the built-in scene (Basic).
  const fig = mp.figure ? renderFigure(mp.figure, p.title) : "";
  // Size It Up: once the estimate is locked, a post without a picture shows the silhouettes at the real size.
  const e = p.estimate, est = st.est ?? null;
  const stage = e && !done && !gated && !est ? "guess" : e && est && revealing === id ? "reveal" : null;
  const scene = fig ? () => fig : mp.scene != null ? SCENES[mp.scene] : e && est ? () => sceneSvg(e, e.value, { label: `Siluet ${e.what}` }) : undefined;
  // A wide photo becomes a panorama; otherwise the built-in illustration, if this post has one.
  const pano = photo ? isPanorama(photo.w, photo.h) : !!scene && !fig && p.media === "pano";
  const media = pano
    ? `<div class="pano" id="pano"><span class="badge">PANORAMA 360°</span><div class="ctl"><button type="button" data-l aria-label="Putar kiri">◀</button><button type="button" data-z>Perbesar</button><button type="button" data-r aria-label="Putar kanan">▶</button></div></div>`
    : photo ? `<div class="frame"><img src="${esc(photo.url)}" alt="Foto ${esc(p.title)}"></div>`
    : scene ? `<div class="frame">${scene()}</div>`
    : `<div class="frame no-photo"><div><b>Foto belum tersedia</b><span>Bayangkan objeknya atau amati langsung: ${esc(p.place || p.title)}</span></div></div>`;
  const hintsHtml = p.hints.slice(0, st.hints).map((h, i) => `<div class="hint"><b>P${i + 1}</b>${esc(h)}</div>`).join("");
  const canHint = st.hints < p.hints.length && !noAnswer;
  let fbHtml = "";
  if (done) {
    fbHtml = `<div class="fb ${st.result}"><b>${st.result === "green" ? "Tepat. Pos selesai." : "Jawaban dikunci (mendekati)."}</b><div>Jawabanmu: <b style="font-family:var(--f-mono)">${fmt(st.answer)} ${esc(p.unit)}</b> · Poin: <b>${st.score}</b></div><div style="font-size:14px;color:var(--muted)">Model rujukan: ${esc(p.key)}</div><div class="row"><button class="btn primary" id="closeBtn">Kembali ke peta</button></div></div>`;
  } else if (lastFb && lastFb.id === id) {
    fbHtml = `<div class="fb ${lastFb.zone}"><b>${lastFb.title}</b><div>${esc(lastFb.msg)}</div>${lastFb.zone === "orange" ? `<div class="row"><button class="btn" id="reviseBtn">Revisi jawaban</button><button class="btn tape" id="lockBtn">Kunci jawaban (${orangeScore(st.hints, free)} poin)</button></div>` : ""}</div>`;
  }
  const physHtml = `<form class="phys" id="physForm">
        <h3><label for="phys">Fisik: hasil ukur di lapangan</label></h3>
        <small>${done ? "Saat trail fisik, ukur objek ini lalu simpan hasilnya untuk dibandingkan dengan jawaban virtualmu." : "Kamu memindai kartu QR pos ini. Ukur objeknya, simpan hasilnya, lalu bandingkan dengan jawaban virtualmu."}</small>
        <div class="answer">
          <div class="inp"><input id="phys" inputmode="decimal" autocomplete="off" placeholder="hasil ukur" aria-label="Hasil ukur dalam ${esc(p.unit)}" value="${st.physical != null ? esc(fmt(st.physical)) : ""}"><span class="unit">${esc(p.unit)}</span></div>
          <button class="btn" type="submit">Simpan</button>
        </div>
        <div class="phys-out" id="physOut" aria-live="polite">${esc(physSummary(st.answer, st.physical, p.unit))}</div>
      </form>`;
  const value = done ? esc(fmt(st.answer)) : (st.attempts.length && lastFb && lastFb.id === id ? esc(fmt(st.attempts[st.attempts.length - 1])) : "");
  const mediaHtml = `<div class="media"><div class="media-in">${media}<div class="cap"><span>${photo ? "Foto" : scene ? "Ilustrasi pengganti foto" : "Tanpa foto"} · ${esc(p.place)}</span><span>Data di foto belum tentu semuanya dipakai</span></div></div></div>`;
  const head = `<header><span class="chip">POS ${p.id}</span>${field ? `<span class="chip field-chip">Kartu QR</span>` : ""}<h2 id="ptitle">${esc(p.title)}</h2><button class="x" id="xBtn" aria-label="Tutup">×</button></header>
      <div class="concept">${esc(p.concept)}</div>`;
  const mountMedia = () => {
    if (!pano) return;
    if (photo) mountPano($("pano"), photo.url, photo.w / photo.h, p.focus);
    else mountPano($("pano"), "data:image/svg+xml;charset=utf-8," + encodeURIComponent(scene!()), 4, p.focus);
  };
  if (stage && e) {
    // Tebak (resize and lock once) or Ungkap (animated reveal); the question waits.
    // The silhouettes take the large media column; the post's picture shrinks into the body (Jelajah).
    const look = stage !== "guess" ? "" : photo ? `<img src="${esc(photo.url)}" alt="Foto ${esc(p.title)}">` : scene ? scene() : "";
    $("post").innerHTML = `<div class="media"><div class="media-in">${sceneHtml(mp.uid, e, stage === "reveal" ? est : null)}<div class="cap"><span><b class="siu-blue">Biru</b>: ${esc(e.ref.name)} · <b class="siu-red">Merah</b>: ${esc(e.what)}</span><span>${esc(p.place)}</span></div></div></div><div class="body">${head}${stage === "guess" ? guessHtml(mp.uid, e, look) : revealHtml(e, est!)}</div>`;
    $("post").setAttribute("aria-labelledby", "ptitle");
    $("xBtn").onclick = closePost;
    if (stage === "guess") {
      bindGuess(mp.uid, e, (guess) => {
        if (st.est) return;
        st.est = lockEstimate(e, guess); revealing = id;
        persist(); updateHud(); renderPost();
        document.getElementById("siuNext")?.focus();
      });
    } else animateReveal(e, est!, () => { revealing = null; renderPost(); document.getElementById("ans")?.focus(); });
    return;
  }
  $("post").innerHTML = `
    ${mediaHtml}
    <div class="body">
      ${head}
      ${e && est ? estCardHtml(e, est, done) : ""}
      <p class="task">${esc(p.task)}</p>
      <p class="note">${esc(p.note)}</p>
      ${field && !done ? physHtml : ""}
      ${gated ? `<p class="note field-gate">Jawaban virtual pos ini terbuka setelah Pos 0 (${esc(app.posts[0].title)}) selesai. Hasil ukur di lapangan sudah bisa disimpan.</p>` : ""}
      <form class="answer" id="ansForm">
        <div class="inp"><input id="ans" inputmode="decimal" autocomplete="off" placeholder="jawabanmu" aria-label="Jawaban dalam ${esc(p.unit)}" ${noAnswer ? "disabled" : ""} value="${value}"><span class="unit">${esc(p.unit)}</span></div>
        <button class="btn primary" type="submit" ${noAnswer ? "disabled" : ""}>Periksa</button>
        <button class="btn" type="button" id="calcBtn" aria-controls="calc">Kalkulator</button>
      </form>
      ${calcHtml(!noAnswer)}
      ${fbHtml}
      ${done ? physHtml : ""}
      <div class="hints">
        <h3><span>Petunjuk</span><span class="attempts">${st.attempts.length} percobaan · ${st.hints} petunjuk</span></h3>
        ${hintsHtml}
        ${canHint ? `<button class="btn ghost" id="hintBtn" type="button">Buka petunjuk ${st.hints + 1} ${free ? "(gratis)" : `(−${HINT_COST} poin)`}</button>` : ""}
      </div>
      <div class="work">
        <h3><label for="work">Lembar kerja</label><span class="attempts" id="workMsg">${st.work ? "Tersimpan" : ""}</span></h3>
        <textarea id="work" maxlength="${WORK_MAX}" placeholder="Tulis model dan langkah hitung kelompokmu. Tandai data yang kamu taksir dari foto, misalnya: tinggi tandon ≈ 1,2 × tinggi Pak Satpam (taksiran).">${esc(st.work)}</textarea>
        <small>Tersimpan otomatis di laptop ini dan ikut ke log CSV. Jangan menulis data pribadi.</small>
      </div>
    </div>`;
  $("post").setAttribute("aria-labelledby", "ptitle");
  mountMedia();
  $("xBtn").onclick = closePost;
  if ($("closeBtn")) $("closeBtn").onclick = closePost;
  if ($("hintBtn")) $("hintBtn").onclick = () => { st.hints++; persist(); renderPost(); };
  if ($("reviseBtn")) $("reviseBtn").onclick = () => { lastFb = null; renderPost(); $("ans").focus(); };
  if ($("lockBtn")) $("lockBtn").onclick = () => { st.result = "orange"; st.score = orangeScore(st.hints, free); lastFb = null; persist(); updateHud(); renderPost(); };
  $("ansForm").addEventListener("submit", (e) => { e.preventDefault(); if (!noAnswer) check(); });
  if (done || field) {
    // Saves while typing; the error only shows on an explicit save.
    const commit = (showError: boolean) => {
      const raw = $<HTMLInputElement>("phys").value.trim();
      const v = parseNumber(raw);
      if (raw && !(isFinite(v) && v > 0)) { if (showError) $("physOut").textContent = "Tulis hasil ukur berupa angka positif, misalnya 12,4."; return; }
      st.physical = raw ? v : null;
      persist();
      $("physOut").textContent = physSummary(st.answer, st.physical, p.unit);
    };
    $("phys").addEventListener("input", () => commit(false));
    $("physForm").addEventListener("submit", (e) => { e.preventDefault(); commit(true); });
  }
  mountCalc((v) => { const i = $<HTMLInputElement>("ans"); i.value = v; i.focus(); });
  $("work").addEventListener("input", (e) => {
    st.work = (e.target as HTMLTextAreaElement).value.slice(0, WORK_MAX);
    persist();
    $("workMsg").textContent = "Tersimpan";
  });
}

/** One-line comparison of the virtual answer with the physical measurement. */
function physSummary(answer: number | null, physical: number | null, unit: string): string {
  const d = percentDiff(answer, physical);
  if (d == null) return "";
  const dir = Math.abs(d) < 0.05 ? "sama dengan" : d > 0 ? "lebih besar dari" : "lebih kecil dari";
  return `Jawaban virtual ${fmt(answer)} ${unit} ${dir} hasil fisik${Math.abs(d) < 0.05 ? "" : ` sebesar ${fmt(Math.abs(d), 1)}%`}. ${CLOSENESS_MSG[closeness(d)]}`;
}

function check(): void {
  const id = cur!;
  const p = app.posts[id], st = S().posts[id], free = isFreePost(id);
  const v = parseNumber($<HTMLInputElement>("ans").value);
  if (!isFinite(v)) { lastFb = { id, zone: "red", title: "Belum terbaca", msg: "Tulis jawaban berupa angka saja, misalnya 12,5." }; renderPost(); return; }
  st.attempts.push(v); st.answer = v;
  const { zone, error } = grade(p, v);
  if (zone === "green") { st.result = "green"; st.score = greenScore(st.hints, free); lastFb = null; persist(); updateHud(); renderPost(); return; }
  const def = zone === "orange"
    ? "Hasilmu dekat dengan rentang yang diharapkan. Periksa pembulatan atau taksiranmu, lalu revisi atau kunci jawaban ini."
    : "Hasilmu masih jauh dari rentang yang diharapkan. Periksa lagi model, data yang dipakai, dan satuannya.";
  lastFb = { id, zone, title: zone === "orange" ? "Mendekati" : "Belum tepat", msg: error ? error.m : def };
  persist(); renderPost();
}
