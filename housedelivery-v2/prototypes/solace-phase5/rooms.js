import { climate } from "./climate.js";
import { H } from "./shell.js";

export function kitchen({ group }) {
  // East service wall. The island faces west into the dining space.
  const part = (name, detail, interval, app = false) =>
    group(app ? "appliances" : "kitchen", name, 0, {
      detail,
      interval,
      phase: [0.49, 0.63],
      move: app ? [-0.85, 0.48, 0] : [0, 0.34, 0],
    });
  const bed = part("Kitchen floor and return", [0, 0, 0], [0, 1]);
  bed.add("tile", [3.05, -0.025, -5.34], [4.025, 0.145, 5.84]);
  bed.add("chalk", [5.065, 1.338, -5.34], [0.046, 2.61, 5.74]);
  bed.add("veneer", [4.75, 2.631, -5.34], [0.634, 0.055, 5.72]);
  bed.add("black", [2.07, 2.629, -5.34], [0.128, 0.034, 2.25]);
  for (const z of [-6.43, -4.25]) bed.add("veneer", [3.4, 2.639, z], [2.8, 0.048, 0.078]);
  const cabinet = part("Charcoal cabinet carcasses", [0.5, 0, 0], [0.18, 0.91]);
  const fronts = part("Doors and drawer fronts", [-0.48, 0, 0], [0.12, 0.74]);
  const pulls = part("Recessed pulls and hinges", [-0.84, 0, 0], [0.05, 0.76]);
  const stone = part("Stone worktops", [-0.28, 0.73, 0], [0.26, 1]);
  const back = part("Veined stone backsplash", [1.08, 0.26, 0], [0.1, 0.85]);
  const drawers = part("Oak drawer boxes", [-0.16, 0, 0], [0.14, 0.87]);
  const tall = part("Integrated refrigerator", [-0.62, 0, 0.89], [0.22, 0.92], true);
  const ovens = part("Wall ovens", [-0.72, 0, 0.42], [0.22, 0.92], true);
  const hob = part("Induction cooktop", [0, 1.22, 0], [0.14, 0.94], true);
  const hood = part("Concealed range hood", [0, 0.48, 0], [0.12, 0.85], true);
  const sink = part("Island sink and mixer", [-0.5, 1.35, 0], [0.14, 0.92]);
  const island = part("Walnut island", [-0.57, 0, 0], [0.23, 0.96]);
  const dish = part("Dishwasher", [-0.65, 0, 1.02], [0.14, 0.96], true);
  const lights = part("Island pendants", [0, 1.15, 0], [0.09, 0.86]);
  const shelves = part("Open oak shelving", [0.38, 0.28, -0.57], [0.22, 0.96]);
  for (let i = 0; i < 8; i++) {
    const z = -7.79 + i * 0.7;
    cabinet.add("black", [4.73, 0.08, z], [0.49, 0.15, 0.692]);
    if (i < 6) {
      for (const dz of [-0.34, 0.34]) cabinet.add("carbon", [4.73, 0.51, z + dz], [0.6, 0.76, 0.018]);
      cabinet.add("carbon", [4.72, 0.15, z], [0.61, 0.036, 0.69]);
      cabinet.add("basalt", [5.014, 0.51, z], [0.026, 0.75, 0.69]);
      for (let j = 0; j < 3; j++) {
        const y = 0.275 + j * 0.245;
        fronts.add("basalt", [4.405, y, z], [0.045, 0.233, 0.69], "soft");
        drawers.add("oak", [4.73, y - 0.076, z], [0.55, 0.035, 0.645]);
        for (const dz of [-0.312, 0.312]) drawers.add("oak", [4.73, y, z + dz], [0.55, 0.155, 0.02]);
        pulls.add("black", [4.374, y + 0.096, z], [0.024, 0.016, 0.56]);
      }
      if (i > 1) {
        cabinet.add("basalt", [4.81, 2.13, z], [0.41, 0.98, 0.696]);
        fronts.add("carbon", [4.586, 2.13, z], [0.042, 0.975, 0.692], "soft");
        for (const y of [1.77, 2.46]) pulls.add("chrome", [4.62, y, z + 0.29], [0.056, 0.065, 0.038]);
      }
    } else {
      cabinet.add("carbon", [4.814, 1.39, z], [0.422, 2.48, 0.697]);
      if (i === 7) {
        // Refrigerator with a separate freezer drawer and a matching top cupboard.
        fronts.add("carbon", [4.45, 2.393, z], [0.188, 0.441, 0.692]);
        for (const [y, h] of [
          [0.46, 0.668],
          [1.484, 1.34],
        ]) {
          tall.add("brushed", [4.435, y, z], [0.18, h, 0.678], "soft");
          tall.add("steel", [4.343, y - h / 2 + 0.02, z], [0.009, 0.025, 0.647]);
        }
        tall.add("chrome", [4.284, 1.35, z - 0.266], [0.034, 0.87, 0.031], "soft");
        for (const y of [0.946, 1.75]) tall.add("black", [4.318, y, z - 0.266], [0.07, 0.032, 0.032]);
        tall.add("black", [4.334, 0.737, z], [0.031, 0.045, 0.55], "soft");
      } else {
        fronts.add("basalt", [4.44, 0.347, z], [0.17, 0.44, 0.686]);
        fronts.add("basalt", [4.44, 2.17, z], [0.17, 0.884, 0.686]);
        for (const [y, h, unit] of [
          [0.883, 0.598, ovens],
          [1.459, 0.51, part("Built-in microwave", [0, 0, 0], [0, 1], true)],
        ]) {
          unit.add("enamel", [4.442, y, z], [0.186, h, 0.681], "soft");
          unit.add("smoke", [4.339, y - 0.052, z], [0.024, h - 0.214, 0.565], "soft");
          unit.add("brushed", [4.339, y + h / 2 - 0.055, z], [0.022, 0.096, 0.662]);
          unit.add("black", [4.325, y + h / 2 - 0.055, z], [0.01, 0.064, 0.21]);
          unit.add("chrome", [4.291, y + h / 2 - 0.138, z], [0.04, 0.034, 0.567], "soft");
          for (const dz of [-0.23, 0.23]) {
            unit.add("chrome", [4.315, y + h / 2 - 0.138, z + dz], [0.081, 0.029, 0.025]);
            unit.add("black", [4.312, y + h / 2 - 0.055, z + dz], [0.062, 0.036, 0.062], "cylinder", [
              0,
              0,
              Math.PI / 2,
            ]);
          }
        }
      }
    }
  }
  back.add("marble", [5.038, 1.34, -6.04], [0.04, 0.84, 4.19]);
  stone.add("marble", [4.716, 0.924, -6.04], [0.682, 0.065, 4.21], "soft");
  for (const y of [1.49, 1.99]) {
    shelves.add("veneer", [4.822, y, -7.47], [0.41, 0.045, 1.32]);
    for (let i = 0; i < 4; i++)
      shelves.add("ceramic", [4.79, y + 0.11, -7.94 + i * 0.26], [0.15, 0.175, 0.15], "cylinder");
  }
  hob.add("enamel", [4.69, 0.968, -5.12], [0.5, 0.016, 0.88], "soft");
  for (const x of [4.58, 4.8])
    for (const z of [-5.34, -4.9]) hob.add("carbon", [x, 0.979, z], [0.18, 0.005, 0.18], "cylinder");
  hood.add("brushed", [4.758, 1.603, -5.12], [0.51, 0.064, 0.92], "soft");
  hood.add("black", [4.502, 1.604, -5.12], [0.014, 0.032, 0.86]);
  for (const z of [-4.78, -5.46]) hood.add("lamp", [4.62, 1.564, z], [0.066, 0.016, 0.066], "cylinder");
  for (const z of [-6.05, -4.36]) lights.add("lamp", [4.784, 1.628, z], [0.046, 0.013, 0.718]);
  island.add("basalt", [2.47, 0.49, -5.34], [0.82, 0.82, 2.69]);
  for (const z of [-6.75, -3.93]) island.add("veneer", [2.28, 0.46, z], [1.26, 0.88, 0.123], "soft");
  for (let i = 0; i < 3; i++) island.add("veneer", [2.89, 0.5, -6.345 + i * 0.67], [0.046, 0.8, 0.658]);
  dish.add("brushed", [2.918, 0.493, -4.345], [0.092, 0.8, 0.647], "soft");
  dish.add("black", [2.97, 0.8, -4.345], [0.018, 0.06, 0.62]);
  dish.add("chrome", [2.993, 0.716, -4.345], [0.052, 0.03, 0.543], "soft");
  for (const [x, z, w, d] of [
    [1.939, -5.34, 0.636, 3.03],
    [2.869, -5.34, 0.216, 3.03],
    [2.509, -6.28, 0.504, 1.15],
    [2.509, -4.4, 0.504, 1.15],
  ])
    stone.add("ceramic", [x, 0.936, z], [w, 0.078, d]);
  sink.add("steel", [2.51, 0.811, -5.34], [0.5, 0.038, 0.73]);
  for (const z of [-5.69, -4.99]) sink.add("steel", [2.51, 0.889, z], [0.51, 0.16, 0.028]);
  for (const x of [2.27, 2.75]) sink.add("steel", [x, 0.889, -5.34], [0.026, 0.16, 0.71]);
  for (const [x, y, u, v] of [
    [2.17, 0.977, 2.17, 1.36],
    [2.17, 1.36, 2.44, 1.36],
    [2.44, 1.36, 2.44, 1.27],
  ])
    sink.line("chrome", [x, y, -5.34], [u, v, -5.34], 0.034);
  for (const z of [-6.16, -5.34, -4.52]) {
    lights.line("black", [2.07, 2.63, z], [2.07, 1.98, z], 0.012);
    lights.add("clear", [2.07, 1.92, z], [0.315, 0.32, 0.315], "sphere");
    lights.add("lamp", [2.07, 1.94, z], [0.085, 0.125, 0.085], "sphere");
    const stool = group("kitchen", "Counter stools");
    stool.add("black", [1.51, 0.67, z], [0.43, 0.097, 0.45], "soft");
    stool.add("black", [1.33, 0.799, z], [0.067, 0.28, 0.45], "soft");
    for (const x of [1.38, 1.64])
      for (const dz of [-0.17, 0.17]) stool.line("black", [x, 0.65, z + dz], [x, 0.02, z + dz], 0.027);
  }
}

