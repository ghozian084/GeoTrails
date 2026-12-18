import { expect, test, type Page } from "@playwright/test";
import { answer } from "./helpers";
import { addPhoto, demoMap } from "./cloud/fixtures";

/* Student pages (/) and teacher portal (/guru): map list for students and the teacher portal with its grid editor. */

/** Hold a key until the prompt for `title` appears. */
async function walkUntil(page: Page, key: string, title: string) {
  await page.keyboard.down(key);
  await expect(page.locator("#promptTitle")).toHaveText(title, { timeout: 15_000 });
  await page.keyboard.up(key);
}

async function play(page: Page, mapName: string, group: string) {
  await page.goto("/");
  await page.locator(".map-card", { hasText: mapName }).click();
  await page.fill("#gname", group);
  await page.click("#startForm button[type=submit]");
  await expect(page.locator("#mapTag")).toHaveText(mapName);
}

test("siswa: daftar peta, peta Basic sama dengan trail asli, data aplikasi asli tidak tersentuh", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-card").first()).toContainText("Basic");
  await expect(page.locator(".map-card").first()).toContainText("6 pos · 36×24 petak");
  await play(page, "Basic", "Kelompok Peta");
  await walkUntil(page, "ArrowUp", "Tiang Bendera");
  await page.keyboard.press("e");
  await answer(page, "11,1");
  await expect(page.locator(".fb.red")).toContainText("dari mata siswa");
  await answer(page, "12,6");
  await expect(page.locator(".fb.green")).toContainText("Tepat. Pos selesai.");
  await page.click("#closeBtn");
  expect(await page.evaluate(() => localStorage.getItem("geotrails.v1"))).toBeNull();

  // Reloading keeps the chosen map and offers to continue.
  await page.reload();
  await expect(page.locator("#chosenName")).toHaveText("Basic");
  await expect(page.locator("#resumeBtn")).toHaveText("Lanjutkan: Kelompok Peta");
});

test("guru membuat peta di editor grid, siswa memainkannya", async ({ page }) => {
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.click("#newMap");
  await page.fill("#nmName", "Taman Kota");
  await page.fill("#nmCols", "20"); await page.fill("#nmRows", "14");
  await page.click("#newForm button[type=submit]");

  const box = (await page.locator("#edCanvas").boundingBox())!;
  const Z = 22, at = (x: number, y: number) => [box.x + (x + .5) * Z, box.y + (y + .5) * Z] as const;
  const click = async (x: number, y: number) => { const [px, py] = at(x, y); await page.mouse.click(px, py); };
  // Blank 20×14 map: start at (10, 12). Paint a path north and put a flagpole post at its end.
  await page.click('[data-tool="tile:p"]');
  const [ax, ay] = at(10, 12), [bx, by] = at(10, 6);
  await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move(bx, by, { steps: 2 }); await page.mouse.up();
  await page.click('[data-tool="building"]');
  const [cx, cy] = at(2, 1), [dx, dy] = at(6, 3);
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(dx, dy, { steps: 3 }); await page.mouse.up();
  await page.fill("#bName", "Perpustakaan");
  await page.click('[data-tool="object:flag"]'); await click(10, 5);
  await page.click('[data-tool="post"]'); await click(10, 5);
  await expect(page.locator(".problems li").first()).toContainText("Pos 0");

  await page.fill("[data-f=title]", "Tiang Taman");
  await page.fill("[data-f=task]", "Berapa tinggi tiang?");
  await page.fill("[data-f=key]", "8 × tan 40° + 1,5 ≈ 8,2 m");
  await page.fill('[data-r="green.0"]', "8"); await page.fill('[data-r="green.1"]', "8,4");
  await page.fill('[data-r="orange.0"]', "7,5"); await page.fill('[data-r="orange.1"]', "9");
  await page.fill('[data-h="0"]', "Pakai tan.");
  await expect(page.locator(".problems .ok")).toHaveText("Peta siap dipakai siswa.");
  await page.check("#pubChk");
  await expect(page.locator("#edStatus")).toHaveText("Tersimpan");
  await page.click("#edBack");
  await expect(page.locator(".portal-card", { hasText: "Taman Kota" })).toContainText("Tampil untuk siswa");

  // The painted path has no gaps: the student walks straight up to the post.
  await play(page, "Taman Kota", "Kelompok A");
  await walkUntil(page, "ArrowUp", "Tiang Taman");
  await page.keyboard.press("e");
  await answer(page, "8,2");
  await expect(page.locator(".fb.green")).toBeVisible();
  await page.click("#closeBtn");
  // One post: finishing it ends the trail.
  await expect(page.locator("#finOv")).toBeVisible();
  await expect(page.locator("#fin")).toContainText("menyelesaikan 1 pos (1 hijau, 0 oranye)");
});

