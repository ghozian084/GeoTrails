import { percentDiff } from "../core/compare";
import { csvJoin, toCsv } from "../core/csv";
import { idNum } from "../core/estimate";
import { $, esc, fmt, toast } from "./dom";
import { app, estimates, hasEstimates, isGateDone, map, S, total } from "../map/session";
import { clearProgress } from "../map/store";
import { allDone, openFinish } from "./finish";

/* Log for the Peta app (adapted from src/ui/log.ts): per map, any number of posts. */
const posts = () => app.posts;

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
/** CSV: the usual table, then (Size It Up) the estimates as a second small table after a blank line. */
const csv = () => {
  const base = toCsv(S(), posts());
  if (!hasEstimates()) return base;
  const rows: (string | number)[][] = [["kelompok", "pos", "yang_ditebak", "tebakan", "sebenarnya", "satuan", "galat_persen", "skor_estimasi"]];
  S().posts.forEach((st, i) => {
    const e = posts()[i].estimate;
    if (e) rows.push([S().name, i, e.what, st.est ? Math.round(st.est.guess * 100) / 100 : "", e.value, e.unit, st.est ? Math.round(st.est.err * 10) / 10 : "", st.est ? st.est.score : ""]);
  });
  return `${base}\n\n${csvJoin(rows)}`;
};
const estCell = (i: number) => {
  const e = posts()[i].estimate, st = S().posts[i].est;
  return !hasEstimates() ? "" : `<td class="num">${!e ? "–" : st ? `${idNum(st.err, 1)}% · ${st.score}` : "belum"}</td>`;
};
const diff = (a: number | null, p: number | null) => {
  const d = percentDiff(a, p);
  return d == null ? "–" : `${d > 0 ? "+" : d < 0 ? "−" : ""}${fmt(Math.abs(d), 1)}%`;
};

export function openLog(): void {
  if (!app.S) { toast("Mulai jelajah dulu"); return; }
  const rows = S().posts.map((st, i) => {
    const lbl = st.result === "green" ? "hijau" : st.result === "orange" ? "oranye" : (i === 0 || isGateDone() ? "terbuka" : "terkunci");
    const cls = st.result || (i === 0 || isGateDone() ? "open" : "");
    return `<tr><td class="num">${i}</td><td>${esc(posts()[i].title)}</td><td><span class="pill ${cls}">${lbl}</span></td><td class="num">${st.answer != null ? fmt(st.answer) + " " + esc(posts()[i].unit) : "–"}</td><td class="num">${st.attempts.length}</td><td class="num">${st.hints}</td><td class="num">${mmss(st.time)}</td><td class="num">${st.score}</td><td class="num">${st.physical != null ? fmt(st.physical) + " " + esc(posts()[i].unit) : "–"}</td><td class="num">${diff(st.answer, st.physical)}</td>${estCell(i)}</tr>`;
  }).join("");
  $("log").innerHTML = `<h2>Log ${esc(S().name)}</h2><p class="sub">Peta ${esc(map().name)} · Total ${total()} poin${hasEstimates() ? ` + ${estimates().score} estimasi` : ""} · ${S().posts.filter((p) => p.result).length}/${S().posts.length} pos selesai</p>
   <div class="tblwrap"><table><thead><tr><th>Pos</th><th>Objek</th><th>Hasil</th><th style="text-align:right">Jawaban</th><th style="text-align:right">Coba</th><th style="text-align:right">Petunjuk</th><th style="text-align:right">Durasi</th><th style="text-align:right">Poin</th><th style="text-align:right">Fisik</th><th style="text-align:right">Selisih</th>${hasEstimates() ? `<th style="text-align:right">Estimasi</th>` : ""}</tr></thead><tbody>${rows}</tbody></table></div>
   <textarea id="csvBox" readonly aria-label="Data CSV">${esc(csv())}</textarea>
   <div class="row"><button class="btn primary" id="copyBtn">Salin CSV</button><button class="btn" id="dlBtn">Unduh .csv</button><small id="copyMsg"></small><span class="spacer"></span>${allDone() ? `<button class="btn" id="reflBtn">Refleksi</button>` : ""}<button class="btn ghost" id="resetBtn">Mulai ulang</button><button class="btn" id="closeLog">Tutup</button></div>`;
  $("logOv").hidden = false;
  $("closeLog").onclick = () => ($("logOv").hidden = true);
  const rb = document.getElementById("reflBtn");
  if (rb) rb.onclick = () => { $("logOv").hidden = true; openFinish(); };
  $("copyBtn").onclick = () => {
    const t = $<HTMLTextAreaElement>("csvBox");
    const ok = () => ($("copyMsg").textContent = "Tersalin. Tempel ke spreadsheet.");
    const fallback = () => { t.select(); $("copyMsg").textContent = "Teks sudah dipilih. Tekan Ctrl+C."; };
    try { navigator.clipboard.writeText(t.value).then(ok, fallback); } catch { fallback(); }
  };
  $("dlBtn").onclick = () => {
    try {
      const b = new Blob([csv()], { type: "text/csv" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(b);
      a.download = `geotrails-${map().name.replace(/\W+/g, "-")}-${S().name.replace(/\W+/g, "-")}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
    } catch { /* download unsupported */ }
    $("copyMsg").textContent = "Jika unduhan tidak muncul, pakai Salin CSV.";
  };
  let armed = false;
  $("resetBtn").onclick = () => {
    if (!armed) {
      armed = true;
      $("resetBtn").textContent = "Yakin? Klik lagi untuk hapus progres";
      $("resetBtn").classList.add("tape");
      setTimeout(() => { armed = false; const b = $("resetBtn"); if (b) { b.textContent = "Mulai ulang"; b.classList.remove("tape"); } }, 4000);
      return;
    }
    clearProgress(map().id);
    location.reload();
  };
}
