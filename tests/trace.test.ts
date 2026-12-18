import { describe, expect, it } from "vitest";
import { traceKey } from "../src/map/store";
import { rowsForPlan, traceRect } from "../src/portal/trace";

describe("denah latar di editor", () => {
  it("menempatkan denah di grid", () => {
    expect(traceRect(1000, 500, 720, 480, "stretch")).toEqual([0, 0, 720, 480]);
    // Wide plan in proportion: full width, centred vertically.
    expect(traceRect(1000, 500, 720, 480, "contain")).toEqual([0, 60, 720, 360]);
    // Tall plan in proportion: full height, centred horizontally.
    expect(traceRect(500, 1000, 720, 480, "contain")).toEqual([240, 0, 240, 480]);
  });
  it("menyamakan baris dengan perbandingan foto, dalam batas ukuran", () => {
    expect(rowsForPlan(1600, 1000, 36)).toBe(23);
    expect(rowsForPlan(3000, 1000, 24)).toBe(10); // minimum 10 rows
    expect(rowsForPlan(1000, 3000, 30)).toBe(40); // maximum 40 rows
  });
  it("denah disimpan terpisah dari foto pos", () => {
    expect(traceKey("peta-1")).toBe("peta-1:#denah");
  });
});