test("guru: ekspor lalu impor peta, salinan Basic bisa diedit", async ({ page }) => {
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.locator(".portal-card", { hasText: "Basic" }).getByRole("button", { name: "Duplikat untuk diedit" }).click();
  const card = (name: string) => page.locator(".portal-card").filter({ has: page.getByRole("heading", { name, exact: true }) });
  const copy = card("Basic (salinan)");
  await expect(copy).toContainText("Disembunyikan");

  const [download] = await Promise.all([page.waitForEvent("download"), copy.getByRole("button", { name: "Ekspor" }).click()]);
  await page.setInputFiles("#importMap", (await download.path())!);
  await expect(page.locator(".portal-msg")).toContainText("diimpor dan masih disembunyikan");
  await expect(card("Basic (salinan) (impor)")).toContainText("6 pos");

  await copy.getByRole("button", { name: "Edit" }).click();
  await expect(page.locator("#edName")).toHaveValue("Basic (salinan)");
  await expect(page.locator(".problems .ok")).toBeVisible();
});

test("siswa memilih tampilan RPG 2D atau Blox 3D sebelum masuk; peta dan progres ikut", async ({ page, baseURL }) => {
  await page.goto("/");
  await page.locator(".map-card", { hasText: "Basic" }).click();
  const pick = page.locator(".mode-pick");
  await expect(pick.getByRole("radio", { name: /RPG 2D/ })).toHaveAttribute("aria-checked", "true");
  await page.fill("#gname", "Kelompok Pilih");
  await page.click("#startForm button[type=submit]");
  expect(await page.locator("#to3d").evaluate((a) => (a as HTMLAnchorElement).href)).toBe(`${baseURL}/3d?map=basic`);

  // Back on the start screen, switch to Blox 3D: same map, same saved group.
  await page.goto("/?map=basic");
  await pick.getByRole("radio", { name: /Blox 3D/ }).click();
  await expect(page).toHaveURL(`${baseURL}/3d?map=basic`);
  await expect(page.locator(".mode-pick").getByRole("radio", { name: /Blox 3D/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("#resumeBtn")).toHaveText("Lanjutkan: Kelompok Pilih");
});

test("versi klasik tetap bisa dibuka dari layar mulai, juga tanpa garis miring di alamat", async ({ page, baseURL }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Versi klasik" }).click();
  await expect(page).toHaveURL(`${baseURL}/klasik/`);
  await expect(page.locator("#startTitle")).toBeVisible();
  // Hosts may serve klasik/index.html at /klasik: links must still stay inside /klasik/.
  const html = await (await page.request.get("/klasik/")).text();
  await page.route(/\/klasik(\?.*)?$/, (r) => r.fulfill({ contentType: "text/html", body: html }));
  await page.goto("/klasik");
  await expect(page).toHaveURL(`${baseURL}/klasik/`);
});

test("guru mencetak lembar kerja (PDF) dari portal, kunci jawaban hanya bila diminta", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { printed: number }).printed = 0; window.print = () => { (window as unknown as { printed: number }).printed++; }; });
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.locator(".portal-card", { hasText: "Basic" }).getByRole("button", { name: "Cetak lembar kerja" }).click();
  const sheet = page.locator("#printSheet");
  await expect(sheet.locator(".ps-post")).toHaveCount(6);
  await expect(sheet.locator(".ps-map img")).toBeVisible();
  await expect(sheet).toContainText("Pos 0");
  await expect(sheet).toContainText("Tiang Bendera");
  await expect(sheet).toContainText("Jangan menulis data pribadi.");
  await expect(sheet.locator(".ps-key")).toHaveCount(0);
  await expect(sheet).not.toContainText("12,6 m");

  await page.check("#printKey");
  await expect(sheet.locator(".ps-key")).toHaveCount(6);
  await expect(sheet.locator(".ps-key").first()).toContainText("Hijau 12,3–12,9 m");

  await page.click("#printGo");
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  // On paper only the sheet is printed.
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-bar")).toBeHidden();
  await expect(page.locator(".portal-grid")).toBeHidden();
  await expect(sheet).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await page.click("#printClose");
  await expect(page.locator("#printOv")).toHaveCount(0);
});

