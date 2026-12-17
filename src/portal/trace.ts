import { fitWithin } from "../core/image";
import type { MapDef } from "../map/mapdef";
import { deletePhoto, getPhoto, putPhoto, traceKey } from "../map/store";
import { SIZE } from "../map/validate";
import { $, toast } from "../ui/dom";

/*
 * "Denah latar" in the editor's map panel: a photo or scan of the school plan drawn faintly
 * under the grid, so the teacher can trace paths and buildings. It stays on this device
 * (IndexedDB `geotrails-peta`, key `<idPeta>:#denah`): it is not part of the map JSON, so it is
 * never synced to the account, published, or shown to students. Opacity, fit and visibility
 * are kept only while the page is open.
 */

export type TraceFit = "stretch" | "contain";

export interface Trace {
  img: CanvasImageSource; w: number; h: number;
  show: boolean; alpha: number; fit: TraceFit;
}

/** Where the plan goes on a grid of W×H pixels: stretched over the whole grid, or kept in proportion (centred). */
export function traceRect(w: number, h: number, W: number, H: number, fit: TraceFit): [number, number, number, number] {
  if (fit === "stretch" || !(w > 0 && h > 0)) return [0, 0, W, H];
  const k = Math.min(W / w, H / h), dw = w * k, dh = h * k;
  return [(W - dw) / 2, (H - dh) / 2, dw, dh];
}

/** Rows that give the grid the plan's proportions at the current column count, within the allowed size. */
export function rowsForPlan(w: number, h: number, cols: number): number {
  const rows = Math.round(cols * h / w);
  return Math.min(SIZE.maxRows, Math.max(SIZE.minRows, Number.isFinite(rows) ? rows : SIZE.minRows));
}

/** Longest side kept for a plan: enough for 60 columns at the largest zoom. */
const MAX_SIDE = 2400;
const traces = new Map<string, Trace>();
const loaded = new Set<string>();

async function decode(blob: Blob): Promise<ImageBitmap> { return createImageBitmap(blob); }

/** The map's plan, loaded from this device once per page. */
export async function loadTrace(mapId: string): Promise<Trace | undefined> {
  if (!loaded.has(mapId)) {
    loaded.add(mapId);
    try {
      const blob = await getPhoto(traceKey(mapId));
      if (blob) { const b = await decode(blob); traces.set(mapId, { img: b, w: b.width, h: b.height, show: true, alpha: 0.5, fit: "stretch" }); }
    } catch { /* no IndexedDB or unreadable: no plan */ }
  }
  return traces.get(mapId);
}

async function saveTrace(mapId: string, file: File): Promise<Trace> {
  let bmp: ImageBitmap;
  try { bmp = await createImageBitmap(file); } catch { throw new Error("Berkas ini tidak bisa dibaca sebagai gambar. Gunakan JPG atau PNG."); }
  const [w, h] = fitWithin(bmp.width, bmp.height, MAX_SIDE);
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  cv.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/jpeg", 0.85));
  if (!blob) throw new Error("Gambar gagal diproses.");
  await putPhoto(traceKey(mapId), blob);
  const old = traces.get(mapId);
  const t: Trace = { img: cv, w, h, show: true, alpha: old?.alpha ?? 0.5, fit: old?.fit ?? "stretch" };
  traces.set(mapId, t);
  return t;
}

export function traceHtml(m: MapDef): string {
  const t = traces.get(m.id);
  return `<h3>Denah latar</h3>
    <p class="sub">Foto atau pindaian denah sekolah di bawah grid, untuk dijiplak. Hanya tampil di editor perangkat ini; tidak terlihat siswa dan tidak ikut tersimpan di akun.</p>
    <div class="row"><label class="btn">${t ? "Ganti denah" : "Pilih foto denah"}<input type="file" id="trFile" accept="image/*" hidden></label></div>
    ${t ? `<label class="check"><input type="checkbox" id="trShow" ${t.show ? "checked" : ""}> Tampilkan denah</label>
    <label class="ed-f"><span>Kejelasan denah</span><input type="range" id="trAlpha" min="10" max="90" step="5" value="${Math.round(t.alpha * 100)}" aria-label="Kejelasan denah (persen)"></label>
    <label class="ed-f"><span>Penempatan</span><select id="trFit">
      <option value="stretch"${t.fit === "stretch" ? " selected" : ""}>Regangkan ke seluruh grid</option>
      <option value="contain"${t.fit === "contain" ? " selected" : ""}>Jaga perbandingan foto</option></select></label>
    <div class="row"><button type="button" class="btn" id="trRatio">Samakan baris dengan foto</button><button type="button" class="btn ghost" id="trDel">Hapus denah</button></div>
    <small>"Samakan baris" mengubah jumlah baris agar grid sebanding dengan foto (${m.cols} kolom tetap).</small>` : ""}`;
}

/**
 * Wire the fields. `redraw` repaints the canvas, `rerender` rebuilds the panel,
 * `resize` asks the editor to change the grid size (with undo).
 */
export function wireTrace(m: MapDef, h: { redraw: () => void; rerender: () => void; resize: (cols: number, rows: number) => void }): void {
  $<HTMLInputElement>("trFile").onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { await saveTrace(m.id, f); toast("Denah dipasang di bawah grid."); } catch (err) { toast((err as Error).message); }
    h.redraw(); h.rerender();
  };
  const t = traces.get(m.id);
  if (!t) return;
  $<HTMLInputElement>("trShow").onchange = (e) => { t.show = (e.target as HTMLInputElement).checked; h.redraw(); };
  $<HTMLInputElement>("trAlpha").oninput = (e) => { t.alpha = +(e.target as HTMLInputElement).value / 100; h.redraw(); };
  $<HTMLSelectElement>("trFit").onchange = (e) => { t.fit = (e.target as HTMLSelectElement).value as TraceFit; h.redraw(); };
  $("trRatio").onclick = () => h.resize(m.cols, rowsForPlan(t.w, t.h, m.cols));
  $("trDel").onclick = async () => {
    traces.delete(m.id);
    await deletePhoto(traceKey(m.id)).catch(() => undefined);
    h.redraw(); h.rerender();
  };
}

export const traceFor = (mapId: string): Trace | undefined => traces.get(mapId);
