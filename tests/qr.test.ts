import { describe, expect, it } from "vitest";
import { fieldLink, parseFieldLink, qrMatrix, qrSvg } from "../src/core/qr";

describe("tautan kartu QR", () => {
  it("memuat peta, pos, dan kode bila ada", () => {
    expect(fieldLink("https://contoh.id/", "basic", 3)).toBe("https://contoh.id/?map=basic&pos=3");
    const link = fieldLink("https://contoh.id/", "peta 1&x", 11, "KQ7M2P");
    expect(parseFieldLink(new URL(link).search)).toEqual({ map: "peta 1&x", pos: 11, code: "KQ7M2P" });
  });

  it("menolak tautan tanpa peta atau nomor pos yang sah", () => {
    expect(parseFieldLink("?map=basic")).toBeNull();
    expect(parseFieldLink("?pos=2")).toBeNull();
    expect(parseFieldLink("?map=basic&pos=-1")).toBeNull();
    expect(parseFieldLink("?map=basic&pos=abc")).toBeNull();
    expect(parseFieldLink("?map=basic&pos=2&kode=kq7-m2p")).toEqual({ map: "basic", pos: 2, code: "KQ7M2P" });
    expect(parseFieldLink("?map=basic&pos=2&kode=")).toEqual({ map: "basic", pos: 2, code: null });
  });
});

describe("gambar QR", () => {
  /** A finder pattern: 7×7 dark ring, light ring, 3×3 dark centre. */
  const finderAt = (dark: boolean[][], r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) {
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      expect(dark[r0 + r][c0 + c]).toBe(ring !== 2);
    }
  };

  it("berukuran sah dan punya tiga pola penanda di sudut", () => {
    const link = fieldLink("https://geotrails.alhazed.my.id/", "m-1abc2def3", 11, "KQ7M2P");
    const { size, dark } = qrMatrix(link);
    expect((size - 17) % 4).toBe(0);
    expect(size).toBeLessThanOrEqual(41); // versi ≤ 6: mudah dipindai dari kertas
    finderAt(dark, 0, 0); finderAt(dark, 0, size - 7); finderAt(dark, size - 7, 0);
  });

  it("SVG berisi zona tepi putih dan label untuk pembaca layar", () => {
    const svg = qrSvg("https://contoh.id/?map=basic&pos=0", "Kode QR Pos 0");
    const { size } = qrMatrix("https://contoh.id/?map=basic&pos=0");
    expect(svg).toContain(`viewBox="0 0 ${size + 8} ${size + 8}"`);
    expect(svg).toContain('aria-label="Kode QR Pos 0"');
    expect(svg).toMatch(/^<svg[^>]*><rect[^>]*fill="#fff"\/><path d="M4 4h1v1h-1z/);
  });
});
