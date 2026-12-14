import { exploration } from "./explore.js";
import {
  cinematicEase,
  introduction,
  study,
  studyTime,
  opening,
  ending,
  storyTime,
  phases,
  cues,
  sceneAt,
  secondsAt,
  duration,
} from "./timing.js";
import { soundtrack } from "./soundtrack.js";
import { sample } from "./path.js";
import { align, finish } from "./reveal.js";
import { delivery } from "./delivery.js";
import * as T from "three";
import { kit, ease, exposure } from "./kit.js";
import { studio } from "./surfaces.js";
import { envelope, plates } from "./shell.js";
import { rooms } from "./rooms.js";
import { ambientPass } from "./occlusion.js";
import { basement } from "./basement.js";
import { site } from "./site.js";

const $ = (id) => document.getElementById(id);
$("endmark").src = $("mark").src;
const canvas = $("scene"),
  loading = $("loading");
const score = soundtrack($("sound"));
const motion = matchMedia("(prefers-reduced-motion: reduce)");
if (navigator.maxTouchPoints) document.body.classList.add("touch");
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(31, 1, 0.045, 220);
const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, preserveDrawingBuffer: true });
if (!gl) {
  loading.innerText =
    "This interactive model requires WebGL 2. Enable graphics acceleration or open in a compatible browser.";
  throw Error("WebGL 2 unavailable");
}
const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
renderer.shadowMap.enabled = true;
// The house lights are stationary. A camera move alone does not change the shadow map.
const captureMode = new URLSearchParams(location.search).has("capture");
let explore = false,
  bookmark,
  handoff,
  hold,
  demo,
  returnPose = false;
const controls = captureMode ? null : exploration(take, resumeFilm);
renderer.shadowMap.autoUpdate = captureMode;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
const light = studio(renderer, scene),
  model = kit(scene),
  ao = ambientPass(renderer, camera);
const advanced = gl.getExtension("EXT_color_buffer_float") && gl.getParameter(gl.MAX_SAMPLES) >= 4;
[plates, envelope, rooms, site, basement].forEach((build) => build(model));
model.build();
const story = delivery($("delivery"), renderer, scene, model);
const vec = new T.Vector3();
let scrubbed = false,
  showOpening = true;
let p = 0,
  time = 0,
  playing = false,
  dirty = true,
  last = 0,
  visible = [],
  previous = -1,
  wasReturning = false;
let az = 0,
  tilt = 0,
  zoom = 1,
  zoomGoal = 1,
  manual = false,
  stage = -1;
const photo = $("exterior");
const reveal = finish($("reveal"), $("exterior"), $("mark"), phases);
let awakeUntil = 0;
function wake() {
  if ((!showOpening || time >= cues[1]) && time < ending.move) return;
  awakeUntil = performance.now() + 2400;
  document.body.classList.remove("quiet");
}
for (const event of ["pointermove", "pointerdown", "keydown", "focusin"]) addEventListener(event, wake);
const timeline = [
  [0, 0],
  [8.5, 0],
  [11.95, 0.2],
  [12.5, 0.2],
  [15.95, 0.4],
  [16.5, 0.4],
  [19.45, 0.6],
  [20.5, 0.6],
  [22.35, 0.8],
  [23.5, 0.8],
  [25.4, 1],
  [42, 1],
  [46, 0],
  [ending.end, 0],
];

