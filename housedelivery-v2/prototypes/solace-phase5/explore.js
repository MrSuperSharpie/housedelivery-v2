import { cinematicEase as fade } from "./timing.js";

// The invitation has its own clock. It never extends, seeks or retimes the score.
export function exploration(take, resume) {
  const body = document.body;
  const byId = (id) => document.getElementById(id);
  const button = document.createElement("button");
  button.id = "take";
  button.disabled = true;
  button.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/></svg><span>Take Control</span>`;
  document.querySelector(".actions").prepend(button);
  button.onclick = () => (body.classList.contains("explore") ? resume() : take(false));
  if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen)
    byId("full").hidden = true;
  byId("caption").insertAdjacentHTML(
    "beforeend",
    `
    <div id="invite" aria-live="polite">
      <strong>Now, it’s your turn.</strong>
      <span>Rotate. Zoom. Take it apart. <br>Put it back together.</span>
    </div>`,
  );
  const invite = byId("invite");
  const guide = document.createElement("div");
  guide.id = "guide";
  guide.textContent = navigator.maxTouchPoints
    ? "Swipe to rotate · Pinch to zoom"
    : "Drag to rotate · Scroll to zoom";
  byId("caption").after(guide);
  document
    .querySelector(".scrub")
    .insertAdjacentHTML("afterbegin", '<div id="hint">Drag to take the home apart.</div>');
  byId("progress").setAttribute("aria-describedby", "hint");
  let inviting = false;
  function show(elapsed, automatic, reduced) {
    const t = reduced ? 10 : elapsed - (automatic ? 1.55 : 0.2);
    body.style.setProperty("--tools", fade((t + 0.32) / 0.84));
    body.style.setProperty("--guide", fade((t - 0.95) / 0.95));
    invite.firstElementChild.style.opacity = fade(t / 1.15);
    invite.lastElementChild.style.opacity = fade((t - 0.63) / 1.1);
  }
  function mode(active, automatic = false) {
    inviting = active;
    body.classList.toggle("explore", active);
    body.classList.toggle("inviting", active);
    button.hidden = active && automatic;
    button.lastElementChild.textContent = active ? "Resume" : "Take Control";
    if (active) show(0, automatic, false);
    else body.classList.remove("zoomed");
  }
  function engage() {
    if (!inviting) return;
    inviting = false;
    body.classList.remove("inviting");
    body.style.setProperty("--tools", 1);
  }
  return {
    button,
    show,
    mode,
    engage,
    get inviting() {
      return inviting;
    },
  };
}