export function bath({ group }, f, x, z, primary = false) {
  const y = H * f;
  function part(name, detail) {
    const g = group("bath", name, f, { primary, detail, phase: [0.52, 0.65], move: [0, 0.36, 0] });
    return (m, a, b, c, w, h, d, shape) => g.add(m, [x + a, y + b, z + c], [w, h, d], shape);
  }
  const base = part("Tiled wet area", [0, -0.15, 0]),
    liner = part("Waterproofing", [0, -0.48, 0]);
  const vanity = part("Floating walnut vanity", [0.38, 0.15, 0]),
    top = part("Basin and mixer", [0.38, 0.55, 0]);
  const wc = part("Wall hung toilet", [-0.41, 0.18, 0]),
    glass = part("Glass shower screens", [0, 0.14, 0.47]);
  const taps = part("Rain shower and controls", [-0.25, 0.53, 0]);
  const wall = part("Marble wall panels", [0, 0, -0.55]);
  const mirror = part("Mirror and shelf light", [0.73, 0.42, 0]);
  const d = primary ? 4.42 : 1.93;
  base("tile", 0, 0.065, 0, 2.22, 0.05, d);
  liner("concrete", 0, 0.034, 0, 2.22, 0.012, d);
  wall("marble", 0, 1.32, -d / 2, 2.22, 2.48, 0.06);
  wall("marble", -1.08, 1.32, -d / 2 + 0.54, 0.063, 2.48, 1.09);
  const c = -d / 2 + 0.55;
  glass("clear", -0.067, 1.19, c, 0.019, 2.2, 1.01);
  glass("clear", -0.78, 1.19, c + 0.51, 0.59, 2.2, 0.019);
  taps("chrome", -0.59, 1.61, c - 0.425, 0.028, 1.15, 0.028, "cylinder");
  taps("chrome", -0.59, 2.18, c - 0.235, 0.028, 0.028, 0.41);
  taps("chrome", -0.59, 2.14, c - 0.04, 0.265, 0.05, 0.265, "cylinder");
  taps("chrome", -0.59, 1.06, c - 0.42, 0.15, 0.09, 0.102, "soft");
  vanity("veneer", 0.821, 0.526, 0, 0.54, 0.53, d * 0.79, "soft");
  top("ceramic", 0.806, 0.826, 0, 0.608, 0.106, d * 0.8, "soft");
  mirror("mirror", 1.07, 1.83, 0, 0.048, 1.3, d * 0.8);
  mirror("veneer", 0.98, 1.172, 0, 0.21, 0.055, d * 0.8);
  mirror("lamp", 0.944, 1.14, 0, 0.025, 0.02, d * 0.79);
  for (const u of primary ? [-0.89, 0.88] : [0]) {
    top("ceramic", 0.76, 0.924, u, 0.403, 0.119, 0.62, "tub");
    top("chrome", 0.76, 0.887, u, 0.048, 0.009, 0.048, "cylinder");
    top("chrome", 0.992, 1, u, 0.03, 0.24, 0.03, "cylinder");
    top("chrome", 0.905, 1.11, u, 0.19, 0.03, 0.03);
    vanity("brass", 0.53, 0.644, u, 0.03, 0.025, 0.26);
  }
  wc("ceramic", -0.749, 0.35, primary ? 0.07 : 0.56, 0.617, 0.364, 0.4, "sphere");
  wc("ceramic", -0.749, 0.5, primary ? 0.07 : 0.56, 0.604, 0.05, 0.398, "sphere");
  wc("ceramic", -1.05, 0.313, primary ? 0.07 : 0.56, 0.15, 0.35, 0.36, "soft");
  if (primary) {
    base("concrete", 0, -0.036, 0, 2.22, 0.12, d);
    wall("chalk", 1.128, 1.329, 0, 0.064, 2.59, d);
    const rail = part("Towel rail and linen", [-0.41, 0.26, 0.14]);
    rail("chrome", -0.972, 1.249, 0.51, 0.03, 0.03, 0.53);
    rail("linen", -0.967, 1.035, 0.51, 0.054, 0.435, 0.345, "soft");
    for (const a of [0.27, 0.75]) rail("chrome", -1.037, 1.249, a, 0.136, 0.03, 0.03);
    wall("chalk", -1.081, 1.322, 0.273, 0.055, 2.48, 1.396);
  }
  wc("chrome", -1.07, 0.93, primary ? 0.07 : 0.56, 0.025, 0.15, 0.235);
  if (primary) {
    const tub = part("Freestanding bath", [-0.44, 0.19, 0.74]);
    tub("ceramic", -0.28, 0.433, 1.563, 1.62, 0.68, 0.836, "tub");
    tub("oak", -0.606, 0.796, 1.563, 0.268, 0.032, 0.89);
    tub("chrome", -0.66, 0.614, 2.052, 0.045, 1.075, 0.045, "cylinder");
    tub("chrome", -0.66, 1.14, 1.951, 0.045, 0.042, 0.214);
    tub("linen", -0.58, 0.68, 1.955, 0.153, 0.262, 0.068, "soft");
  }
}

