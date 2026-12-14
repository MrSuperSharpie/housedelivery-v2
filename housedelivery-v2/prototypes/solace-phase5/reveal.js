import * as T from "three";
import { ease } from "./kit.js";

import { opening, ending, introduction, secondsAt, cinematicEase, titleOpacity } from "./timing.js";

// Keep the original aspect ratio. Allow a little sky and garden to fall
// outside the frame, but preserve the complete facade even on tall displays.
function composition(photo) {
  const w = innerWidth,
    h = innerHeight,
    aspect = photo.naturalWidth / photo.naturalHeight;
  const matte = w / h < 1.56;
  const width = matte
    ? Math.min(w * 1.055, h * aspect * 0.765)
    : Math.min(Math.max(w, h * aspect), h * aspect * 1.05);
  const height = width / aspect;
  const cy = matte ? h * (w / h < 0.84 ? 0.51 : 0.486) : h / 2;
  return { w, h, width, height, cy, matte };
}

// Move a perspective camera around the entrance plane. Interpolating the
// projected pivot and focal length separately avoids a lurch as the view levels.
export function align(camera, photo, t, reduced) {
  const entering = t < opening.wide;
  if (!entering && t <= ending.move) return;
  const { w, h, width, cy } = composition(photo);
  const k = entering ? 1 - ease(t, opening.model, opening.wide) : ease(t, ending.move, ending.align);
  const mix = (a, b) => T.MathUtils.lerp(a, b, k);
  const pivot = new T.Vector3(0, 1.6, 10.72);
  const start = pivot.clone().project(camera);
  const depth = -pivot.clone().applyMatrix4(camera.matrixWorldInverse).z;
  const unit = h / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)));
  // Calibration in a 1390-wide reference view. A level lens with vertical
  // shift keeps the mullions vertical without scaling any model geometry.
  const scale = (width / 1390) * (entering && !reduced ? 1.015 : 1);
  const z = mix(depth, 35);
  const focal = z * mix(unit / depth, 86.1 * scale);
  const x = mix((start.x * w) / 2, 20 * scale);
  const y = mix((-start.y * h) / 2, cy - h / 2 + 141 * scale);
  const ox = mix(-camera.view.offsetX, 0);
  const oy = mix(-camera.view.offsetY, cy - h / 2 + 141 * scale);
  camera.quaternion.slerp(new T.Quaternion(), k);
  camera.position
    .copy(pivot)
    .sub(
      new T.Vector3(((x - ox) * z) / focal, ((oy - y) * z) / focal, -z).applyQuaternion(camera.quaternion),
    );
  camera.fov = T.MathUtils.radToDeg(2 * Math.atan(h / (2 * focal)));
  camera.setViewOffset(w, h, -ox, -oy, w, h);
  camera.updateMatrixWorld();
}

// Keep the full artwork intact. The light pool sits behind its transparent pixels.
function signature(ctx, logo, clock, w, h, reduced) {
  const fade = 1 - ease(clock, 1.8, 2.5);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = "#090b0c";
  ctx.fillRect(0, 0, w, h);
  const width = Math.min(0.69 * w, 0.79 * h) * (reduced ? 1 : 0.986 + 0.014 * ease(clock, 0, 2.22));
  const height = (width * logo.naturalHeight) / logo.naturalWidth;
  const glow = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, width * 0.85);
  glow.addColorStop(0, "rgba(196,164,118,.107)");
  glow.addColorStop(1, "rgba(196,164,118,0)");
  ctx.globalAlpha = fade * ease(clock, 0, 1.2);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = ease(clock, 0, 0.82) * (1 - ease(clock, 1.58, 2.22));
  ctx.drawImage(logo, (w - width) / 2, (h - height) / 2, width, height);
  ctx.restore();
}

