/*
 * "Size It Up": estimating a real size before calculating (inspired by Magnitudle).
 * Pure logic: the data a post carries, the estimation score and the automatic feedback.
 * The teacher can tune the score thresholds here, in one place.
 */

/** Error (%) at or below which an estimate gets full marks. */
export const EST_FULL_PCT = 6;
/** Error (%) at or above which an estimate gets no marks. Between the two the score falls linearly. */
export const EST_ZERO_PCT = 50;
/** Full marks for one estimate. */
export const EST_MAX = 100;

/** What is estimated. Only "length" is built; "angle" and "area" are reserved for later. */
export type EstimateKind = "length";
export const ESTIMATE_KINDS: EstimateKind[] = ["length"];

/** Reference silhouettes with a known size (drawn blue). */
export type RefShape = "orang" | "pintu" | "meja";
export const REF_SHAPES: RefShape[] = ["orang", "pintu", "meja"];

/** Target silhouettes (drawn red, resized by the students). */
export type TargetShape = "tiang" | "pohon" | "gedung" | "tandon" | "pintu" | "papan" | "lapangan" | "ramp" | "pita";
export const TARGET_SHAPES: TargetShape[] = ["tiang", "pohon", "gedung", "tandon", "pintu", "papan", "lapangan", "ramp", "pita"];

/**
 * Optional block on a post. Posts without it play exactly as before.
 * `value` is the real size; the slider runs from range[0] to range[1] (same unit).
 */
export interface PostEstimate {
  kind: EstimateKind;
  /** What the students estimate, as a noun phrase: "panjang lapangan basket". */
  what: string;
  unit: string;
  value: number;
  ref: { name: string; size: number; shape: RefShape };
  target: { shape: TargetShape };
  range: [number, number];
}

/** Absolute error in percent of the real value. */
export const estError = (guess: number, real: number): number => (Math.abs(guess - real) / real) * 100;

/** Estimation score: full up to EST_FULL_PCT, linear down to 0 at EST_ZERO_PCT. Whole points. */
export function estScore(errPct: number): number {
  if (!isFinite(errPct)) return 0;
  if (errPct <= EST_FULL_PCT) return EST_MAX;
  if (errPct >= EST_ZERO_PCT) return 0;
  return Math.round((EST_MAX * (EST_ZERO_PCT - errPct)) / (EST_ZERO_PCT - EST_FULL_PCT));
}

/** Indonesian number: comma decimal, at most `d` decimals, no trailing zeros. */
export const idNum = (v: number, d = 2): string => {
  const r = Math.round(v * 10 ** d) / 10 ** d;
  const [i, f] = String(Math.abs(r)).split(".");
  return (r < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (f ? "," + f : "");
};

/** Vertical targets are judged by height ("terlalu pendek/tinggi"), the rest by length. */
export const isVertical = (s: TargetShape): boolean => s === "tiang" || s === "pohon" || s === "gedung" || s === "tandon" || s === "pintu";

/** The automatic one-sentence reflection after the reveal (no typing needed). */
export function estFeedback(e: PostEstimate, guess: number): string {
  const err = estError(guess, e.value), ratio = e.value / e.ref.size;
  const refName = e.ref.name.toLowerCase();
  const compare = ratio >= 1.15
    ? `${capital(e.what)} kira-kira ${idNum(ratio, 1)} kali ${refName} (±${idNum(e.ref.size)} ${e.unit}).`
    : ratio <= 0.87
      ? `${capital(e.what)} kira-kira ${idNum(ratio * 100, 0)}% dari ${refName} (±${idNum(e.ref.size)} ${e.unit}).`
      : `${capital(e.what)} hampir sama dengan ${refName} (±${idNum(e.ref.size)} ${e.unit}).`;
  if (err <= EST_FULL_PCT) return `Tebakanmu sangat dekat (galat ${idNum(err, 0)}%). ${compare}`;
  const big = guess > e.value;
  const dir = isVertical(e.target.shape) ? (big ? "terlalu tinggi" : "terlalu pendek") : (big ? "terlalu panjang" : "terlalu pendek");
  return `Tebakanmu ${idNum(err, 0)}% ${dir}. Coba bandingkan dengan ${refName} (±${idNum(e.ref.size)} ${e.unit}): ${lower(compare)}`;
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** A locked estimate in a group's progress. */
export interface EstimateState { guess: number; err: number; score: number }

/** Team summary: total estimation points and the mean error over the estimates made. */
export function estSummary(list: (EstimateState | null | undefined)[]): { count: number; score: number; meanErr: number | null } {
  const done = list.filter((x): x is EstimateState => !!x);
  return {
    count: done.length,
    score: done.reduce((a, x) => a + x.score, 0),
    meanErr: done.length ? done.reduce((a, x) => a + x.err, 0) / done.length : null,
  };
}

const isNum = (v: unknown): v is number => typeof v === "number" && isFinite(v);

/** Problems with an estimate block, in Indonesian for the teacher (empty when fine). */
export function estimateProblems(e: unknown): string[] {
  if (e === undefined) return [];
  const q = e as Partial<PostEstimate> | null;
  if (!q || typeof q !== "object") return ["blok estimasi rusak."];
  const out: string[] = [];
  if (!ESTIMATE_KINDS.includes(q.kind as EstimateKind)) out.push(`estimasi: jenis "${String(q.kind)}" belum didukung (hanya "length").`);
  if (typeof q.what !== "string" || !q.what.trim() || q.what.length > 60) out.push("estimasi: yang ditebak (what) wajib diisi, maksimal 60 karakter.");
  if (typeof q.unit !== "string" || !q.unit.trim() || q.unit.length > 10) out.push("estimasi: satuan wajib diisi.");
  if (!isNum(q.value) || q.value <= 0) out.push("estimasi: ukuran sebenarnya harus angka positif.");
  const r = q.ref;
  if (!r || typeof r.name !== "string" || !r.name.trim() || r.name.length > 30 || !isNum(r.size) || r.size <= 0 || !REF_SHAPES.includes(r.shape))
    out.push(`estimasi: pembanding perlu nama, ukuran positif, dan siluet (${REF_SHAPES.join(", ")}).`);
  if (!q.target || !TARGET_SHAPES.includes(q.target.shape)) out.push(`estimasi: siluet objek harus salah satu dari ${TARGET_SHAPES.join(", ")}.`);
  const g = q.range;
  if (!Array.isArray(g) || g.length !== 2 || !isNum(g[0]) || !isNum(g[1]) || g[0] <= 0 || g[0] >= g[1]) out.push("estimasi: rentang slider harus dua angka positif, yang kedua lebih besar.");
  else if (isNum(q.value) && (q.value < g[0] || q.value > g[1])) out.push("estimasi: ukuran sebenarnya harus berada di dalam rentang slider.");
  return out;
}
