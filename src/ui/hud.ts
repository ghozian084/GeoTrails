import type { Post } from "../core/types";
import { $, esc } from "./dom";
import { control } from "../map/control";
import { app, estimates, hasEstimates, isGateDone, S, total } from "../map/session";

/* HUD for the Peta app (adapted from src/ui/hud.ts). */

export function updateHud(): void {
  if (!app.S) return;
  $("score").textContent = String(total());
  // Size It Up: estimation points are shown apart from the question points.
  const box = document.getElementById("estBox");
  if (box) { box.hidden = !hasEstimates(); $("estScore").textContent = String(estimates().score); }
  $("dots").innerHTML = S().posts
    .map((p, i) => control().locked.has(i) && !p.result
      ? `<span class="locked" title="Pos ${i}: dikunci guru">${i}</span>`
      : `<span class="${p.result || (i === 0 || isGateDone() ? "open" : "")}" title="Pos ${i}: ${esc(app.posts[i].title)}">${i}</span>`)
    .join("");
}

/** Bottom prompt shown when the avatar stands next to a post. */
export function showPrompt(p: Post | undefined): void {
  $("prompt").hidden = !p;
  if (p) {
    $("promptSub").textContent = `Pos ${p.id} · ${p.place}`;
    $("promptTitle").textContent = p.title;
  }
}
