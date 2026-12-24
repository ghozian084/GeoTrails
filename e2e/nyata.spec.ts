import { expect, test, type Page } from "@playwright/test";

/* Dunia Nyata (/nyata): 3D trail built from OpenStreetMap plans. Runs in the "blox" project (software WebGL). */

type Hook = { P: { x: number; z: number } };
const go = (page: Page, x: number, z: number) =>
  page.evaluate(([a, b]) => { const p = (window as unknown as { __uji: Hook }).__uji.P; p.x = a!; p.z = b!; }, [x, z]);
const reading = async (page: Page) =>
  Number((await page.locator("#baca b").innerText()).replace(/[^\d,]/g, "").replace(",", "."));

test("Dunia Nyata: menu, soal hanya di pos, ukur lalu jawab tinggi Tugu Muda", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto("/nyata");
  await page.locator(".lok", { hasText: "Tugu Muda" }).click({ timeout: 60_000 });
  await expect(page.locator("#jdl")).toHaveText("Soal Pos 1 terkunci");
  await expect(page.locator("#jwb")).toBeHidden();

  await go(page, -44, -11);
  await expect(page.locator("#jdl")).toHaveText("Tinggi Tugu Muda");
  await page.click("[data-a=klino]");
  const angle = await reading(page);
  await page.click("[data-a=laser]");
  const height = (await reading(page)) * Math.tan((angle * Math.PI) / 180);
  const answer = async (v: number) => { await page.fill("#nilai", v.toFixed(1).replace(".", ",")); await page.click("#jwb button"); };
  await answer(height);
  await expect(page.locator("#hasil")).toContainText("Klinometer tidak mengukur dari tanah");
  await answer(height + 1.5);
  await expect(page.locator("#hasil")).toHaveClass("benar");

  await go(page, -44, 0);
  await expect(page.locator("#jdl")).toHaveText("Kamu di luar Pos 1");
  await expect(page.locator("#jwb")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Dunia Nyata: lokasi Semesta terbuka dan tidak menyimpan apa pun", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/nyata");
  await page.locator(".lok", { hasText: "Semesta" }).click({ timeout: 60_000 });
  await go(page, 16, 9);
  await expect(page.locator("#jdl")).toHaveText("Tinggi gedung 3 lantai");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});