test("guru memilih ilustrasi template dan mengisi labelnya; siswa melihatnya di pos", async ({ page }) => {
  const map = { ...demoMap(), published: true };
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.evaluate((m) => localStorage.setItem("geotrails.peta.maps", JSON.stringify([m])), map);
  await page.goto(`/guru?edit=${map.id}`);
  await page.click('[data-tool="select"]');
  const box = (await page.locator("#edCanvas").boundingBox())!;
  await page.mouse.click(box.x + 10.5 * 22, box.y + 5.5 * 22);

  await page.selectOption("[data-fig]", "tandon");
  const prev = page.locator("[data-figprev] svg");
  await expect(prev).toContainText("Keliling tandon: 377 cm");
  await page.fill('[aria-label="Angka label 1"]', "400");
  await page.uncheck('[data-fs="2"]');
  await expect(prev).toContainText("Keliling tandon: 400 cm");
  await expect(prev).not.toContainText("Panjang pipa");
  await expect(page.locator(".pf-photo")).toContainText("memakai ilustrasi template");
  await expect(page.locator("#edStatus")).toHaveText("Tersimpan");
  await page.click("#edBack");

  // Student: the post shows the illustration with the teacher's labels.
  await page.goto("/");
  await page.locator(".map-card", { hasText: "Taman Kota" }).click();
  await page.fill("#gname", "Kelompok Ilustrasi");
  await page.click("#startForm button[type=submit]");
  await page.keyboard.down("ArrowUp");
  await expect(page.locator("#promptTitle")).toHaveText("Papan Info", { timeout: 15_000 });
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("e");
  const fig = page.locator(".post .media svg");
  await expect(fig).toContainText("Keliling tandon: 400 cm");
  await expect(fig).not.toContainText("Panjang pipa");
  await expect(page.locator(".post .cap")).toContainText("Ilustrasi pengganti foto");
});

test("guru menaruh label di atas foto dan menggesernya; siswa melihat foto berlabel", async ({ page }) => {
  const map = { ...demoMap(), published: true };
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.evaluate((m) => localStorage.setItem("geotrails.peta.maps", JSON.stringify([m])), map);
  await page.goto(`/guru?edit=${map.id}`);
  await addPhoto(page); // a plain blue 800 × 600 photo for the post at (10, 5)

  await page.getByRole("button", { name: "Tambah label" }).click();
  await page.fill('[aria-label="Nama label foto 1"]', "Lebar papan");
  await page.fill('[aria-label="Angka label foto 1"]', "2");
  await page.fill('[aria-label="Satuan label foto 1"]', "m");
  const overlay = page.locator("[data-marks]");
  await expect(overlay).toContainText("Lebar papan: 2 m");

  // Drag the label box to the right half of the photo, and its pointer to the bottom.
  const r = (await overlay.boundingBox())!, box = (await overlay.locator('[data-box="0"] rect').boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 10); await page.mouse.down();
  await page.mouse.move(r.x + r.width * .55, r.y + r.height * .3, { steps: 5 }); await page.mouse.up();
  const dot = (await overlay.locator('[data-anchor="0"]').boundingBox())!;
  await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2); await page.mouse.down();
  await page.mouse.move(r.x + r.width * .8, r.y + r.height * .9, { steps: 5 }); await page.mouse.up();
  await expect(page.locator("#edStatus")).toHaveText("Tersimpan");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("geotrails.peta.maps")!)[0].posts[0].marks[0]);
  expect(saved).toMatchObject({ name: "Lebar papan", value: "2", unit: "m" });
  expect(saved.x).toBeGreaterThan(.5); expect(saved.ay).toBeGreaterThan(.85);
  await page.click("#edBack");

  // Student: the photo carries the label (yellow pixels where the label box sits).
  await page.goto("/");
  await page.locator(".map-card", { hasText: "Taman Kota" }).click();
  await page.fill("#gname", "Kelompok Label");
  await page.click("#startForm button[type=submit]");
  await page.keyboard.down("ArrowUp");
  await expect(page.locator("#promptTitle")).toHaveText("Papan Info", { timeout: 15_000 });
  await page.keyboard.up("ArrowUp");
  await page.keyboard.press("e");
  const img = page.locator(".post .media img");
  await expect(img).toHaveAttribute("src", /^blob:/);
  const px = await img.evaluate(async (el: HTMLImageElement, at) => {
    await el.decode();
    const c = document.createElement("canvas"); c.width = el.naturalWidth; c.height = el.naturalHeight;
    const x = c.getContext("2d")!; x.drawImage(el, 0, 0);
    return Array.from(x.getImageData(Math.round(at.x * c.width) + 8, Math.round(at.y * c.height) + 8, 1, 1).data);
  }, { x: saved.x, y: saved.y });
  // #F7C948 (label yellow), allowing for JPEG.
  expect(px[0]).toBeGreaterThan(200); expect(px[1]).toBeGreaterThan(170); expect(px[2]).toBeLessThan(140);
});

