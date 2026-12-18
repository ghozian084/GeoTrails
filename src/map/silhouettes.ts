import { isVertical, type PostEstimate, type RefShape, type TargetShape } from "../core/estimate";

/*
 * Simple self-drawn silhouettes for "Size It Up": a blue reference with a known size and a
 * red target the students resize. Pure SVG strings, no DOM. The scale is fixed per post
 * (from the slider range), so only the target changes while guessing; no metre scale is drawn.
 */

export const SCENE_W = 1000, SCENE_H = 560;
/** Ground line. */
export const GROUND = 500;
const TOP = 50, REF_X = 110, TARGET_X = 240, RIGHT = 970;
export const REF_COLOR = "#1F5FA8", TARGET_COLOR = "#C0392B", GHOST_COLOR = "#1B1B1B";
const RAMP_DEG = 20;

/** Pixels per unit for a post: the largest slider value (or the reference) still fits. */
export function sceneScale(e: PostEstimate): number {
  const maxV = Math.max(e.range[1], e.ref.size), h = GROUND - TOP, w = RIGHT - TARGET_X;
  switch (e.target.shape) {
    case "lapangan": return Math.min((w - 50) / e.range[1], h / e.ref.size);
    case "papan": case "pita": return Math.min(w / e.range[1], h / e.ref.size);
    case "ramp": return Math.min(w / (e.range[1] * Math.cos((RAMP_DEG * Math.PI) / 180)), h / maxV);
    case "gedung": case "tandon": return Math.min(h / maxV, w / (0.8 * e.range[1]));
    default: return h / maxV;
  }
}

const r = (v: number) => Math.round(v * 10) / 10;

/** Reference silhouette standing at x (left edge), `s` = its size in pixels. */
export function refSvg(shape: RefShape, x: number, s: number, c = REF_COLOR): string {
  const G = GROUND;
  if (shape === "pintu") {
    const w = s * 0.43;
    return `<rect x="${r(x)}" y="${r(G - s)}" width="${r(w)}" height="${r(s)}" rx="2" fill="${c}"/><circle cx="${r(x + w * 0.82)}" cy="${r(G - s * 0.48)}" r="${r(Math.max(2, s * 0.025))}" fill="#fff"/>`;
  }
  if (shape === "meja") {
    const w = s * 1.6, t = Math.max(3, s * 0.08), leg = Math.max(3, s * 0.07);
    return `<rect x="${r(x)}" y="${r(G - s)}" width="${r(w)}" height="${r(t)}" fill="${c}"/><rect x="${r(x + w * 0.06)}" y="${r(G - s)}" width="${r(leg)}" height="${r(s)}" fill="${c}"/><rect x="${r(x + w * 0.94 - leg)}" y="${r(G - s)}" width="${r(leg)}" height="${r(s)}" fill="${c}"/>`;
  }
  // orang: head, body, legs; total height s.
  const hw = s * 0.26, cx = x + hw / 2;
  return `<circle cx="${r(cx)}" cy="${r(G - s * 0.91)}" r="${r(s * 0.09)}" fill="${c}"/>
    <rect x="${r(cx - hw / 2)}" y="${r(G - s * 0.8)}" width="${r(hw)}" height="${r(s * 0.38)}" rx="${r(s * 0.05)}" fill="${c}"/>
    <rect x="${r(cx - hw / 2 + s * 0.015)}" y="${r(G - s * 0.45)}" width="${r(hw * 0.42)}" height="${r(s * 0.45)}" fill="${c}"/>
    <rect x="${r(cx + hw / 2 - s * 0.015 - hw * 0.42)}" y="${r(G - s * 0.45)}" width="${r(hw * 0.42)}" height="${r(s * 0.45)}" fill="${c}"/>`;
}

/** Width a reference silhouette takes, to place the target after it. */
export const refWidth = (shape: RefShape, s: number): number => (shape === "meja" ? s * 1.6 : shape === "pintu" ? s * 0.43 : s * 0.26);

/**
 * Target silhouette starting at x, `s` = the estimated dimension in pixels (height for
 * vertical shapes, length for the others). `ghost` draws only a dashed outline.
 */