// Pre-layout every line at zero opacity before playback. The invisible
// ruler keeps the approved pixel sizes even when the native face differs.
function titles(closingText) {
  const intro = document.getElementById("intro");
  const tone = document.getElementById("intro-tone");
  const ruler = document.createElement("div");
  ruler.id = "intro-measure";
  intro.append(ruler);
  const titles = introduction.slice(1).map((cue) => {
    const node = document.createElement("p");
    intro.append(node);
    return { cue, node };
  });
  const layer = document.getElementById("launch");
  const copy = layer.firstElementChild;
  copy.textContent = closingText;
  copy.style.fontWeight = "620";
  let width, height;
  function layout() {
    width = innerWidth;
    height = innerHeight;
    const portrait = width / height < 1.1;
    for (const { node, cue } of titles) {
      const key = cue === introduction[2];
      const two = key || cue === introduction[1] || portrait;
      const text = two ? cue.lines.replace("/", "\n") : cue.text;
      ruler.style.fontWeight = cue.referenceWeight;
      ruler.textContent = text;
      const fill = portrait ? (key ? 0.92 : cue === introduction[1] ? 0.79 : 0.86) : cue.width;
      const size = Math.min((width * fill * 100) / ruler.offsetWidth, height * (two ? 0.205 : 0.225));
      node.style.fontSize = size * 0.8 + "px";
      if (key) {
        const accent = document.createElement("em");
        accent.textContent = "the future";
        const [before, after] = text.split(accent.textContent);
        node.replaceChildren(before, accent, after);
      } else node.textContent = text;
    }
    ruler.style.fontWeight = "620";
    ruler.textContent = closingText;
    copy.style.fontSize =
      Math.min((width * (portrait ? 0.86 : 0.74) * 100) / ruler.offsetWidth, height * 0.225) + "px";
  }
  return (t, clock, reduced, showOpening) => {
    if (width !== innerWidth || height !== innerHeight) layout();
    // Settle the tone with the logo dissolve, release it once with the roof.
    const entering = showOpening && clock < opening.end;
    tone.style.opacity = entering
      ? cinematicEase((clock - 1.8) / 1.2) * (1 - cinematicEase((clock - (opening.end - 1.15)) / 1.15))
      : 0;
    for (const { node, cue } of titles) {
      node.style.opacity = entering ? titleOpacity(clock, cue) : 0;
    }

    // The closing signature retains its own approved treatment and timing.
    layer.hidden = t < ending.message || t >= ending.fade + ending.fadeOut;
    if (layer.hidden) return;
    const resolve = ease(t, ending.message, ending.message + 0.85);
    layer.style.opacity = resolve * (1 - ease(t, ending.fade, ending.fade + ending.fadeOut));
    copy.style.transform = reduced ? "none" : "scale(" + (0.972 + 0.028 * resolve) + ")";
    copy.style.filter = reduced || resolve === 1 ? "none" : "blur(" + (1 - resolve) * 0.035 + "em)";
  };
}