function cinematic(s) {
  for (let i = 1; i < timeline.length; i++) {
    const [a, x] = timeline[i - 1],
      [b, y] = timeline[i];
    if (s <= b) return T.MathUtils.lerp(x, y, ease(s, a, b));
  }
  return 0;
}
function seek(progress) {
  showOpening = false;
  scrubbed = true;
  playing = false;
  p = T.MathUtils.clamp(progress, 0, 1);
  // Scrubbing chooses the outbound branch, so Play continues from this pose.
  let a = opening.wide,
    b = 25.4;
  for (let i = 0; i < 26; i++) {
    const m = (a + b) / 2;
    if (cinematic(m) < p) a = m;
    else b = m;
  }
  time = p === 0 ? opening.wide : p === 1 ? 25.4 : (a + b) / 2;
  invalidate();
}
function boxCorners(g, callback) {
  const { min, max } = g.bounds;
  for (let i = 0; i < 8; i++)
    callback(
      vec
        .set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z)
        .multiplyScalar(g.scale)
        .add(g.offset),
    );
}
function defaultAngle(progress = p, returning = time >= 42) {
  const reveal = ease(progress, 0, 0.36),
    interiors = ease(progress, 0.34, 0.61);
  return [
    -0.199 -
      0.351 * reveal -
      0.19 * interiors -
      (returning ? 0 : 0.078) * ease(progress, 0.6, 0.8) * (1 - ease(progress, 0.8, 1)),
    returning
      ? 0.096 + 0.143 * ease(progress, 0, 0.53)
      : 0.096 + 0.289 * reveal - 0.091 * interiors - 0.055 * ease(progress, 0.77, 1),
  ];
}
// A fit uses the same projected corners across six solver passes.
const points = new Float64Array(model.groups.length * 8 * 3);
let logoBottom, footerTop;
function fit(visible, [a, b], zoom) {
  const w = innerWidth,
    h = innerHeight,
    small = w <= 760;
  const back = new T.Vector3(Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a));
  const right = new T.Vector3(Math.cos(a), 0, -Math.sin(a)),
    up = new T.Vector3().crossVectors(back, right);
  const centre = new T.Box3();
  for (const g of visible) boxCorners(g, (v) => centre.expandByPoint(v));
  const target = centre.getCenter(new T.Vector3());
  const fov = 28,
    unit = h / (2 * Math.tan((fov * Math.PI) / 360));
  // Reserve the actual logo bounds at every breakpoint, including landscape.
  const top = logoBottom + Math.min(14, h * 0.022);
  const foot = footerTop;
  const height = Math.max(h * 0.22, foot - top - Math.min(14, h * 0.018));
  const marginX = w * (small ? 0.459 : 0.429) * zoom,
    marginY = height * 0.458 * zoom;
  let count = 0;
  // Fit the projected bounds, including the two moving room groups, even while orbiting.
  let distance = 1;
  for (const g of visible)
    boxCorners(g, (v) => {
      v.sub(target);
      const x = v.dot(right),
        y = v.dot(up),
        z = v.dot(back);
      points[count++] = x;
      points[count++] = y;
      points[count++] = z;
      distance = Math.max(distance, z + unit * Math.max(Math.abs(x) / marginX, Math.abs(y) / marginY));
    });
  let xoff = 0,
    yoff = 0;
  for (let pass = 0; pass < 6; pass++) {
    let x0 = Infinity,
      x1 = -Infinity,
      y0 = Infinity,
      y1 = -Infinity;
    for (let j = 0; j < count; j += 3) {
      const x = points[j],
        y = points[j + 1],
        z = points[j + 2];
      const scale = unit / Math.max(0.1, distance - z);
      x0 = Math.min(x0, x * scale);
      x1 = Math.max(x1, x * scale);
      y0 = Math.min(y0, y * scale);
      y1 = Math.max(y1, y * scale);
    }
    xoff = -(x1 + x0) / 2;
    yoff = (y0 + y1) / 2;
    if (pass < 5)
      distance *= Math.max(
        0.86,
        1 + 0.64 * (Math.max((x1 - x0) / (2 * marginX), (y1 - y0) / (2 * marginY)) - 1),
      );
  }
  camera.position.copy(target).addScaledVector(back, distance);
  camera.lookAt(target);
  camera.fov = fov;
  camera.setViewOffset(w, h, -xoff, h / 2 - top - height / 2 - yoff, w, h);
  camera.updateMatrixWorld();
  const pivot = new T.Vector3().project(camera);
  return [
    a,
    b,
    camera.position.dot(right),
    camera.position.dot(up),
    camera.position.dot(back),
    pivot.x,
    pivot.y,
  ];
}
let paths, layoutKey;
let measure = true;
function prepare() {
  if (!measure && !captureMode) return;
  measure = false;
  story.resize();
  logoBottom = $("mark").getBoundingClientRect().bottom;
  footerTop = document.querySelector("footer").getBoundingClientRect().top;
  const key = [innerWidth, innerHeight, logoBottom, footerTop].join("/");
  if (key === layoutKey) return;
  layoutKey = key;
  const portrait = innerWidth / innerHeight < 0.86;
  function stops(anchors, returning) {
    return anchors.map((f) => [
      f,
      ...fit(model.layout(f, portrait, returning).visible, defaultAngle(f, returning), 1),
    ]);
  }
  // Only the settled compositions participate in the camera fit. A room moving
  // offstage or becoming transparent can no longer recenter the whole building.
  const returning = stops([0, 0.32, 0.75, 1], true);
  // Keep the projected foundation on the same horizontal track until the
  // final approach. The bare frame and room studies are asymmetric.
  returning[1][6] = returning[2][6] = returning[3][6];
  paths = [stops([0, 0.2, 0.4, 0.6, 0.8, 1], false), returning];
  previous = -1;
}
function framing() {
  if (manual || zoom !== 1) {
    fit(visible, manual ? [az, tilt] : defaultAngle(), zoom);
    if (handoff) blendCamera(handoff);
    return;
  }
  const pose = sample(paths[Number(time >= 42)], p);
  const [, a, b, x, y, z, px, py] = pose;
  const w = innerWidth,
    h = innerHeight,
    unit = h / (2 * Math.tan((14 * Math.PI) / 180));
  camera.rotation.set(-b, a, 0, "YXZ");
  camera.position.set(x, y, z).applyQuaternion(camera.quaternion);
  camera.fov = 28;
  camera.setViewOffset(w, h, (-px * w) / 2 - (x * unit) / z, (py * h) / 2 + (y * unit) / z, w, h);
  camera.updateMatrixWorld();
  align(camera, photo, time, motion.matches);
}
function resize() {
  measure = true;
  previous = -1;
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 740 ? 1.8 : 2));
  renderer.setSize(innerWidth, innerHeight, false);
  invalidate();
}
function ui() {
  const index = scrubbed ? Math.round(p * 5) : cues.findLastIndex((t) => time >= t);
  const openingFade = showOpening ? ease(secondsAt(time), opening.end - 0.24, opening.end + 0.4) : 1;
  const fade = openingFade * (1 - ease(time, 47.65, 48.5));
  $("mark").style.opacity = fade;
  const transition = index === 0 || index === 6 || index === 7 || index === 8 || index > 10;
  const body = document.body;
  body.classList.toggle("dark", secondsAt(time) < 2.6);
  const detail = time >= study.start && time < study.end;
  const plan = time >= 26.5 && time < 41.94;
  const studyOpacity = detail ? ease(studyTime(time), 0, 0.75) * (1 - ease(studyTime(time), 3.62, 4)) : 0;
  if (!explore) {
    $("study").style.opacity = studyOpacity;
    $("study").hidden = !detail && !(plan && storyTime(time) < 22.38);
  }
  // Trade messages within the existing disclosure line so no controls move.
  const notice = plan ? 1 : ease(exposure(p, explore ? returnPose : time >= 42), 0, 0.34);
  $("optional").hidden = notice === 0;
  $("optional").style.opacity = ease(notice, 0.4, 1);
  $("standard").style.opacity = 1 - ease(notice, 0, 0.4);
  const optional = notice >= 0.4;
  if (ui.optional !== optional) {
    ui.optional = optional;
    $("standard").setAttribute("aria-hidden", String(ui.optional));
  }
  body.classList.toggle(
    "quiet",
    (playing || hold != null) &&
      ((showOpening && time < cues[1]) || time >= 47.65) &&
      performance.now() >= awakeUntil,
  );
  body.classList.toggle("advancing", time >= study.start && time < 42);
  body.classList.toggle("signature", index === 11);
  body.classList.toggle("ended", index === 12);
  body.classList.toggle("home", index === 9);
  $("description").hidden = !plan;
  if (!explore) $("delivery").hidden = !plan && !detail;
  const intro = index === 0 && showOpening ? introduction.findLast((cue) => cue.at <= secondsAt(time)) : null;
  const heading = detail
    ? study.title
    : (intro?.text ?? (index === 0 && !showOpening ? "Finished Home" : phases[index]));
  body.classList.toggle("opening", Boolean(intro));
  if (index !== stage || $("title").textContent !== heading) {
    stage = index;
    $("kicker").hidden = index >= 6;
    $("endmark").hidden = index !== 12;
    $("title").textContent = heading;
  }
  const textFade =
    index === 9
      ? ease(time, cues[9], 39.43) * (1 - ease(time, 41.88, cues[10]))
      : transition
        ? 1
        : scrubbed
          ? 1
          : ease(time, cues[index], cues[index] + 0.42) *
            (1 -
              (index === 5
                ? ease(secondsAt(time), secondsAt(study.start) - 0.32 / 0.85, secondsAt(study.start))
                : ease(time, cues[index + 1] - 0.32, cues[index + 1])));
  $("caption").style.opacity = transition && !scrubbed ? 0 : fade * textFade;
  const label = playing
    ? "Pause"
    : explore || time >= ending.end
      ? "Replay"
      : time > 0
        ? "Play"
        : "Explore the Home";
  if ($("play").title !== label) {
    $("play").title = label;
    $("play").setAttribute("aria-label", label);
    $("play").querySelector("span").textContent = label;
    $("symbol").setAttribute(
      "d",
      playing
        ? "M6 4h4v16H6zM14 4h4v16h-4z"
        : label === "Replay"
          ? "M4 3v7h7L8.2 7.2A6.5 6.5 0 1 1 6 14H3.8A8.65 8.65 0 1 0 6.7 5.7Z"
          : "M7 4l13 8-13 8z",
    );
  }
  if (p === ui.progress && heading === ui.heading) return;
  ui.progress = p;
  ui.heading = heading;
  $("progress").value = p * 100;
  $("progress").setAttribute("aria-valuetext", heading + ", " + Math.round(100 * p) + "%");
  document.querySelector(".scrub").style.setProperty("--pct", 100 * p + "%");
  document.querySelectorAll(".line b").forEach((el, i) => el.classList.toggle("past", i <= 5 * p));
}
// The renderer preserves its colour buffer. During a caption hold or a photo
// blend, reuse it if the view, lens and all house transforms are unchanged.
let frameValid = false;
const lastView = new T.Matrix4(),
  lastProjection = new T.Matrix4();