export function targetSvg(shape: TargetShape, x: number, s: number, c = TARGET_COLOR, ghost = false, lift = 70): string {
  const G = GROUND;
  const paint = ghost ? `fill="none" stroke="${c}" stroke-width="3" stroke-dasharray="8 6"` : `fill="${c}"`;
  switch (shape) {
    case "tiang": {
      const w = Math.max(5, s * 0.025);
      return `<rect x="${r(x)}" y="${r(G - s)}" width="${r(w)}" height="${r(s)}" ${paint}/><rect x="${r(x + w)}" y="${r(G - s)}" width="${r(Math.max(14, s * 0.16))}" height="${r(Math.max(9, s * 0.1))}" ${paint}/><rect x="${r(x - 10)}" y="${G - 8}" width="${r(w + 20)}" height="8" ${paint}/>`;
    }
    case "pohon": {
      const tw = Math.max(5, s * 0.09), cw = s * 0.62, cx = x + cw / 2;
      return `<rect x="${r(cx - tw / 2)}" y="${r(G - s * 0.5)}" width="${r(tw)}" height="${r(s * 0.5)}" ${paint}/><ellipse cx="${r(cx)}" cy="${r(G - s * 0.68)}" rx="${r(cw / 2)}" ry="${r(s * 0.32)}" ${paint}/>`;
    }
    case "gedung": {
      const w = s * 0.8, floors = Math.max(1, Math.min(8, Math.round(s / 70)));
      const win = ghost ? "" : Array.from({ length: floors }, (_, i) => `<rect x="${r(x + w * 0.15)}" y="${r(G - s + (s / floors) * (i + 0.3))}" width="${r(w * 0.7)}" height="${r((s / floors) * 0.35)}" fill="#fff" opacity=".55"/>`).join("");
      return `<rect x="${r(x)}" y="${r(G - s)}" width="${r(w)}" height="${r(s)}" ${paint}/>${win}`;
    }
    case "tandon": {
      const w = s * 0.8, ry = Math.max(3, w * 0.12);
      return `<rect x="${r(x)}" y="${r(G - s + ry)}" width="${r(w)}" height="${r(s - ry)}" ${paint}/><ellipse cx="${r(x + w / 2)}" cy="${r(G - s + ry)}" rx="${r(w / 2)}" ry="${r(ry)}" ${paint}/>`;
    }
    case "pintu": {
      const w = s * 0.43;
      return `<rect x="${r(x)}" y="${r(G - s)}" width="${r(w)}" height="${r(s)}" rx="2" ${paint}/>${ghost ? "" : `<circle cx="${r(x + w * 0.82)}" cy="${r(G - s * 0.48)}" r="${r(Math.max(2, s * 0.025))}" fill="#fff"/>`}`;
    }
    case "papan": {
      // Board on two legs; `lift` (the leg height) follows the scene's scale, so it gives no false clue.
      const h = s / 3, bottom = G - lift;
      return `<rect x="${r(x)}" y="${r(bottom - h)}" width="${r(s)}" height="${r(h)}" rx="3" ${paint}/><rect x="${r(x + s * 0.08)}" y="${r(bottom)}" width="5" height="${r(lift)}" ${paint}/><rect x="${r(x + s * 0.92 - 5)}" y="${r(bottom)}" width="5" height="${r(lift)}" ${paint}/>`;
    }
    case "lapangan": {
      // A court seen slightly from above: a strip whose front edge is the estimated length.
      const d = 46, sk = 40;
      return `<path d="M${r(x)} ${G} L${r(x + s)} ${G} L${r(x + s + sk)} ${G - d} L${r(x + sk)} ${G - d} Z" ${paint}/>${ghost ? "" : `<line x1="${r(x + s / 2)}" y1="${G}" x2="${r(x + s / 2 + sk)}" y2="${G - d}" stroke="#fff" stroke-width="3"/>`}`;
    }
    case "ramp": {
      const a = (RAMP_DEG * Math.PI) / 180, w = s * Math.cos(a), h = s * Math.sin(a);
      return `<path d="M${r(x)} ${G} L${r(x + w)} ${G} L${r(x + w)} ${r(G - h)} Z" ${paint}/>${ghost ? "" : `<line x1="${r(x)}" y1="${G}" x2="${r(x + w)}" y2="${r(G - h)}" stroke="#fff" stroke-width="4"/>`}`;
    }
    case "pita":
    default: {
      // A tape on the ground with a stake at each end.
      return `<rect x="${r(x)}" y="${G - 9}" width="${r(s)}" height="9" ${paint}/><rect x="${r(x - 3)}" y="${G - 34}" width="6" height="34" ${paint}/><rect x="${r(x + s - 3)}" y="${G - 34}" width="6" height="34" ${paint}/>`;
    }
  }
}

/** The target for a post at `value` (in the post's unit), placed and scaled like the scene. */
export function drawTarget(e: PostEstimate, value: number, ghost = false): string {
  const s = sceneScale(e);
  return targetSvg(e.target.shape, targetX(e, s), value * s, ghost ? GHOST_COLOR : TARGET_COLOR, ghost, e.ref.size * s * 0.4);
}

/** Where the target starts: right of the reference, with a gap. */
export const targetX = (e: PostEstimate, scale: number): number => Math.max(TARGET_X, REF_X + refWidth(e.ref.shape, e.ref.size * scale) + 40);

/** The whole scene: ground, the reference, a faint line at the reference's height, and the target at `value`. */
export function sceneSvg(e: PostEstimate, value: number, opts: { ghost?: number; label?: string } = {}): string {
  const s = sceneScale(e), refPx = e.ref.size * s;
  const guide = isVertical(e.target.shape) ? `<line x1="40" y1="${r(GROUND - refPx)}" x2="${RIGHT}" y2="${r(GROUND - refPx)}" stroke="${REF_COLOR}" stroke-width="1.5" stroke-dasharray="4 6" opacity=".45"/>` : "";
  // The guess stays as a dark dashed outline drawn over the target, so it shows on top of the red.
  const ghost = opts.ghost != null ? `<g class="siu-ghost">${drawTarget(e, opts.ghost, true)}</g>` : "";
  // Lengths along the ground need little height: crop the empty sky.
  const top = isVertical(e.target.shape) || e.target.shape === "papan" ? 0 : Math.max(0, Math.min(GROUND - refPx - 40, GROUND - 230));
  return `<svg viewBox="0 ${r(top)} ${SCENE_W} ${r(SCENE_H - top)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${opts.label ?? "Siluet pembanding dan objek"}">
    <rect x="0" y="${GROUND}" width="${SCENE_W}" height="${SCENE_H - GROUND}" fill="#8E9A8F" opacity=".35"/><line x1="0" y1="${GROUND}" x2="${SCENE_W}" y2="${GROUND}" stroke="#56645B" stroke-width="2"/>
    ${guide}<g class="siu-ref">${refSvg(e.ref.shape, REF_X, refPx)}</g><g class="siu-target" data-target>${drawTarget(e, value)}</g>${ghost}</svg>`;
}