/** OpenStreetMap tiles replaced by a blank image, so the test stays off the internet. */
async function fakeTiles(page: Page) {
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=", "base64");
  let tiles = 0;
  await page.route("https://tile.openstreetmap.org/**", (r) => { tiles++; return r.fulfill({ contentType: "image/png", body: png }); });
  // The public-map list (Firestore) stays offline here too; the cloud tests cover it.
  await page.route(/googleapis\.com/, (r) => r.abort());
  return { count: () => tiles, reset: () => { tiles = 0; } };
}

test("guru memasang denah sekolah sebagai latar editor untuk dijiplak; denah tidak ikut ke peta", async ({ page }) => {
  const map = { ...demoMap(), published: true };
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.evaluate((m) => localStorage.setItem("geotrails.peta.maps", JSON.stringify([m])), map);
  await page.goto(`/guru?edit=${map.id}`);
  // Red channel in the middle of tile (1, 1) of the editor canvas.
  const red = () => page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>("#edCanvas")!, k = c.width / c.clientWidth;
    return c.getContext("2d")!.getImageData(Math.round(33 * k), Math.round(33 * k), 1, 1).data[0];
  });
  const before = await red();
  const plan = await page.evaluate(() => { const c = document.createElement("canvas"); c.width = 1600; c.height = 1000; const x = c.getContext("2d")!; x.fillStyle = "#ff0000"; x.fillRect(0, 0, 1600, 1000); return c.toDataURL("image/png").split(",")[1]; });
  await page.setInputFiles("#trFile", { name: "denah.png", mimeType: "image/png", buffer: Buffer.from(plan, "base64") });
  await expect(page.locator("#trShow")).toBeChecked();
  await expect.poll(red).toBeGreaterThan(before + 40);
  await page.uncheck("#trShow");
  await expect.poll(red).toBe(before);
  await page.check("#trShow");

  // "Samakan baris": a 16:10 plan at 20 columns gives 13 rows.
  const cols = map.cols, want = Math.round(cols * 1000 / 1600);
  await page.click("#trRatio");
  await expect(page.locator("#szRows")).toHaveValue(String(want));
  await page.click("#edBack");
  const saved = await page.evaluate(() => localStorage.getItem("geotrails.peta.maps")!);
  expect(JSON.parse(saved)[0].rows).toBe(want);
  expect(saved).not.toContain("denah"); // the plan is not part of the map

  // Kept on this device: back in the editor after a reload, until it is removed.
  await page.goto(`/guru?edit=${map.id}`);
  await expect(page.locator("#trDel")).toBeVisible();
  await expect.poll(red).toBeGreaterThan(before + 40);
  await page.click("#trDel");
  await expect(page.locator("#trShow")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#trFile")).toBeAttached();
  await expect(page.locator("#trDel")).toHaveCount(0);
});