function draw() {
  // Camera-only updates do not change captions or disclosure text.
  if (explore) document.body.classList.toggle("zoomed", zoom > 1.03);
  if (!explore || previous !== p || stage < 0) ui();
  prepare();
  const returning = explore ? returnPose : time >= 42;
  if (previous !== p || wasReturning !== returning) {
    wasReturning = returning;
    visible = model.pose(p, innerWidth / innerHeight < 0.86, returning);
    previous = p;
    light.update(p, true, exposure(p, returning));
    frameValid = false;
    if (model.shadowsChanged) renderer.shadowMap.needsUpdate = true;
  }
  const plan = !explore && !$("delivery").hidden;
  framing();
  const local = storyTime(time);
  const detail = time >= study.start && time < study.end;
  if (plan) {
    frameValid = false;
    if (detail) story.detail(studyTime(time));
    else story.render(local, camera);
  }
  const alpha = detail ? 1 - ease(studyTime(time), 0, 0.75) : plan ? ease(local, 35.28, 35.94) : 1;
  canvas.style.opacity = String(alpha);
  const changed =
    !frameValid || !lastView.equals(camera.matrixWorld) || !lastProjection.equals(camera.projectionMatrix);
  if ((captureMode || changed) && alpha > 0 && time < ending.photo && time >= opening.start) {
    ao.draw(scene, advanced && innerWidth >= 740);
    lastView.copy(camera.matrixWorld);
    lastProjection.copy(camera.projectionMatrix);
    frameValid = true;
  }
  if (!explore) reveal(time, motion.matches, !playing, showOpening);
  dirty = false;
}
// Blend the lens and subject distance together. A linear FOV interpolation
// would make the house swell while leaving the level photographic view.
function blendCamera({ from, elapsed, automatic }) {
  const k = cinematicEase(automatic ? (elapsed - 1.22) / 1.62 : elapsed / 0.82);
  const pivot = new T.Vector3(0, 1.6, 10.72);
  const depth = (cam) => -pivot.clone().applyMatrix4(cam.matrixWorldInverse).z;
  const scale = (cam) => 1 / (depth(cam) * Math.tan(T.MathUtils.degToRad(cam.fov / 2)));
  const magnification = T.MathUtils.lerp(scale(from), scale(camera), k);
  camera.position.lerp(from.position, 1 - k);
  camera.quaternion.slerp(from.quaternion, 1 - k);
  camera.updateMatrixWorld();
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(1 / (depth(camera) * magnification)));
  const { offsetX, offsetY } = camera.view;
  const x = (from.view.offsetX * innerWidth) / from.view.fullWidth;
  const y = (from.view.offsetY * innerHeight) / from.view.fullHeight;
  camera.setViewOffset(
    innerWidth,
    innerHeight,
    T.MathUtils.lerp(x, offsetX, k),
    T.MathUtils.lerp(y, offsetY, k),
    innerWidth,
    innerHeight,
  );
}
const fades = [];
function take(automatic) {
  if (explore || !loading.hidden || captureMode) return;
  bookmark = time < ending.end ? { time, p, showOpening } : null;
  hold = null;
  playing = false;
  score.sync(secondsAt(time), false, 0.175);
  const from = camera.clone();
  if (time >= ending.photo && !motion.matches) {
    const push = 1 + 0.025 * ease(time, ending.photo, ending.photo + 4);
    from.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(from.fov / 2)) / push));
    from.view.offsetY *= push;
  }
  // Keep the actual composited layers in place over the first manual render.
  // No image fetch, WebGL readback, or new renderer at the seam.
  for (const id of ["intro", "launch", "study", "delivery", "reveal"]) {
    const node = $(id);
    if (!node.hidden)
      fades.push(
        node.animate([{ opacity: node.style.opacity || 1 }, { opacity: 0 }], {
          duration: motion.matches ? 0 : automatic ? 1800 : 600,
          easing: "cubic-bezier(.37,0,.63,1)",
          fill: "forwards",
        }),
      );
  }
  canvas.style.filter = "none";
  document.body.classList.remove("photograph");
  returnPose = time >= 42 && time < 46;
  [az, tilt] = defaultAngle();
  explore = manual = true;
  controls.mode(true, !bookmark);
  stage = -1;
  seek(p);
  handoff = { from, elapsed: 0, automatic };
  last = performance.now();
}
function advanceHandoff(dt) {
  const step = handoff;
  step.elapsed = motion.matches ? 10 : step.elapsed + dt;
  if (controls.inviting) controls.show(step.elapsed, step.automatic, motion.matches);
  if (step.elapsed >= (step.automatic ? 3.6 : 2.2)) {
    handoff = null;
    if (step.automatic && controls.inviting && !motion.matches) demo = { elapsed: 0, start: az };
  }
  dirty = true;
}
function engage() {
  if (!explore) take(false);
  if (!explore) return;
  demo = null;
  if (handoff && handoff.automatic && handoff.elapsed < 2.84) {
    handoff = { from: camera.clone(), elapsed: 0, automatic: false };
    for (const fade of fades) fade.playbackRate = 4;
  }
  controls.engage();
  invalidate();
}
function leave() {
  hold = handoff = demo = bookmark = null;
  fades.splice(0).forEach((a) => a.cancel());
  if (explore) {
    controls.mode(false);
    reveal.invalidate();
  }
  manual = explore = scrubbed = false;
  stage = -1;
  zoom = zoomGoal = 1;
  invalidate();
}
function resumeFilm() {
  if (!bookmark) return;
  // Dissolve the visitor's view into the exact paused shot, even if they
  // moved to an entirely different stage while the score was paused.
  if (!motion.matches) {
    const still = document.createElement("canvas");
    still.width = canvas.width;
    still.height = canvas.height;
    still.getContext("2d").drawImage(canvas, 0, 0);
    still.className = "resume-frame";
    $("launch").after(still);
    still.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: "ease-in-out" }).onfinish = () =>
      still.remove();
  }
  ({ time, p, showOpening } = bookmark);
  leave();
  wake();
  playing = true;
  score.play(secondsAt(time));
  last = performance.now();
}
function reset() {
  score.sync(secondsAt(time), false);
  leave();
  showOpening = true;
  $("reveal")
    .getAnimations()
    .forEach((anim) => anim.cancel());
  scrubbed = false;
  p = time = 0;
  playing = false;
  invalidate();
  az = tilt = 0;
  zoom = zoomGoal = 1;
  manual = false;
}
$("reset").onclick = () => {
  if (!explore) return reset();
  engage();
  handoff = null;
  returnPose = false;
  [az, tilt] = defaultAngle(0, false);
  zoom = zoomGoal = 1;
  seek(0);
};
$("advantage").onclick = () => {
  reset();
  time = study.end;
  invalidate();
  p = 1;
  scrubbed = false;
  playing = true;
  score.play(secondsAt(time));
  last = performance.now();
};
$("progress").onpointerdown = engage;
$("progress").oninput = (e) => {
  engage();
  returnPose = false;
  seek(+e.target.value / 100);
};
$("play").onclick = () => {
  if (explore || time >= ending.end) reset();
  if (time === 0) awakeUntil = 0;
  playing = !playing;
  if (playing) score.play(secondsAt(time));
  else score.sync(secondsAt(time), false);
  invalidate();
  last = performance.now();
};
for (const button of [$("full"), $("sound")]) {
  button.addEventListener("click", () => {
    if (explore && (handoff || demo)) engage();
  });
}
$("full").onclick = async () => {
  const doc = document;
  try {
    if (doc.fullscreenElement || doc.webkitFullscreenElement)
      await (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc);
    else
      await (doc.documentElement.requestFullscreen || doc.documentElement.webkitRequestFullscreen).call(
        doc.documentElement,
      );
  } catch {
    $("full").title = "Full screen unavailable in this browser";
  }
};
document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "Exit full screen" : "Full screen";
  $("full").title = label;
  $("full").setAttribute("aria-label", label);
});
function rotate(dx, dy) {
  engage();
  az -= dx * 0.005;
  tilt = T.MathUtils.clamp(tilt + dy * 0.005, 0.05, 0.69);
  invalidate();
}
function magnify(f) {
  engage();
  zoomGoal = T.MathUtils.clamp(zoomGoal * f, 0.75, explore ? 2.4 : 1.072);
  invalidate();
}
canvas.onwheel = (e) => {
  e.preventDefault();
  magnify(Math.exp(-e.deltaY * 0.0011));
};
const pointers = new Map();
canvas.onpointerdown = (e) => {
  if (e.button !== 0) return;
  if (explore) engage();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
};
canvas.onpointermove = (e) => {
  const old = pointers.get(e.pointerId);
  if (!old) return;
  if (pointers.size === 2) {
    const other = [...pointers.values()].find((t) => t !== old);
    const distance = (t) => Math.hypot(t.clientX - other.clientX, t.clientY - other.clientY);
    magnify(distance(e) / Math.max(1, distance(old)));
  } else rotate(e.clientX - old.clientX, e.clientY - old.clientY);
  pointers.set(e.pointerId, e);
};
canvas.onpointercancel =
  canvas.onpointerup =
  canvas.onlostpointercapture =
    (e) => pointers.delete(e.pointerId);
