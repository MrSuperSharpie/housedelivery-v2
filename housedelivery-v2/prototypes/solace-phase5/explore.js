// Loaded only in direct exploration mode. The original film has its own transport.
export function exploration({ reset, cancel }) {
  document.body.classList.add("explore");
  const actions = document.querySelector(".actions");
  const scrub = document.querySelector(".scrub");
  const touch = matchMedia("(pointer:coarse)").matches || navigator.maxTouchPoints;
  const svg = (paths) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + paths + "</svg>";
  const play = svg('<path d="M7 4l12 8-12 8z" fill="currentColor"/>');
  actions.insertAdjacentHTML(
    "afterbegin",
    '<a href="/experience?film" class="film">' + play + "Watch the Film</a>",
  );
  actions.insertAdjacentHTML(
    "beforeend",
    '<button id="help" title="Interaction hints" aria-label="Interaction hints" aria-controls="hints" aria-expanded="true">?</button>',
  );
  actions.querySelector(".film").addEventListener("click", () => {
    try {
      sessionStorage.setItem("solace-film", String(Date.now()));
    } catch {
      /* Use the poster page. */
    }
  });
  document.querySelector("#reset").append("Reset View");
  document.querySelector("#reset").onclick = reset;
  const gestures = [
    [
      '<path d="M3 10c0-8 18-8 18 0m-3-2 3 3 2-4M9 21l-5-6c-1-2 1-3 3-1l2 1V9a1.5 1.5 0 0 1 3 0v4l5-1c3 0 3 3 2 6l-1 3"/>',
      touch ? "Swipe to rotate" : "Drag to rotate",
    ],
    [
      '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
      touch ? "Pinch to zoom" : "Scroll to zoom",
    ],
    [
      '<path d="M2 7h9m5 0h6M2 17h4m5 0h11"/><circle cx="13.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
      touch ? "Slide to take the home apart" : "Move the slider to take the home apart",
    ],
  ];
  document
    .querySelector("header")
    .insertAdjacentHTML(
      "afterend",
      '<aside id="hints">' +
        gestures.map(([icon, label]) => "<span>" + svg(icon) + label + "</span>").join("") +
        "</aside>",
    );
  scrub.insertAdjacentHTML("afterbegin", '<div class="guide">Slide to reveal what goes into a home.</div>');
  const hints = document.querySelector("#hints");
  const help = document.querySelector("#help");
  function show(on) {
    hints.classList.toggle("dismissed", !on);
    hints.setAttribute("aria-hidden", String(!on));
    help.setAttribute("aria-expanded", String(on));
  }
  help.onclick = () => show(hints.classList.contains("dismissed"));
  const engage = () => {
    cancel();
    if (!hints.classList.contains("dismissed")) show(false);
  };
  const scene = document.querySelector("#scene");
  scene.addEventListener("pointerdown", cancel);
  scene.addEventListener("pointermove", (e) => {
    if (e.buttons) engage();
  });
  scene.addEventListener("wheel", engage, { passive: true });
  scene.addEventListener("keydown", (e) => {
    if (/^(Arrow|[+=-])/.test(e.key)) engage();
  });
  scrub.addEventListener("pointerdown", cancel);
  scrub.addEventListener("input", engage);
}
