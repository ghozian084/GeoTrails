#!/usr/bin/env node
/*
 * Recomputes the answer of every sample post in src/data/sizeitup.json from the numbers
 * written in its question text, and checks it against the post's green range and the
 * final number of its reference model (key). Also checks that the size students estimate
 * is one of the question's numbers (it is revealed before the calculation).
 *
 *   node scripts/verify-sizeitup.mjs
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const rad = (d) => (d * Math.PI) / 180;

/** Formula per post, from the numbers in the question text (in the order they appear). */
export const FORMULAS = {
  "siu-pintu": { f: ([t, l]) => t * l, how: "tinggi × lebar" },
  "siu-tiang": { f: ([d, a, e]) => d * Math.tan(rad(a)) + e, how: "jarak × tan(elevasi) + tinggi mata" },
  "siu-basket-diagonal": { f: ([p, l]) => Math.hypot(p, l), how: "√(p² + l²)" },
  "siu-basket-sudut": { f: ([p, l]) => (Math.atan(l / p) * 180) / Math.PI, how: "tan⁻¹(l / p)" },
  "siu-ramp": { f: ([s, a]) => s * Math.sin(rad(a)), how: "miring × sin(sudut)" },
  "siu-tandon": { f: ([d, t, , liter]) => Math.PI * (d / 2) ** 2 * t * liter, how: "π (d/2)² t × 1.000" },
  "siu-papan": { f: ([p, l, , k]) => ((p * 100) / k) * ((l * 100) / k), how: "(p·100 : skala) × (l·100 : skala)" },
  "siu-pohon": { f: ([h, b, B]) => (h / b) * B, how: "(tinggi : bayangan) × bayangan gedung" },
};

/** Numbers in Indonesian notation: "2.307,5" → 2307.5, "38,7" → 38.7, "1.000" → 1000. */
export function numbersIn(text) {
  return (text.match(/\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g) ?? []).map((s) => Number(s.replace(/\./g, "").replace(",", ".")));
}

const decimals = (v) => (String(v).split(".")[1] ?? "").length;

export function verify(data) {
  return data.posts.map((p, i) => {
    const rule = FORMULAS[p.uid], nums = numbersIn(p.task), problems = [];
    if (!rule) return { pos: i, uid: p.uid, ok: false, problems: ["tidak ada rumus pemeriksa untuk pos ini"] };
    const v = rule.f(nums);
    if (!(v >= p.green[0] && v <= p.green[1])) problems.push(`hasil ${v} di luar rentang hijau [${p.green}]`);
    const keyNums = numbersIn(p.key), last = keyNums[keyNums.length - 1];
    if (last == null || Math.abs(v - last) > 0.5 * 10 ** -decimals(last) + 1e-9) problems.push(`angka akhir model rujukan (${last}) tidak sama dengan hasil hitung ulang`);
    if (p.estimate) {
      if (!nums.includes(p.estimate.value)) problems.push(`ukuran yang ditebak (${p.estimate.value}) tidak ada di soal`);
      if (p.estimate.value < p.estimate.range[0] || p.estimate.value > p.estimate.range[1]) problems.push("ukuran sebenarnya di luar rentang slider");
    }
    for (const e of p.errors) if (e.v + e.t >= p.green[0] && e.v - e.t <= p.green[1]) problems.push(`kesalahan umum ${e.v} bertumpang dengan rentang hijau`);
    return { pos: i, uid: p.uid, how: rule.how, nums, value: v, green: p.green, key: last, estimate: p.estimate?.value ?? null, ok: problems.length === 0, problems };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = JSON.parse(readFileSync(new URL("../src/data/sizeitup.json", import.meta.url), "utf8"));
  const rows = verify(data);
  for (const r of rows) {
    console.log(`${r.ok ? "OK   " : "GAGAL"} Pos ${r.pos} ${r.uid.padEnd(20)} ${r.how ?? ""}`);
    if (r.value != null) console.log(`        angka di soal: ${r.nums.join(", ")}  →  hitung ulang ${+r.value.toFixed(4)}  | hijau [${r.green.join(" – ")}]  | model rujukan ${r.key}${r.estimate != null ? `  | ditebak ${r.estimate}` : "  | tanpa tebakan"}`);
    for (const m of r.problems) console.log(`        - ${m}`);
  }
  const bad = rows.filter((r) => !r.ok).length;
  console.log(bad ? `\n${bad} pos bermasalah.` : `\nSemua ${rows.length} pos cocok.`);
  process.exit(bad ? 1 : 0);
}