canvas.onkeydown = (e) => {
  const dx = Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft"),
    dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
  if (dx || dy) rotate(dx * 25, dy * 20);
  else if (e.key === "+" || e.key === "=") magnify(1.08);
  else if (e.key === "-") magnify(0.91);
  else if (e.key === " " && !explore) $("play").click();
  else if (e.key === "Home") $("reset").click();
  else return;
  e.preventDefault();
};
let pending = false;
function schedule() {
  if (!pending && !captureMode && !document.hidden && loading.hidden) {
    pending = true;
    requestAnimationFrame(frame);
  }
}
function invalidate() {
  dirty = true;
  schedule();
}
function frame(now) {
  pending = false;
  // The film uses elapsed foreground time, not a fixed budget per frame.
  // Capping a delayed frame accumulates drift against the uninterrupted score.
  // Keep vsync timestamps for regular frames and discard stale callback times
  // after a long main-thread stall. Visibility changes rebase last below.
  const clock = performance.now();
  const tick = Math.max(last, clock - now > 50 ? clock : now);
  const elapsed = (tick - last) / 1000;
  last = tick;
  const dt = Math.min(1 / 24, elapsed);
  if (document.hidden) return;
  if (hold != null && (hold += dt) >= 0.8) take(true);
  if (handoff) advanceHandoff(dt);
  if (demo) {
    const t = (demo.elapsed += dt);
    az = demo.start - T.MathUtils.degToRad(7) * cinematicEase(t / 1.55);
    if (t > 1.95) {
      const cycle = Math.min(1, (t - 1.95) / 2.9);
      seek(cycle === 1 ? 0 : 0.12 * Math.sin(Math.PI * cycle) ** 2);
      if (cycle === 1) demo = null;
    }
    dirty = true;
  }
  if (playing) {
    time = sceneAt(secondsAt(time) + elapsed);
    p = cinematic(time);
    if (scrubbed && Math.round(p * 5) !== stage) scrubbed = false;
    dirty = true;
    if (time >= ending.end) {
      playing = false;
      hold = 0;
    }
  }
  if (zoom !== zoomGoal) {
    zoom = T.MathUtils.lerp(zoom, zoomGoal, 1 - Math.exp(-16 * dt));
    if (motion.matches || Math.abs(zoomGoal - zoom) < 0.001) zoom = zoomGoal;
    dirty = true;
  }
  if (loading.hidden) score.sync(secondsAt(time), playing);
  if (dirty && loading.hidden) {
    draw();
  }
  if (playing || hold != null || handoff || demo || zoom !== zoomGoal) schedule();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) score.sync(secondsAt(time), false);
  else invalidate();
  last = performance.now();
});
addEventListener("resize", resize);
addEventListener("pagehide", (e) => {
  if (!e.persisted) {
    score.dispose();
    boundsObserver.disconnect();
    story.dispose();
    model.dispose();
    light.dispose();
    ao.dispose();
    renderer.dispose();
  }
});
motion.addEventListener("change", () => {
  if (motion.matches) demo = null;
  invalidate();
});
const boundsObserver = new ResizeObserver(() => {
  measure = true;
  invalidate();
});
for (const element of [$("mark"), document.querySelector("footer")]) {
  if (element) boundsObserver.observe(element);
}
document.body.classList.toggle("capture", captureMode);
resize();
Promise.all([document.fonts.ready, photo.decode(), $("mark").decode()])
  .then(async () => {
    // Warm both shader paths, the instanced house and the delivery scene
    // behind the loading surface before enabling the transport.
    measure = true;
    const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    for (const at of [9.4, 14, 18, 21.5, 25.5, 26.35, 32, 34.5, 36, opening.wide, opening.start, 0]) {
      time = at;
      p = cinematic(time);
      draw();
      if (!captureMode && [18, 26.35, 36].includes(at)) await nextFrame();
    }
    if (!captureMode) {
      score.prepare();
      // Let the GPU finish compiling and drain pending uploads before starting
      // the film clock. Poll without blocking the main thread or forcing gl.finish().
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      if (fence) {
        while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await nextFrame();
        gl.deleteSync(fence);
      }
      await nextFrame();
      controls.button.disabled = false;
    }
    playing = !captureMode && !motion.matches;
    awakeUntil = 0;
    draw();
    last = performance.now();
    loading.hidden = true;
    $("play").disabled = $("advantage").disabled = $("sound").disabled = false;
    invalidate();
  })
  .catch((error) => {
    console.error(error);
    loading.textContent =
      "The Solace exterior could not be decoded. Please open this file in a browser with WebP support.";
  });
if (captureMode) {
  window.capture = {
    pose(n, a, b, z = 1) {
      reset();
      seek(n);
      if (a != null) {
        manual = true;
        az = a;
        tilt = b;
        zoom = z;
      }
      draw();
    },
    film(t) {
      showOpening = true;
      manual = false;
      zoom = zoomGoal = 1;
      scrubbed = false;
      time = sceneAt(t);
      playing = t < duration;
      p = cinematic(time);
      draw();
    },
    probe(t) {
      time = sceneAt(t);
      p = cinematic(time);
      framing();
      previous = -1;
      return p;
    },
    story,
    storyTime: (seconds) => storyTime(sceneAt(seconds)),
    cues: cues.map(secondsAt),
    secondsAt,
    sceneAt,
    duration,
    model,
    camera,
    renderer,
    get visible() {
      return visible;
    },
  };
}
