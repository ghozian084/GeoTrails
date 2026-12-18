import { describe, expect, it } from "vitest";
import { EST_FULL_PCT, EST_ZERO_PCT, estError, estFeedback, estimateProblems, estScore, estSummary, type PostEstimate } from "../src/core/estimate";
import { normalize } from "../src/core/store";
import type { GroupState } from "../src/core/types";
import { basicMap } from "../src/map/basic";
import { toPosts } from "../src/map/mapdef";
import { copyOfBuiltIn, sizeItUpMap } from "../src/map/sizeitup";
import { align } from "../src/map/store";
import { mapProblems } from "../src/map/validate";

const est = (over: Partial<PostEstimate> = {}): PostEstimate => ({
  kind: "length", what: "tinggi pohon", unit: "m", value: 10,
  ref: { name: "Siswa", size: 1.6, shape: "orang" }, target: { shape: "pohon" }, range: [2, 20], ...over,
});

describe("skor estimasi (Size It Up)", () => {
  it("galat ≤ 6% penuh, ≥ 50% nol, di antaranya turun linear", () => {
    expect([EST_FULL_PCT, EST_ZERO_PCT]).toEqual([6, 50]);
    expect(estScore(0)).toBe(100);
    expect(estScore(6)).toBe(100);
    expect(estScore(28)).toBe(50); // 100 × (50 − 28) / 44
    expect(estScore(17)).toBe(75);
    expect(estScore(49.9)).toBe(0);
    expect(estScore(50)).toBe(0);
    expect(estScore(300)).toBe(0);
    expect(estScore(NaN)).toBe(0);
  });

  it("galat dihitung terhadap ukuran sebenarnya", () => {
    expect(estError(7.8, 10)).toBeCloseTo(22);
    expect(estError(12.2, 10)).toBeCloseTo(22);
  });

  it("refleksi otomatis menyebut arah, galat, dan pembanding", () => {
    expect(estFeedback(est(), 7.8)).toBe("Tebakanmu 22% terlalu pendek. Coba bandingkan dengan siswa (±1,6 m): tinggi pohon kira-kira 6,3 kali siswa.");
    expect(estFeedback(est(), 13)).toMatch(/^Tebakanmu 30% terlalu tinggi\./);
    expect(estFeedback(est({ target: { shape: "lapangan" } }), 13)).toMatch(/terlalu panjang/);
    expect(estFeedback(est(), 10.3)).toMatch(/^Tebakanmu sangat dekat \(galat 3%\)\. Tinggi pohon kira-kira 6,3 kali siswa/);
  });

  it("ringkasan tim: total skor dan galat rata-rata", () => {
    expect(estSummary([null, { guess: 1, err: 10, score: 91 }, undefined, { guess: 1, err: 30, score: 45 }])).toEqual({ count: 2, score: 136, meanErr: 20 });
    expect(estSummary([null]).meanErr).toBeNull();
  });

  it("blok estimasi diperiksa; pos tanpa blok tetap sah", () => {
    expect(estimateProblems(undefined)).toEqual([]);
    expect(estimateProblems(est())).toEqual([]);
    expect(estimateProblems(est({ kind: "angle" as never })).join()).toMatch(/belum didukung/);
    expect(estimateProblems(est({ value: 30 })).join()).toMatch(/di dalam rentang/);
    expect(estimateProblems(est({ range: [5, 2] })).join()).toMatch(/rentang slider/);
    expect(estimateProblems(est({ target: { shape: "naga" as never } })).join()).toMatch(/siluet objek/);
  });
});

describe("peta Contoh Size It Up", () => {
  it("lolos pemeriksaan peta dan memakai denah Basic", () => {
    const m = sizeItUpMap(), b = basicMap();
    expect(mapProblems(m)).toEqual([]);
    expect(m.posts).toHaveLength(8);
    expect(m.tiles).toBe(b.tiles);
    expect(m.builtIn).toBe(true);
    expect(m.posts.filter((p) => p.estimate)).toHaveLength(7);
  });

  it("estimasi ikut ke data pos; Basic tidak berubah", () => {
    expect(toPosts(sizeItUpMap())[1].estimate?.value).toBe(15);
    expect(toPosts(basicMap()).every((p) => !("estimate" in p))).toBe(true);
  });

  it("salinan bisa diedit dan berdiri sendiri", () => {
    const c = copyOfBuiltIn(sizeItUpMap(), "Salinan");
    expect(c.builtIn).toBeUndefined();
    expect(c.id).not.toBe("sizeitup");
    c.posts[0].estimate!.value = 3;
    expect(sizeItUpMap().posts[0].estimate!.value).toBe(2.1);
  });

  it("blok estimasi yang rusak membuat peta ditolak", () => {
    const m = copyOfBuiltIn(sizeItUpMap(), "Rusak");
    m.posts[0].estimate!.range = [3, 1];
    expect(mapProblems(m).join()).toMatch(/Pos 0.*rentang slider/);
  });
});

describe("progres lama tetap terbaca", () => {
  it("progres tanpa kolom est mendapat est = null", () => {
    const old = { name: "Lama", color: "#000", pos: [17, 22], started: 1, finShown: false, reflection: [],
      posts: Array.from({ length: 8 }, (_, id) => ({ id, result: null, answer: null, attempts: [], hints: 0, time: 0, score: 0, work: "", physical: null })) } as unknown as GroupState;
    const S = align(normalize(old), sizeItUpMap());
    expect(S.posts.every((p) => p.est === null)).toBe(true);
  });

  it("estimasi yang tersimpan dipertahankan, yang rusak dibuang", () => {
    const S = { name: "x", color: "#000", pos: [0, 0], started: 1, finShown: false, reflection: [],
      posts: [{ id: 0, result: null, answer: null, attempts: [], hints: 0, time: 0, score: 0, work: "", physical: null, est: { guess: 2, err: 4.8, score: 100 } },
        { id: 1, result: null, answer: null, attempts: [], hints: 0, time: 0, score: 0, work: "", physical: null, est: { guess: "x" } }] } as unknown as GroupState;
    normalize(S);
    expect(S.posts[0].est).toEqual({ guess: 2, err: 4.8, score: 100 });
    expect(S.posts[1].est).toBeNull();
  });
});

describe("siluet Size It Up", () => {
  it("objek pada ukuran slider terbesar tetap muat di gambar", async () => {
    const { sceneScale, targetX, sceneSvg, SCENE_W, GROUND } = await import("../src/map/silhouettes");
    const { isVertical } = await import("../src/core/estimate");
    for (const p of sizeItUpMap().posts) {
      const e = p.estimate;
      if (!e) continue;
      const s = sceneScale(e), big = e.range[1] * s;
      if (isVertical(e.target.shape)) expect(big, p.title).toBeLessThanOrEqual(GROUND - 40);
      else expect(targetX(e, s) + big * (e.target.shape === "ramp" ? Math.cos(Math.PI / 9) : 1), p.title).toBeLessThanOrEqual(SCENE_W);
      // No metre value is written in the guessing scene.
      expect(sceneSvg(e, e.range[0])).not.toMatch(/<text/);
    }
  });
});
