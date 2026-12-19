import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import "../styles/base.css";
import "../styles/peta.css";
import "../styles/portal.css";

import { checkPin, hashPin, validPin } from "../core/pin";
import { loadTeacher, saveTeacher } from "../core/store";
import { cloudEnabled, emulatorHost, loadCloud } from "../cloud/config";
import { $, esc } from "../ui/dom";
import { showEditor } from "../portal/editor";
import { showList } from "../portal/list";
import { initSync } from "../portal/sync";
import { getMap } from "../map/store";
import { registerOffline } from "../ui/offline";

/*
 * Teacher portal for the Peta app: manage maps and edit them on a grid.
 * Uses the same local teacher PIN as the original Mode guru.
 */

const teacher = loadTeacher();
$("demoBadge").hidden = !teacher.demo;

function gate(note = ""): void {
  const creating = !teacher.pinHash;
  $("main").innerHTML = `<form class="pin portal-pin" id="pinForm">
      <h1>Portal Guru</h1>
      ${note ? `<p class="pin-note" role="status">${esc(note)}</p>` : ""}
      <p>${creating ? "Buat PIN guru (4–8 angka). PIN disimpan hanya di laptop ini." : "Masukkan PIN guru."}</p>
      <div class="field"><label for="pin1">PIN</label><input id="pin1" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></div>
      ${creating ? `<div class="field"><label for="pin2">Ulangi PIN</label><input id="pin2" type="password" inputmode="numeric" autocomplete="off" maxlength="8"></div>` : ""}
      <div class="pin-msg" id="pinMsg" aria-live="polite"></div>
      <div class="row"><button class="btn primary" type="submit">${creating ? "Simpan PIN" : "Buka"}</button></div>
      <small>PIN ini sama dengan PIN Mode guru di GeoTrails. PIN hanya menjaga portal dari siswa, bukan pengaman sungguhan.</small>
      ${!creating && cloudEnabled ? `<div class="pin-forgot"><button type="button" class="btn ghost" id="pinForgot">Lupa PIN? Masuk dengan Google</button>
        <small>Untuk guru yang sudah punya kelas atau peta tersimpan di akun Google. Setelah masuk, Bapak/Ibu membuat PIN baru untuk perangkat ini.</small></div>` : ""}
    </form>`;
  // Focus now, not in a timer: a delayed focus can pull the caret back to #pin1 while
  // the teacher (or a test) is already typing in #pin2.
  $("pin1").focus();
  document.getElementById("pinForgot")?.addEventListener("click", async () => {
    const msg = $("pinMsg");
    msg.textContent = "Memeriksa akun…";
    try {
      const cloud = await loadCloud(), t = await cloud.currentTeacher();
      if (!(await cloud.isKnownTeacher(t.uid))) {
        await cloud.signOutTeacher();
        msg.textContent = "Akun ini belum punya kelas atau peta di GeoTrails, jadi PIN tidak bisa diganti. Masuk dengan akun guru yang biasa dipakai.";
        return;
      }
      teacher.pinHash = "";
      saveTeacher(teacher);
      gate(`Masuk sebagai ${t.name}. Buat PIN baru untuk perangkat ini.`);
    } catch {
      msg.textContent = "Masuk dibatalkan atau tidak bisa terhubung ke internet.";
    }
  });
  $("pinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const p1 = $<HTMLInputElement>("pin1").value.trim(), msg = $("pinMsg");
    if (creating) {
      const p2 = $<HTMLInputElement>("pin2").value.trim();
      if (!validPin(p1)) { msg.textContent = "PIN harus 4–8 angka."; return; }
      if (p1 !== p2) { msg.textContent = "Kedua PIN belum sama."; return; }
      teacher.pinHash = await hashPin(p1);
      saveTeacher(teacher);
    } else if (!(await checkPin(p1, teacher.pinHash))) {
      msg.textContent = "PIN salah."; $<HTMLInputElement>("pin1").select(); return;
    }
    sessionStorage.setItem("geotrails.peta.unlocked", "1");
    open();
  });
}

function open(): void {
  $("lockBtn").hidden = false;
  initSync();
  // ?edit=<id> reopens a map in the editor (e.g. after a reload).
  const editing = getMap(new URLSearchParams(location.search).get("edit") ?? "");
  if (editing && !editing.builtIn) showEditor($("main"), editing, teacher);
  else showList($("main"), teacher);
}

// Automated tests sign in without the Google popup (emulator builds only).
if (emulatorHost) Object.assign(window, { geotrailsTestSignIn: async (sub: string, name: string) => (await loadCloud()).signInForTests(sub, name) });

$("lockBtn").onclick = () => { sessionStorage.removeItem("geotrails.peta.unlocked"); location.reload(); };
// Stay unlocked for this browser tab (so returning from the editor does not ask again).
if (sessionStorage.getItem("geotrails.peta.unlocked") === "1" && teacher.pinHash) open(); else gate();

registerOffline();