test("Jelajah: guru memasang lokasi peta, siswa melihat pin dan memainkannya dalam 2D atau 3D", async ({ page }) => {
  const tiles = await fakeTiles(page);
  const map = { ...demoMap(), published: true };
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.evaluate((m) => localStorage.setItem("geotrails.peta.maps", JSON.stringify([m])), map);
  await page.goto(`/guru?edit=${map.id}`);
  // Half-filled: the check list says what is missing.
  await page.fill("#plName", "Taman Kota Semarang");
  await expect(page.locator("#problems")).toContainText("Lokasi peta: koordinat tidak valid.");
  await page.fill("#plCoord", "-6.98500, 110.40900");
  await expect(page.locator("#problems")).toContainText("Peta siap dipakai siswa.");
  // Picking on the map moves the pin and fills the coordinates.
  await page.click("#plPick");
  await expect(page.locator("#plMap .wpin")).toBeVisible();
  const mb = (await page.locator("#plMap").boundingBox())!;
  await page.mouse.click(mb.x + mb.width / 2 + 40, mb.y + mb.height / 2);
  await expect(page.locator("#plCoord")).not.toHaveValue("-6.98500, 110.40900");
  await page.fill("#plCoord", "-6.98500, 110.40900");
  await page.click("#edBack");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("geotrails.peta.maps")!)[0].place);
  expect(saved).toEqual({ name: "Taman Kota Semarang", lat: -6.985, lng: 110.409 });

  // Student: Jelajah is the first thing on the start screen and opens by itself.
  await page.goto("/");
  await expect(page.locator("#publicStatus")).toContainText("Klik pin untuk melihat trail di tempat itu.");
  await expect(page.locator("#exploreMap .wpin")).toHaveCount(2); // Basic at school, the teacher's map at the park
  await expect(page.locator("#exploreMap .leaflet-control-attribution")).toContainText("OpenStreetMap");
  expect(tiles.count()).toBeGreaterThan(0);
  await expect(page.locator(".map-card", { hasText: map.name })).toBeVisible(); // the list stays below
  await page.locator('#exploreMap .leaflet-marker-icon[title^="Taman Kota Semarang"]').click();
  const card = page.locator("#exploreCard");
  await expect(card).toContainText(map.name);
  await expect(card).toContainText("Di perangkat ini");
  await card.getByRole("button", { name: "Main RPG 2D" }).click();
  await expect(page.locator("#chosenName")).toHaveText(map.name);

  // "Dekat saya": the device location (faked) shows the nearest trail; nothing about it is stored.
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: -6.986, longitude: 110.41 });
  await page.goto("/");
  await expect(page.locator("#publicStatus")).toContainText("Klik pin");
  await page.click("#exploreNear");
  await expect(page.locator("#publicStatus")).toContainText("Trail terdekat: Taman Kota Semarang (± 160 m).");
  await expect(page.locator("#publicStatus")).toContainText("tidak disimpan dan tidak dikirim");
  await expect(page.locator("#exploreMap .wme")).toBeVisible();
  await expect(card).toContainText(map.name);
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
  expect(stored).not.toContain("110.41,");
  expect(stored).not.toContain("-6.986");

  // "Main Blox 3D" opens the 3D page with the map.
  await page.goto("/");
  await page.locator('#exploreMap .leaflet-marker-icon[title^="Semesta"]').click();
  await expect(card).toContainText("Basic");
  await expect(card).toContainText("Contoh Size It Up"); // both built-in maps share the school pin
  await card.locator(".explore-trail", { hasText: "Basic" }).getByRole("button", { name: "Main Blox 3D" }).click();
  await expect(page).toHaveURL(/\/3d\?map=basic$/);

  // Hidden on this device: nothing is loaded from the internet any more, the list is used.
  await page.goto("/");
  await page.click("#exploreHide");
  tiles.reset();
  await page.reload();
  await expect(page.locator(".map-card", { hasText: "Basic" })).toBeVisible();
  await expect(page.locator("#exploreWrap")).toBeHidden();
  await expect(page.locator("#publicOpen")).toHaveText("Tampilkan peta");
  expect(tiles.count()).toBe(0);
});

