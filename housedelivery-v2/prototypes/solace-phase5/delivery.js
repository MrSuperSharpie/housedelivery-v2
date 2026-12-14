import { phases } from "./timing.js";
import { ease } from "./kit.js";
import { logistics, sequence } from "./logistics.js";

const ink = "#272722",
  gold = "#96703f",
  muted = "#595851";
const mix = (a, b, t) => a + (b - a) * t;
const notes = [
  ["Site Preparation\n& Foundations", "Local construction teams prepare your site and foundations."],
  [
    "Structural Manufacturing\n& Assembly",
    "Your steel or timber structure is manufactured and coordinated for delivery and assembly.",
  ],
  [
    "Interior Finishes\n& Inclusions",
    "Your selected materials, fixtures and finishes are manufactured, checked, labelled and coordinated for delivery.",
  ],
];
// Project the model's south-facing elements onto a common drawing plane.
function elevation(model) {
  const pieces = [];
  for (const g of model.groups) {
    if (!g.front || !["cladding", "glazing"].includes(g.lane)) continue;
    for (const { matrix, mat } of g.items) {
      const e = matrix.elements;
      pieces.push({ x: e[12] - e[0] / 2, y: -e[13] - e[5] / 2, z: e[14] + e[10] / 2, w: e[0], h: e[5], mat });
    }
  }
  return pieces.sort((a, b) => a.z - b.z);
}
function plan(c, parts, x, y, unit, t) {
  c.save();
  c.translate(x, y);
  c.scale(unit, unit);
  const rule = (x, y, u, v, color, width = 0.85) => {
    c.strokeStyle = color;
    c.lineWidth = width / unit;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  };
  for (const v of [-6.52, -5.95, -2.97, 0]) rule(-7.72, v, 7.72, v, "#b6a37c77");
  for (const u of [-6.49, -3.75, -2.09, 2.64, 4.56, 6.49]) rule(u, -7.26, u, 0.92, "#b6a37c77");
  rule(-6.49, 0.54, 6.49, 0.54, gold);
  for (const u of [-6.49, -3.75, -2.09, 2.64, 4.56, 6.49]) rule(u - 0.09, 0.63, u + 0.09, 0.45, gold, 1.5);
  const palette = {
    ash: "#e5e1d9",
    limestone: "#e3d2b8",
    carbon: "#5c5b55",
    glass: "#edf0ed",
    black: "#383a38",
    veneer: "#c5a677",
    walnut: "#d9c4a3",
    basalt: "#8e8576",
    brass: gold,
  };
  for (const { x, y, w, h, mat } of parts) {
    c.fillStyle = palette[mat] || "#fcfbf7";
    c.fillRect(x, y, w, h);
    c.strokeStyle = ink;
    c.lineWidth = 0.84 / unit;
    if (w > 0.15 && h > 0.15) c.strokeRect(x, y, w, h);
    if (mat === "limestone" && w > 0.5)
      for (let i = 0.18; i < h; i += 0.19) rule(x, y + i, x + w, y + i, "#ae916c88", 0.55);
    if (mat === "glass") {
      rule(x + 0.1 * w, y + 0.72 * h, x + 0.48 * w, y + 0.3 * h, "#b4bfbccc", 1);
      rule(x + 0.16 * w, y + 0.77 * h, x + 0.54 * w, y + 0.35 * h, "#b4bfbccc", 1);
    }
  }
  rule(-7.25, 0, 7.25, 0, ink, 1.45);
  const u = mix(-6.7, 6.7, ease(t, 22.37, 24.47));
  if (t < 24.47) rule(u, -6.75, u, 0.14, "#b5905d", 1.65);
  c.restore();
}
export function delivery(layer, renderer, scene, model) {
  let stage;
  const c = layer.getContext("2d");
  const parts = elevation(model);
  const element = (id) => document.getElementById(id);
  function words(text, x, y, size, weight = 450, color = ink, width = Infinity, align = "center") {
    c.fillStyle = color;
    c.font = weight + " " + size + "px Geist, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.letterSpacing = (size > 20 ? -0.033 * size : -0.012 * size) + "px";
    const lines = [];
    for (const chunk of text.split("\n")) {
      let line = "";
      for (const word of chunk.split(" ")) {
        const next = line ? line + " " + word : word;
        if (line && c.measureText(next).width > width) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
    }
    const dy = size * 1.21;
    lines.forEach((line, i) => c.fillText(line, x, y + dy * (i + 0.5)));
    return y + lines.length * dy;
  }
  function alpha(value, paint) {
    if (value <= 0) return;
    c.save();
    c.globalAlpha *= value;
    paint();
    c.restore();
  }
  function trace(points, amount) {
    c.lineWidth = 1.1;
    c.strokeStyle = "#bc9d6e";
    c.fillStyle = gold;
    c.beginPath();
    c.moveTo(...points[0]);
    let last = points[0];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1],
        b = points[i],
        step = Math.max(0, Math.min(1, amount * (points.length - 1) - i + 1));
      last = [mix(a[0], b[0], step), mix(a[1], b[1], step)];
      c.lineTo(...last);
    }
    c.stroke();
    c.beginPath();
    c.arc(...last, 2.45, 0, 2 * Math.PI);
    c.fill();
  }
  function prepare() {
    const width = innerWidth,
      height = innerHeight;
    const dpr = Math.min(2, devicePixelRatio);
    if (layer.width !== Math.round(width * dpr) || layer.height !== Math.round(height * dpr)) {
      layer.width = Math.round(width * dpr);
      layer.height = Math.round(height * dpr);
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, width, height);
    return { width, height };
  }
  // Geometry is stable until the viewport, type or footer changes. Reading
  // these after writing caption opacity every frame forces synchronous layout.
  let bounds;
  function measure() {
    if (!bounds) {
      const controls = document.querySelector(".controls");
      bounds = {
        logo: element("mark").getBoundingClientRect().bottom,
        end: (controls.offsetHeight ? controls : document.querySelector("small")).getBoundingClientRect().top,
        footer: document.querySelector("footer").getBoundingClientRect().top,
      };
    }
    return bounds;
  }
  function detail(seconds, viewport = prepare(), fade = 1) {
    const { width, height } = viewport;
    const box = measure();
    if (width <= height && box.study == null) box.study = element("study").getBoundingClientRect().bottom + 6;
    const top = width <= height ? box.study : box.logo;
    const bottom = box.end - 12;
    stage ??= logistics(model, scene.environment);
    stage.study(seconds, renderer, width, height, top, bottom);
    alpha(fade * ease(seconds, 0, 0.75) * (1 - ease(seconds, 3.62, 4.38)), () =>
      c.drawImage(renderer.domElement, 0, 0, width, height),
    );
  }
  function render(t, houseCamera) {
    const { width, height } = prepare();
    const portrait = width / height < 0.99,
      small = height < 570 && !portrait;
    const box = measure();
    const top = box.logo + Math.min(20, height * 0.021);
    const end = box.end - 10;
    const h = end - top;
    const finalEnd = box.footer;
    const final = [width / 2, (top + finalEnd) / 2, Math.min(width * 0.028, (finalEnd - top) * 0.051)];
    const font = Math.min(width * (portrait ? 0.048 : 0.03), h * (portrait ? 0.05 : 0.065), 55);
    const titleY = top + h * 0.006;
    const split = ease(t, 24.95, 25.53),
      out = ease(t, 32.52, 33.03);
    const { join } = sequence(t);
    const under = titleY + 2 * font * 1.21;
    const head = (i, opacity) =>
      alpha(opacity, () => words(phases[i], width / 2, titleY, font, 485, ink, width * 0.96));
    head(6, ease(t, 22.08, 22.52) * (1 - ease(t, 24.86, 25.23)));
    head(7, ease(t, 25.23, 25.65) * (1 - ease(t, 30.08, 30.5)));
    // Reserve both lines from the start so the second beat does not move the first.
    const [three, destination] = phases[8].split("\n");
    alpha(ease(t, 30.5, 30.81) * (1 - out), () => words(three, width / 2, titleY, font, 485));
    alpha(ease(t, 31.35, 31.69) * (1 - out), () =>
      words(destination, width / 2, titleY + font * 1.21, font, 485),
    );
    const space = end - under;
    alpha(ease(t, 22.34, 22.83) * (1 - ease(t, 24.38, 24.86)), () => {
      const u = Math.min(width * 0.059, space * 0.083) * (1 - 0.12 * ease(t, 24.21, 25.05));
      const baseline = under + space * 0.5 + u * 3.25;
      plan(c, parts, width / 2, baseline, u, t);
    });
    if (t < 22.38) {
      // Let the final cutaway dissolve into the drawing rather than blank paper.
      detail(4, { width, height }, 1 - ease(t, 22, 22.38));
    }
    if (t < 24.38) return;
    const row = space / 3;
    const span = portrait ? Math.min(width * 0.389, row * 1.17) : Math.min(width * 0.29, space * 0.695);
    const points = [0, 1, 2].map((i) =>
      portrait
        ? [width * 0.254, under + (i + 0.5) * row]
        : [width * (0.18 + i * 0.32), under + 0.395 * space],
    );
    const layout = { width, height, points, span, final, portrait };
    stage ??= logistics(model, scene.environment);
    stage.render(t, layout, renderer, houseCamera);
    alpha(split * (1 - ease(t, 35.28, 35.94)), () => c.drawImage(renderer.domElement, 0, 0, width, height));
    const headingSize = portrait
      ? Math.min(width * 0.039, row * 0.116, 23)
      : Math.min(width * 0.0185, space * 0.059, 36);
    const copySize = portrait
      ? Math.min(width * 0.033, row * 0.099, 18)
      : Math.min(width * 0.013, space * 0.042, 23);
    const caption = (i, title, body, joined = false) => {
      const [x, y] = points[i];
      const centreX = portrait ? width * 0.49 : joined ? width * 0.34 : x;
      const start = portrait ? (joined ? under + row : y) - row * 0.425 : under + space * 0.655;
      const limit = portrait ? width * 0.485 : width * (joined ? 0.49 : 0.292);
      const align = portrait ? "left" : "center";
      const bottom = words(title, centreX, start, headingSize, 560, ink, limit, align);
      if (!small) words(body, centreX, bottom + copySize * 0.38, copySize, 410, muted, limit, align);
    };
    alpha(split * (1 - out), () => {
      const amount = ease(t, 24.4, 25.84);
      const x = width / 2;
      const start = under + space * 0.025,
        spine = under + space * 0.083;
      for (const [i, [cx, cy]] of points.entries()) {
        alpha(i < 2 || portrait ? 1 - join : 1, () => {
          if (portrait)
            trace(
              [
                [width * 0.032, under + row * 0.085],
                [width * 0.032, cy],
              ],
              amount,
            );
          else
            trace(
              [
                [x, start],
                [x, spine],
                [cx, spine],
                [cx, under + space * 0.152],
              ],
              amount,
            );
        });
      }
      alpha(1 - ease(t, 29.78, 30.46), () => {
        caption(0, ...notes[0]);
        caption(1, ...notes[1]);
      });
      alpha(ease(t, 30.36, 30.95), () =>
        caption(
          0,
          small ? "Local crews erect the frame\non the prepared foundation" : "On the prepared foundation",
          "Local crews erect the delivered frame.",
          true,
        ),
      );
      alpha(1 - ease(t, 30.04, 30.44), () => caption(2, ...notes[2]));
      alpha(ease(t, 30.44, 30.84), () =>
        caption(
          2,
          small ? "Deliveries follow the\nconstruction sequence" : notes[2][0],
          "Deliveries follow the construction sequence.",
        ),
      );
    });
  }
  return {
    render,
    detail,
    resize() {
      bounds = null;
    },
    dispose() {
      stage?.dispose();
    },
  };
}