export function rooms(kit) {
  const { group } = kit;
  kitchen(kit);
  climate(kit);
  for (const args of [
    [1, -4.84, -5.04, true],
    [1, -4.84, 3.37],
    [1, 3.22, -3.25],
    [1, 3.2, 3.48],
    [0, -5.14, 5.525],
    [0, 1.89, 2.51],
  ])
    bath(kit, ...args);
  for (let f = 0; f < 2; f++) {
    const y = H * f;
    const floor = group("interior", "Engineered oak flooring", f, {
      move: [0, 0.22, 0],
      phase: [0.49, 0.59],
    });
    const rects = f
      ? [
          [-6.08, 0.63, -11.8, -8.36],
          [-6.08, 4.48, -8.36, -5.95],
          [-6.08, -2.21, -5.95, 9.91],
          [0.56, 4.48, -5.95, 9.91],
          [-2.21, 0.56, -1.96, 0],
          [-2.21, 0.56, 4.27, 10.32],
        ]
      : [
          [-6.39, 0.65, -6.89, 0],
          [-6.39, -1.22, 0, 4.28],
          [0.1, 0.65, 0, 4.28],
          [-6.39, 0.65, 4.28, 10.31],
          [0.65, 5.09, -8.3, 4.1],
          [0.65, 6.37, 4.1, 10.47],
        ];
    for (const [l, r, a, b] of rects)
      floor.add("oak", [(l + r) / 2, y + 0.009, (a + b) / 2], [r - l, 0.036, b - a]);
    function partition(x, z, len, alongZ = false, door = false) {
      const size = (w, h, d) => (alongZ ? [d, h, w] : [w, h, d]);
      const pos = (a, b, c) => [x + (alongZ ? c : a), y + b, z + (alongZ ? a : c)];
      const stud = group("interior", "Acoustic partition", f, {
        move: [alongZ ? 0.29 : 0, 0.15, alongZ ? 0 : -0.32],
        phase: [0.51, 0.65],
      });
      const w = len - (door ? 0.94 : 0),
        mid = (w - len) / 2;
      stud.add("batt", pos(mid, 1.33, 0), size(w, 2.6, 0.091));
      for (const sign of [-1, 1]) {
        stud.add("chalk", pos(mid, 1.33, 0.055 * sign), size(w, 2.6, 0.018));
        stud.add("linen", pos(mid, 0.083, 0.074 * sign), size(w, 0.114, 0.021));
      }
      for (let i = 0; i < w; i += 0.48)
        stud.add("steel", pos(i - len / 2, 1.33, 0), size(0.023, 2.59, 0.096));
      if (door) {
        const leaf = group("windows", "Interior door and lever", f, {
          move: [alongZ ? 0.69 : 0, 0, alongZ ? 0 : 0.69],
          phase: [0.32, 0.44],
        });
        const u = len / 2 - 0.47;
        stud.add("chalk", pos(u, 2.41, 0), size(0.94, 0.44, 0.13));
        for (const t of [-0.446, 0.446]) leaf.add("oak", pos(u + t, 1.11, 0), size(0.043, 2.18, 0.16));
        leaf.add("linen", pos(u, 1.11, 0), size(0.85, 2.15, 0.049));
        leaf.add("brass", pos(u + 0.32, 1.07, 0.074), size(0.14, 0.023, 0.119));
      }
    }
    partition(-2.08, 7, 5.75, true, true);
    partition(-4.12, 4.5, 4.11, false, true);
    partition(-4.12, 6.55, 4.11, false, true);
    if (f) partition(0.861, 7.3, 5.26, true, true);
    else partition(2.493, 7.26, 6.02, true);
    if (!f) partition(4.405, 4.195, 3.87, false, true);
    if (f) {
      partition(-2.22, -4.01, 15.33, true, true);
      partition(-4.13, -7.34, 3.96, false, true);
      partition(-4.13, -2.66, 3.96, false, true);
      partition(-4.13, 2.31, 3.96, false, true);
      partition(0.71, -3.14, 10.08, true, true);
      partition(2.6, -4.3, 3.78, false, true);
      partition(2.6, -2.22, 3.78);
      partition(2.6, 2.41, 3.78, false, true);
      partition(2.6, 5.62, 3.78, false, true);
      const rail = group("interior", "Gallery balustrade", 1, { move: [0, 0.64, 0], phase: [0.5, 0.65] });
      for (const x of [-2.22, 0.57])
        for (const z of [2.13, -3.95]) {
          rail.add("clear", [x, y + 0.55, z], [0.024, 1.04, 4]);
          rail.add("oak", [x, y + 1.08, z], [0.061, 0.043, 4]);
        }
    } else {
      partition(-4.26, -0.66, 4.25);
      partition(-2.17, 3.48, 1.74, true);
      partition(3.29, 1.41, 3.44, false, true);
      partition(3.15, 2.83, 2.6, true, true);
      partition(-0.06, 8.03, 4.54, true);
      partition(0.678, 2.88, 2.78, true, true);
      partition(1.91, 4.23, 2.37);
    }
    const ceiling = group("interior", "Recessed lighting", f, {
      ceiling: true,
      move: [0, 0.91, 0],
      phase: [0.58, 0.7],
    });
    for (const x of [-5.42, -3.35, 1.21, 3.51])
      for (let z = -6; z < 10; z += 2.46)
        ceiling.add("lamp", [x, y + 2.622, z], [0.113, 0.021, 0.113], "cylinder");
    // Beds back onto the interior transverse partitions. Keep the two glazed
    // corners of each bedroom clear, including the deep rear bay.
    for (const [x, z, sign] of f
      ? [
          [-4.52, -7.45, -1],
          [-4.54, 6.66, 1],
          [2.178, -4.41, -1],
          [2.292, 5.74, 1],
        ]
      : [[-4.54, 6.66, 1]]) {
      const room = group("context", "Bedroom furniture", f);
      const bed = (m, u, h, v, w, t, d, shape = "soft") =>
        room.add(m, [x + u, y + h, z + sign * v], [w, t, d], shape);
      bed("wool", 0, 0.043, 1.39, x > 0 ? 2.55 : 2.84, 0.03, 2.78);

      bed("basalt", 0, 0.204, 1.18, 1.79, 0.27, 2.11);
      bed("linen", 0, 0.436, 1.18, 1.84, 0.25, 2.14);
      bed("wool", 0, 0.581, 1.83, 1.86, 0.08, 0.77);
      bed("linen", 0, 0.612, 1.53, 1.89, 0.083, 0.21);
      for (const dx of [-0.385, 0.385]) bed("wool", dx, 0.792, 0.461, 0.608, 0.46, 0.17);
      for (let i = -4; i <= 4; i++) bed("carbon", i * 0.207, 0.694, 0.068, 0.203, 1.26, 0.122);
      for (const dx of [-1, 1]) {
        if (x > 0) {
          bed("ceramic", 0.436 * dx, 0.626, 0.55, 0.79, 0.167, 0.479);
          continue;
        }
        bed("ceramic", 0.436 * dx, 0.626, 0.55, 0.79, 0.167, 0.479);
        bed("oak", 1.222 * dx, 0.281, 0.31, 0.481, 0.47, 0.46);
        room.add("brass", [x + 1.222 * dx, y + 0.65, z + sign * 0.31], [0.046, 0.286, 0.046], "cylinder");
        room.add("lamp", [x + 1.222 * dx, y + 0.872, z + sign * 0.31], [0.302, 0.276, 0.302], "cylinder");
      }
    }
    if (f) {
      // Storage now occupies the interior dressing corridor, away from glass.
      const storage = group("interior", "Dressing room millwork", 1);
      for (let i = 0; i < 4; i++) {
        const u = -5.53 + i * 0.602;
        storage.add("oak", [u, y + 1.32, -2.311], [0.596, 2.56, 0.54]);
        storage.add("brass", [u + 0.24, y + 1.15, -2.028], [0.018, 0.57, 0.019]);
      }
      const nook = group("context", "Dressing bench", 1);
      nook.add("veneer", [-4.19, y + 0.194, -0.22], [1.83, 0.35, 0.611], "soft");
      nook.add("linen", [-4.19, y + 0.408, -0.22], [1.96, 0.142, 0.688], "soft");
      storage.add("marble", [-2.307, y + 1.31, -0.48], [0.031, 2.51, 2.6]);
      storage.add("mirror", [-2.33, y + 1.34, -0.48], [0.031, 1.97, 1.14]);
    }
  }
  const stair = group("frame", "Stair stringers", 0, { move: [-0.67, 0, 0], phase: [0.79, 0.97] });
  const tread = group("interior", "Floating oak staircase", 0, {
    move: [-0.92, 0.52, 0],
    phase: [0.51, 0.66],
  });
  for (const x of [-0.93, -0.18]) stair.line("black", [x, 0.04, 4.3], [x, 2.84, 0.06], 0.112, "box", 0.133);
  for (let i = 1; i <= 17; i++) {
    const z = 4.38 - 0.252 * i,
      y = (i * H) / 17;
    tread.add("oak", [-0.56, y, z], [1.28, 0.08, 0.293], "soft");
    tread.add("clear", [-1.18, y + 0.485, z], [0.024, 1.02, 0.25]);
  }
  tread.line("black", [-1.18, 1.12, 4.23], [-1.18, 4.01, 0.072], 0.05);
  for (const [f, x, z] of [
    [0, -4.34, 1.49],
    [0, -4.24, -4.4],
    [1, 2.72, 0.09],
  ]) {
    const seat = group("context", "Lounge furniture", f);
    for (let i = -1; i <= 1; i++) {
      seat.add("linen", [x + i * 0.851, H * f + 0.339, z + 1.14], [0.84, 0.575, 0.94], "soft");
      seat.add("wool", [x + i * 0.851, H * f + 0.69, z + 1.54], [0.84, 0.61, 0.235], "soft");
    }
    seat.add("marble", [x, H * f + 0.418, z], [1.63, 0.11, 0.708], "soft");
    seat.add("carbon", [x, H * f + 0.208, z], [1.34, 0.381, 0.52]);
  }
  const media = group("interior", "Marble media wall", 0, { move: [0, 0.55, -0.54], phase: [0.49, 0.63] });
  for (const [x, z] of [
    [1.25, 7.19],
    [-4.33, -0.54],
  ]) {
    media.add("marble", [x, 1.31, z], [2.08, 2.59, 0.07]);
    if (x < 0) media.add("enamel", [x, 1.37, z + 0.068], [1.31, 0.777, 0.076]);
    else {
      media.add("walnut", [x, 0.475, z + 0.22], [2.02, 0.33, 0.4], "soft");
      media.add("marble", [x, 0.655, z + 0.22], [2.07, 0.053, 0.435]);
      media.add("black", [x, 0.302, z + 0.205], [1.85, 0.043, 0.345]);
      media.add("lamp", [x, 2.517, z + 0.162], [1.86, 0.014, 0.018]);
      media.add("basalt", [x + 0.344, 0.876, z + 0.252], [0.32, 0.377, 0.32], "sphere");
    }
  }
  const dining = group("context", "Dining table and chairs");
  const chandeliers = group("interior", "Dining pendants", 0, {
    ceiling: true,
    move: [0, 1.06, 0],
    phase: [0.58, 0.71],
  });
  for (const [x, z, h] of [
    [-0.8, -5.1, 2.53],
    [-0.53, -4.42, 2.25],
    [-1.13, -3.73, 2.38],
  ]) {
    chandeliers.line("black", [x, 5.6, z], [x, h, z], 0.012);
    chandeliers.add("glass", [x, h, z], [0.41, 0.42, 0.41], "sphere");
    chandeliers.add("lamp", [x, h, z], [0.127, 0.16, 0.127], "sphere");
  }
  dining.add("veneer", [-0.81, 0.78, -4.42], [1.19, 0.115, 2.76], "soft");
  for (const x of [-1.74, 0.12])
    for (let i = 0; i < 4; i++) {
      dining.add("linen", [x, 0.49, -5.41 + i * 0.66], [0.479, 0.139, 0.54], "soft");
      dining.add("black", [x, 0.24, -5.41 + i * 0.66], [0.27, 0.48, 0.27], "cylinder");
    }
  for (const z of [-5.34, -3.5]) dining.add("basalt", [-0.81, 0.39, z], [0.91, 0.78, 0.088]);
}