test("menu utama: pratinjau avatar ikut nama, kelompok yang pernah main melanjutkan dengan sekali klik", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#continueBox")).toBeHidden();
  await expect(page.locator("#howto")).toHaveAttribute("open", "");
  await page.locator(".map-card", { hasText: "Basic" }).click();
  await expect(page.locator("#stepGroup")).toHaveAttribute("aria-current", "step");
  await expect(page.locator("#chosenMeta")).toContainText("6 pos");
  await page.fill("#gname", "Kelompok Menu");
  await expect(page.locator("#avatarName")).toHaveText("Kelompok Menu");
  await page.click("#startForm button[type=submit]");
  await expect(page.locator("#mapTag")).toHaveText("Basic");

  await page.goto("/");
  const card = page.locator(".continue-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Kelompok Menu");
  await expect(card).toContainText("Basic · 0/6 pos selesai");
  await expect(page.locator("#howto")).not.toHaveAttribute("open", "");
  await card.click();
  await expect(page.locator("#startOv")).toBeHidden();
  await expect(page.locator("#groupName")).toHaveText("Kelompok Menu");
  await expect(page).toHaveURL(/\?map=basic/);
});

test("kartu QR: guru mencetak kartu per pos, siswa memindai dan mengisi hasil ukur di lapangan", async ({ page }) => {
  await page.addInitScript(() => { (window as unknown as { printed: number }).printed = 0; window.print = () => { (window as unknown as { printed: number }).printed++; }; });
  await page.goto("/guru");
  await page.fill("#pin1", "2468"); await page.fill("#pin2", "2468");
  await page.click("#pinForm button[type=submit]");
  await page.locator(".portal-card", { hasText: "Basic" }).getByRole("button", { name: "Kartu QR" }).click();
  const cards = page.locator("#printSheet .qr-card");
  await expect(cards).toHaveCount(6);
  await expect(cards.nth(3)).toContainText("Pos 3");
  await expect(cards.nth(3).locator("svg")).toHaveAttribute("aria-label", "Kode QR Pos 3");
  const link = (i: number) => cards.nth(i).locator(".qr-code").getAttribute("data-link");
  expect(await link(3)).toMatch(/\/\?map=basic&pos=3$/);
  await page.fill("#qrCode", "abc");
  await expect(page.locator("#qrMsg")).toHaveText("Kode terdiri dari 6 huruf/angka.");
  expect(await link(3)).not.toContain("kode=");
  await page.fill("#qrCode", "kq7m2p");
  expect(await link(3)).toMatch(/\/\?map=basic&pos=3&kode=KQ7M2P$/);
  await page.fill("#qrCode", "");
  await page.click("#printGo");
  await expect.poll(() => page.evaluate(() => (window as unknown as { printed: number }).printed)).toBe(1);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-bar")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  const pos3 = new URL((await link(3))!).search, pos0 = new URL((await link(0))!).search;

  // A new device scans Pos 3 before Pos 0 is done: name the group, then the post opens for the field measurement only.
  await page.goto(`/${pos3}`);
  await expect(page.locator("#chosenName")).toHaveText("Basic");
  await page.fill("#gname", "Kelompok Lapangan");
  await page.click("#startForm button[type=submit]");
  await expect(page.locator("#postOv")).toBeVisible();
  await expect(page.locator("#ptitle")).toHaveText("Gedung Kelas B");
  await expect(page.locator(".field-chip")).toHaveText("Kartu QR");
  await expect(page.locator(".field-gate")).toContainText("setelah Pos 0");
  await expect(page.locator("#ans")).toBeDisabled();
  await expect(page.locator("#phys")).toBeFocused();
  await page.fill("#phys", "12,4");
  await page.click("#physForm button[type=submit]");
  const physical = () => page.evaluate(() => JSON.parse(localStorage.getItem("geotrails.peta.progress.basic")!).posts.map((p: { physical: number | null }) => p.physical));
  await expect.poll(physical).toEqual([null, null, null, 12.4, null, null]);
  await expect(page).toHaveURL(/\?map=basic$/);

  // The same device scans Pos 0: the group resumes straight into it, the answer can be checked there too.
  await page.goto(`/${pos0}`);
  await expect(page.locator("#startOv")).toBeHidden();
  await expect(page.locator("#groupName")).toHaveText("Kelompok Lapangan");
  await expect(page.locator("#ptitle")).toHaveText("Tiang Bendera");
  await expect(page.locator("#ans")).toBeEnabled();
  await page.fill("#phys", "12,9");
  await answer(page, "12,6");
  await expect(page.locator(".fb.green")).toBeVisible();
  await expect(page.locator("#physOut")).toContainText("lebih kecil dari hasil fisik");
  await expect.poll(physical).toEqual([12.9, null, null, 12.4, null, null]);
});

