import { exploration } from "./explore.js";
import {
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
const explore = !captureMode && new URLSearchParams(location.search).get("mode") === "explore";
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
  resume = null;
  if (!explore && (time > ending.align || time < opening.model) && !captureMode && !motion.matches) {
    const layer = $("reveal");
    layer.animate([{ opacity: layer.style.opacity }, { opacity: 0 }], {
      duration: 520,
      easing: "ease-in-out",
    });
  }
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
let paths, layoutKey, resume;
let measure = true;
function prepare() {
  if (!measure && !captureMode) return;
  measure = false;
  logoBottom = explore ? $("hints").getBoundingClientRect().bottom : $("mark").getBoundingClientRect().bottom;
  footerTop = document.querySelector("footer").getBoundingClientRect().top;
  const key = [innerWidth, innerHeight, logoBottom, footerTop].join("/");
  if (key === layoutKey) return;
  layoutKey = key;
  if (explore) return;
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
    return;
  }
  let pose = sample(paths[Number(time >= 42)], p);
  if (resume) {
    const k = ease(resume.elapsed, 0, resume.duration);
    pose = pose.map((value, i) => T.MathUtils.lerp(resume.from[i], value, k));
  }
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
  $("study").style.opacity = studyOpacity;
  $("study").hidden = !detail && !(plan && storyTime(time) < 22.38);
  // Trade messages within the existing disclosure line so no controls move.
  const notice = plan ? 1 : ease(exposure(p, time >= 42), 0, 0.34);
  $("optional").hidden = notice === 0;
  $("optional").style.opacity = ease(notice, 0.4, 1);
  $("standard").style.opacity = 1 - ease(notice, 0, 0.4);
  $("standard").setAttribute("aria-hidden", String(notice >= 0.4));
  body.classList.toggle(
    "quiet",
    playing && ((showOpening && time < cues[1]) || time >= 47.65) && performance.now() >= awakeUntil,
  );
  body.classList.toggle("advancing", time >= study.start && time < 42);
  body.classList.toggle("signature", index === 11);
  body.classList.toggle("ended", index === 12);
  body.classList.toggle("home", index === 9);
  $("description").hidden = !plan;
  $("delivery").hidden = !plan && !detail;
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
  const label = playing ? "Pause" : time >= ending.end ? "Replay" : time > 0 ? "Play" : "Explore the Home";
  if ($("play").title !== label) {
    $("play").title = label;
    $("play").setAttribute("aria-label", label);
    $("play").querySelector("span").textContent = label;
    $("symbol").setAttribute("d", playing ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M7 4l13 8-13 8z");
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
  if (previous !== p || wasReturning !== time >= 42) {
    wasReturning = time >= 42;
    visible = model.pose(p, innerWidth / innerHeight < 0.86, time >= 42);
    previous = p;
    light.update(p, true, exposure(p, time >= 42));
    frameValid = false;
    renderer.shadowMap.needsUpdate = true;
  }
  const plan = !$("delivery").hidden;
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
let demoStart;
function stopDemo() {
  demoStart = undefined;
}
function assembled() {
  stopDemo();
  seek(0);
  manual = true;
  az = -0.48;
  tilt = 0.18;
  zoom = zoomGoal = 1;
}
function reset() {
  if (explore) return assembled();
  showOpening = true;
  resume = null;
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
$("reset").onclick = reset;
$("advantage").onclick = () => {
  reset();
  time = study.end;
  invalidate();
  p = 1;
  scrubbed = false;
  playing = true;
  last = performance.now();
};
$("progress").oninput = (e) => seek(+e.target.value / 100);
$("play").onclick = () => {
  if (explore) return;
  if (time >= ending.end) reset();
  if (time === 0) awakeUntil = 0;
  if (!playing && (manual || zoomGoal !== 1 || zoom !== 1)) {
    // Rejoin the rail from the visitor's orbit using the shortest turn.
    const target = sample(paths[Number(time >= 42)], p);
    const from = [p, ...fit(visible, manual ? [az, tilt] : defaultAngle(), zoom)];
    const delta = from[1] - target[1];
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    from[1] = target[1] + turn;
    if (!motion.matches) resume = { from, elapsed: 0, duration: 0.65 + Math.abs(turn) * 0.53 };
    manual = false;
    zoom = zoomGoal = 1;
  }
  // Continue the current caption through its hold after scrubbing.
  if (scrubbed && p > 0) {
    const stop = Math.round(p * 5);
    scrubbed = time >= cues[stop + 1];
  } else scrubbed = false;
  playing = !playing;
  invalidate();
  last = performance.now();
};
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
  resume = null;
  if (time < opening.wide || time >= ending.move) seek(0);
  else if (time >= study.start && time < 42) seek(1);
  else {
    showOpening = false;
    playing = false;
  }
  if (!manual) {
    [az, tilt] = defaultAngle();
    manual = true;
  }
  az -= dx * 0.005;
  tilt = T.MathUtils.clamp(tilt + dy * 0.005, 0.05, 0.69);
  invalidate();
}
function magnify(f) {
  resume = null;
  if (time < opening.wide || time >= ending.move) seek(0);
  else if (time >= study.start && time < 42) seek(1);
  else {
    showOpening = false;
    playing = false;
  }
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
  else if (e.key === "Home") reset();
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
  // A stalled tab must not skip multiple film frames in one step.
  const dt = Math.max(0, Math.min(1 / 24, (now - last) / 1000));
  last = now;
  if (demoStart !== undefined) {
    const t = Math.min(1, Math.max(0, (now - demoStart) / 2650));
    az = -0.48 + 0.17 * Math.sin(Math.PI * t) ** 2;
    seek(0.085 * Math.sin(Math.PI * t) ** 4);
    if (t === 1) assembled();
  }
  if (playing && !document.hidden) {
    if (resume) {
      resume.elapsed += dt;
      if (resume.elapsed >= resume.duration) resume = null;
    } else time = sceneAt(secondsAt(time) + dt);
    p = cinematic(time);
    if (scrubbed && Math.round(p * 5) !== stage) scrubbed = false;
    dirty = true;
    if (time >= ending.end) playing = false;
  }
  if (zoom !== zoomGoal) {
    zoom = T.MathUtils.lerp(zoom, zoomGoal, 1 - Math.exp(-16 * dt));
    if (motion.matches || Math.abs(zoomGoal - zoom) < 0.001) zoom = zoomGoal;
    dirty = true;
  }
  if (loading.hidden) score.sync(secondsAt(time), playing && !resume && !document.hidden);
  if (dirty && loading.hidden) {
    draw();
  }
  if (playing || demoStart !== undefined || zoom !== zoomGoal) schedule();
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
if (explore) {
  exploration({ reset: assembled, cancel: stopDemo });
  motion.addEventListener("change", () => {
    if (demoStart !== undefined) assembled();
  });
}
const boundsObserver = new ResizeObserver(() => {
  measure = true;
  invalidate();
});
for (const element of [$("mark"), document.querySelector("footer"), $("hints")]) {
  if (element) boundsObserver.observe(element);
}
document.body.classList.toggle("capture", captureMode);
resize();
Promise.all([document.fonts.ready, photo.decode(), $("mark").decode()])
  .then(() => {
    // Warm both shader paths, the instanced house and the delivery scene
    // behind the loading surface before enabling the transport.
    measure = true;
    if (explore) {
      assembled();
      draw();
      if (!motion.matches) demoStart = performance.now();
    } else
      for (const at of [9.4, 14, 18, 21.5, 25.5, 26.35, 32, opening.wide, opening.start, 0]) {
        time = at;
        p = cinematic(time);
        draw();
      }
    playing = !explore && !captureMode && !motion.matches;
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
