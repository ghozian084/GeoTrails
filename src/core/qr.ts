import qrcode from "qrcode-generator";

/*
 * QR cards for the physical trail. A card's QR holds a link to the student page with the map and
 * the post (and, when the map comes from a class or a session, its code), so scanning it in the
 * field opens that post on the group's device. The QR is drawn as SVG by a bundled library: no
 * internet needed to make or print the cards.
 */

export interface FieldLink { map: string; pos: number; code: string | null }

/** Link for one post: `<base>?map=<id>&pos=<n>[&kode=<code>]`. */
export function fieldLink(base: string, mapId: string, pos: number, code?: string | null): string {
  const q = new URLSearchParams({ map: mapId, pos: String(pos) });
  if (code) q.set("kode", code);
  return `${base}?${q.toString()}`;
}

/** Read a scanned link's query (location.search). Null when it does not name a map and a post. */
export function parseFieldLink(search: string): FieldLink | null {
  const q = new URLSearchParams(search);
  const map = q.get("map"), raw = q.get("pos");
  if (!map || raw == null || !/^\d{1,2}$/.test(raw)) return null;
  const code = (q.get("kode") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return { map, pos: Number(raw), code: code || null };
}

/** The QR's dark modules as a grid (row-major), with its size. Error correction M. */
export function qrMatrix(text: string): { size: number; dark: boolean[][] } {
  const qr = qrcode(0, "M");
  qr.addData(text, "Byte");
  qr.make();
  const size = qr.getModuleCount();
  const dark = Array.from({ length: size }, (_, r) => Array.from({ length: size }, (_, c) => qr.isDark(r, c)));
  return { size, dark };
}

/** The QR as a scalable SVG with the standard 4-module quiet zone. */
export function qrSvg(text: string, label = "Kode QR"): string {
  const { size, dark } = qrMatrix(text), n = size + 8;
  let d = "";
  dark.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="${label.replace(/[&<>"]/g, "")}"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