test("siswa: Size It Up — tebak, ungkap, hitung, refleksi; skor estimasi terpisah", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".map-card", { hasText: "Contoh Size It Up" })).toContainText("8 pos");
  await page.goto("/?map=sizeitup&pos=0");
  await page.fill("#gname", "Kelompok Taksir");
  await page.click("#startForm button[type=submit]");

  // Tebak: the question and its numbers wait; the slider shows no metres.
  const range = page.locator("#siuRange");
  await expect(range).toBeFocused();
  await expect(page.locator(".siu-steps .now")).toContainText("Tebak");
  await expect(page.locator("#post .task")).toHaveCount(0);
  await expect(range).toHaveAttribute("aria-valuetext", /^posisi \d+ dari 100$/);
  await page.keyboard.press("End");
  await expect(range).toHaveValue("400");
  await page.click("#siuMinus");
  await expect(range).toHaveValue("398");
  await range.fill("162"); // 0,8 + 3,2 × 162/400 ≈ 2,1 m
  await page.click("#siuLock");

  // Ungkap
  await expect(page.locator(".siu-steps .now")).toContainText("Ungkap");
  await expect(page.locator("#siuNums")).toContainText("2,1 m");
  await expect(page.locator(".siu-score dd")).toHaveText("100");
  await expect(page.locator("#estScore")).toHaveText("100");
  await page.click("#siuNext");

  // Hitung, then the automatic Refleksi.
  await expect(page.locator(".siu-steps .now")).toContainText("Hitung");
  await expect(page.locator("#post .task")).toContainText("2,1 m");
  await page.fill("#ans", "1,89");
  await page.click("#ansForm button[type=submit]");
  await expect(page.locator(".fb.green")).toBeVisible();
  await expect(page.locator(".siu-refl")).toContainText("Tebakanmu sangat dekat");
  await expect(page.locator("#score")).toHaveText("100");
  await page.click("#closeBtn");

  // One lock per post: opening it again shows the result, not the slider.
  await page.goto("/?map=sizeitup&pos=0");
  await expect(page.locator(".siu-card")).toContainText("skor 100");
  await expect(page.locator("#siuRange")).toHaveCount(0);
  await page.click("#xBtn");

  // A post without an estimate block plays as before.
  await page.goto("/?map=sizeitup&pos=3");
  await expect(page.locator("#ans")).toBeEnabled();
  await expect(page.locator(".siu-steps")).toHaveCount(0);
  await page.click("#xBtn");

  // Log and CSV list the estimates apart.
  await page.click("#openLog");
  await expect(page.locator("#log .sub")).toContainText("Total 100 poin + 100 estimasi");
  await expect(page.locator("#csvBox")).toHaveValue(/kelompok,pos,yang_ditebak,tebakan,sebenarnya,satuan,galat_persen,skor_estimasi\nKelompok Taksir,0,tinggi pintu kelas,2\.1,2\.1,m,0\.2,100/);
});

test("siswa: layar Selesai Size It Up memisahkan skor soal dan estimasi", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const posts = Array.from({ length: 8 }, (_, id) => ({ id, result: "green", answer: 1, attempts: [1], hints: 0, time: 5, score: 100, work: "", physical: null,
      est: id === 3 ? null : { guess: 1, err: id === 0 ? 10 : 20, score: id === 0 ? 91 : 68 } }));
    localStorage.setItem("geotrails.peta.progress.sizeitup", JSON.stringify({ name: "Tim Selesai", color: "#E4572E", pos: [17, 22], posts, started: Date.now(), finShown: true, reflection: [] }));
  });
  await page.goto("/?map=sizeitup");
  await page.click("#resumeBtn");
  await page.click("#openLog");
  await page.click("#reflBtn");
  const fin = page.locator("#fin");
  await expect(fin.locator(".big")).toHaveText(String(800 + 91 + 6 * 68));
  await expect(fin.locator(".siu-fin")).toContainText("Skor soal800");
  await expect(fin.locator(".siu-fin")).toContainText("Skor estimasi499");
  await expect(fin.locator(".siu-fin")).toContainText("Galat rata-rata tim18,6%");
});
