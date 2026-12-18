import { describe, expect, it } from "vitest";
import data from "../src/data/sizeitup.json";
import { numbersIn, verify } from "../scripts/verify-sizeitup.mjs";

/* The sample answers, recomputed from the numbers in each question (scripts/verify-sizeitup.mjs). */
describe("pos contoh Size It Up", () => {
  it("membaca angka gaya Indonesia di soal", () => {
    expect(numbersIn("diameter 1,2 m, (1 m³ = 1.000 L), sudut 38,7°, skala 1 : 20")).toEqual([1.2, 1, 1000, 38.7, 1, 20]);
  });

  it("semua jawaban cocok dengan hitung ulang", () => {
    const rows = verify(data);
    expect(rows).toHaveLength(8);
    expect(rows.filter((r) => !r.ok)).toEqual([]);
  });

  it("angka yang diubah di soal ketahuan", () => {
    const bad = JSON.parse(JSON.stringify(data));
    bad.posts[1].task = bad.posts[1].task.replace("38,7°", "40°");
    expect(verify(bad)[1].ok).toBe(false);
  });

  it("empat pos benih memakai angka yang sudah diperiksa", () => {
    const v = Object.fromEntries(verify(data).map((r) => [r.uid, r.value!]));
    expect(v["siu-tiang"]).toBeCloseTo(13.5, 1);
    expect(v["siu-basket-diagonal"]).toBeCloseTo(31.76, 2);
    expect(v["siu-basket-sudut"]).toBeCloseTo(28.18, 2);
    expect(v["siu-ramp"]).toBeCloseTo(1.71, 2);
    expect(Math.round(v["siu-tandon"])).toBe(1696);
  });
});