export function finish(layer, photo, logo, phases) {
  const ctx = layer.getContext("2d");
  const title = titles(phases[11]);
  const shades = new Map();
  let settled = "",
    still = "";
  const gradient = (y, span, color) => {
    const old = shades.get(y === 0);
    if (old && old.span === span && old.color === color) {
      ctx.fillStyle = old.shade;
      ctx.fillRect(0, y, innerWidth, span);
      return;
    }
    const shade = ctx.createLinearGradient(0, y, 0, y + span);
    shade.addColorStop(0, color);
    if (y === 0) shade.addColorStop(0.42, color);
    shade.addColorStop(1, "rgba(17,25,30,0)");
    shades.set(y === 0, { span, color, shade });
    ctx.fillStyle = shade;
    ctx.fillRect(0, y, innerWidth, span);
  };
  function render(t, reduced, paused, showOpening) {
    const layout = composition(photo);
    const { w, h, width, height, cy, matte } = layout;
    const clock = secondsAt(t);
    // The photograph and launch layers cannot change during the 3D section
    // or once the final signature and push have settled.
    // Wake the dormant photo canvas during the stationary assembled hold.
    // The first visible feathered frame otherwise also pays the cost of
    // restoring its backing store after almost a minute at zero opacity.
    const prime = t >= 46.35 && t < ending.align;
    const key =
      t >= opening.model && t < ending.align && clock >= opening.end && t < ending.message
        ? prime
          ? "prepared"
          : "model"
        : t >= ending.brand + 1.65
          ? "end"
          : "";
    const state = key && [key, w, h, reduced, devicePixelRatio].join("/");
    if (state && state === settled) return;
    settled = state;
    title(t, clock, reduced, showOpening);
    const entering = t < opening.model;
    const opacity = entering
      ? 1 - ease(t, opening.start, opening.model)
      : ease(t, ending.align, ending.photo);
    // Pull focus off the outgoing model as the photographic details resolve.
    // This leaves the original photograph untouched and prevents competing fine edges.
    const softness = width * 0.008 * ease(opacity, 0, entering ? 0.5 : 0.74);
    const model = document.getElementById("scene");
    model.style.filter = opacity > 0 && opacity < 1 ? "blur(" + softness + "px)" : "none";
    // Let the sky and foreground resolve slightly ahead of the centre.
    // The broad feather suppresses ghost outlines along the parapet and steps.
    const edge = 1 - (1 - opacity) ** 3;
    layer.style.opacity = edge;
    document.body.classList.toggle("photograph", edge > 0.18 && !matte);
    // The launch text still animates over the stationary photograph.
    // Keep the decoded image and both gradients on the canvas until branding starts.
    const frozen =
      t >= ending.photo + 4 && t < ending.brand ? [w, h, reduced, devicePixelRatio].join("/") : "";
    if (frozen && frozen === still) return;
    still = frozen;
    if (!opacity && !prime) return;
    const ratio = Math.min(devicePixelRatio, 2);
    if (layer.width !== Math.round(w * ratio) || layer.height !== Math.round(h * ratio)) {
      shades.clear();
      layer.width = Math.round(w * ratio);
      layer.height = Math.round(h * ratio);
    }
    ctx.setTransform(layer.width / w, 0, 0, layer.height / h, 0, 0);
    ctx.fillStyle = matte ? "#f3f1ec" : "#15191a";
    ctx.fillRect(0, 0, w, h);
    const push = reduced
      ? 1
      : entering
        ? 1 + 0.015 * ease(t, (2 * opening.start) / (opening.seconds - 2), opening.start)
        : 1 + 0.025 * ease(t, ending.photo, ending.photo + 4);
    ctx.drawImage(photo, (w - width * push) / 2, cy - (height * push) / 2, width * push, height * push);
    const arrival = ease(t, ending.brand, ending.brand + 1.1);
    if (!matte) {
      gradient(h, -h * 0.19, "rgba(12,18,16,.84)");
      gradient(0, h * 0.205, `rgba(16,26,36,${entering ? 0.16 : 0.73 * arrival})`);
    }
    if (prime) return;
    if (edge < 1) {
      const mask = ctx.createLinearGradient(0, cy - height / 2, 0, cy + height / 2);
      for (const offset of [0, 0.17, 0.42, 0.65, 0.86, 1]) {
        // On entry, release the edges before fine details of the 3D
        // roof and planters sharpen. The closing mask remains unchanged.
        const rim = entering ? 1 - (1 - opacity) ** 1.65 : edge;
        const alpha = (offset <= 0.17 || offset >= 0.86 ? rim : opacity) / edge;
        mask.addColorStop(offset, "rgba(0,0,0," + alpha + ")");
      }
      ctx.save();
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = mask;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
    if (entering) {
      if (clock < 2.5) signature(ctx, logo, paused && clock === 0 ? 1 : clock, w, h, reduced);
      return;
    }
    if (!arrival) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = matte ? "#262622" : "#fffdf8";
    const room = cy - (height * 1.025) / 2;
    const stacked = matte && room > 155;
    const mid = matte ? room * (stacked ? 0.6 : 0.5) : h * 0.077;
    ctx.globalAlpha = arrival;
    const logoWidth = stacked
      ? Math.min(w * 0.52, room * 1.05, 300)
      : Math.min(w * 0.25, matte ? room * 1.72 : h * 0.235);
    const logoHeight = (logoWidth * logo.naturalHeight) / logo.naturalWidth;
    const font = stacked
      ? Math.min(w * 0.06, room * 0.15, 35)
      : Math.min(w * 0.048, matte ? room * 0.265 : h * 0.035);
    ctx.font = "425 " + font + "px Geist";
    ctx.letterSpacing = -0.035 * font + "px";
    const text = ctx.measureText(phases[12]).width;
    const gap = font * 0.92;
    const left = stacked ? (w - logoWidth) / 2 : (w - logoWidth - text) / 2 - gap;
    const y = mid + (reduced ? 0 : (1 - arrival) * font * 0.15);
    ctx.drawImage(logo, left, y - logoHeight / 2 - (stacked ? font * 0.84 : 0), logoWidth, logoHeight);
    if (!stacked) {
      ctx.fillStyle = "#cbb490";
      ctx.fillRect(left + logoWidth + gap, y - font * 0.8, Math.max(1, font * 0.03), font * 1.6);
    }
    ctx.fillStyle = matte ? "#262622" : "#fffdf8";
    ctx.globalAlpha = ease(t, ending.brand + 0.52, ending.brand + 1.65);
    ctx.fillText(
      phases[12],
      stacked ? w / 2 : w - left - text / 2,
      y + (stacked ? logoHeight / 2 + font * 0.39 : font * 0.08),
    );
    ctx.restore();
  }
  render.invalidate = () => {
    settled = still = "";
  };
  return render;
}
