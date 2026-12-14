const byId = (id) => document.getElementById(id);
const video = document.querySelector("video");
const theatre = byId("theatre");
const seek = byId("seek");
let hideTimer, bufferTimer;
function icon(id, label, name) {
  const button = byId(id);
  button.title = label;
  button.setAttribute("aria-label", label);
  button.querySelector("use").setAttribute("href", "#" + name);
}
function wake() {
  theatre.classList.remove("still");
  clearTimeout(hideTimer);
  if (!video.paused) hideTimer = setTimeout(() => theatre.classList.add("still"), 2000);
}
function status(message = "") {
  clearTimeout(bufferTimer);
  byId("status").textContent = message;
}
function transport() {
  const ended = video.ended;
  byId("invitation").hidden = !ended;
  byId("tools").hidden = ended;
  byId("resume").hidden = ended || !video.paused;
  icon("toggle", video.paused ? "Play" : "Pause", video.paused ? "triangle" : "pause");
  wake();
}
async function play() {
  status();
  if (!video.src || video.error) video.src = video.dataset.film;
  if (video.ended) video.currentTime = 0;
  try {
    await video.play();
  } catch (error) {
    if (error.name === "AbortError") return;
    if (error.name !== "NotAllowedError") status("Film unavailable. Press play to retry.");
    transport();
  }
}
function openFilm() {
  byId("cover").hidden = true;
  theatre.hidden = false;
  video.focus({ preventScroll: true });
  play();
}
async function closeFilm() {
  video.pause();
  if (document.fullscreenElement) await document.exitFullscreen();
  theatre.hidden = true;
  byId("cover").hidden = false;
  if (video.readyState) video.currentTime = 0;
  if (location.search) history.replaceState(null, "", location.pathname);
  byId("watch").focus({ preventScroll: true });
}
function toggle() {
  if (video.ended) return;
  if (video.paused) play();
  else video.pause();
}
function mute() {
  const silent = video.muted || video.volume === 0;
  if (!video.volume) video.volume = 1;
  video.muted = !silent;
}
async function full() {
  if (document.fullscreenElement) await document.exitFullscreen();
  else if (document.fullscreenEnabled) await theatre.requestFullscreen();
  else video.webkitEnterFullscreen?.();
}
function time() {
  const seconds = Math.floor(video.currentTime);
  byId("time").value = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  seek.value = video.currentTime;
  seek.setAttribute("aria-valuetext", byId("time").value);
}
video.onloadedmetadata = () => {
  seek.max = video.duration;
};
video.ontimeupdate = time;
video.onvolumechange = () => {
  const silent = video.muted || !video.volume;
  byId("volume").value = silent ? 0 : video.volume;
  icon("audio", silent ? "Unmute" : "Mute", silent ? "muted" : "speaker");
};
video.onplay = video.onpause = transport;
video.onplaying = () => status();
video.onwaiting = () => {
  status();
  bufferTimer = setTimeout(() => {
    if (!video.paused) status("Loading film…");
  }, 700);
};
video.onended = () => {
  status();
  transport();
  byId("invitation").querySelector("a").focus({ preventScroll: true });
};
seek.oninput = () => {
  video.currentTime = Number(seek.value);
};
byId("volume").oninput = (e) => {
  video.volume = Number(e.target.value);
  video.muted = !video.volume;
};
byId("watch").onclick = openFilm;
byId("again").onclick = byId("resume").onclick = () => {
  video.focus();
  play();
};
byId("close").onclick = closeFilm;
byId("full").onclick = full;
byId("audio").onclick = mute;
byId("toggle").onclick = video.onclick = toggle;
document.onfullscreenchange = () =>
  icon("full", document.fullscreenElement ? "Exit full screen" : "Full screen", "expand");
theatre.onpointermove = theatre.onfocusin = wake;
document.addEventListener("keydown", (e) => {
  if (theatre.hidden || e.altKey || e.metaKey || e.ctrlKey) return;
  wake();
  if (e.key === "Escape" && !document.fullscreenElement) return closeFilm();
  if (e.target.closest("input,button,a")) return;
  switch (e.key.toLowerCase()) {
    case " ":
    case "k":
      toggle();
      break;
    case "m":
      mute();
      break;
    case "f":
      full();
      break;
    case "arrowleft":
      video.currentTime = Math.max(0, video.currentTime - 5);
      break;
    case "arrowright":
      video.currentTime += 5;
      break;
    default:
      return;
  }
  e.preventDefault();
});
// Only carry playback intent from a deliberate same-tab 3D action.
if (new URLSearchParams(location.search).has("film")) {
  let requested = false;
  try {
    requested = Date.now() - Number(sessionStorage.getItem("solace-film")) < 30000;
    sessionStorage.removeItem("solace-film");
  } catch {
    /* With private storage disabled, retain the two choices. */
  }
  history.replaceState(null, "", location.pathname);
  if (requested) openFilm();
}
