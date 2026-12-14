// Optional lower level. The garage occupies the notch in the east wall.
// Dimensions use the same metre datum as the existing Solace ground floor.
export const floorY = -3.05;
export const footingY = -3.47;
export const footprint = [
  [-6.59, 5.28, -8.46, 4.16],
  [-6.59, 2.49, 4.16, 10.83],
];

export function basement({ group }) {
  const part = (name, lane = "suite") => group("basement", name, -1, { lane });
  const strips = part("Continuous strip footings and bearing pads", "footing");
  const slab = part("Insulated lower slab", "slab");
  const wall = part("Concrete perimeter · membrane · rigid insulation", "retaining");
  const cut = part("Sectioned perimeter above the cut", "uncut");
  const wells = part("Light wells and side stairwell", "outside");
  const glazing = part("Below-grade windows and independent entry");
  const structure = part("Sill plates and basement columns", "bearing");
  const girder = group("foundation", "Ground floor girders");
  const deck = group("foundation", "Ground floor joists, rim and stair trimmers");
  const y = floorY;
  const box = (g, m, l, r, b, t, n, s) =>
    g.add(m, [(l + r) / 2, (b + t) / 2, (n + s) / 2], [r - l, t - b, s - n]);
  for (const [l, r, n, s] of footprint) {
    box(slab, "foam", l, r, -3.26, -3.19, n, s);
    box(slab, "concrete", l, r, -3.19, y - 0.035, n, s);
    box(part("Lower level oak flooring"), "oak", l + 0.01, r - 0.01, y - 0.035, y, n, s);
  }
  // The cut plane steps down on the two near faces. The construction
  // sequence uses both halves of every wall, including the window openings.
  function run(side, axis, a, b, openings = [], section = false) {
    const cross = side === "W" || side === "E";
    const sign = side === "W" || side === "N" ? -1 : 1;
    const fill = (g, m, l, r, bottom, top, d, w) => {
      if (r <= l || top <= bottom) return;
      const u = axis + sign * d;
      if (cross) box(g, m, u - w / 2, u + w / 2, bottom, top, l, r);
      else box(g, m, l, r, bottom, top, u - w / 2, u + w / 2);
    };
    fill(strips, "concrete", a - 0.17, b + 0.17, footingY, -3.2, 0, 0.69);
    function panel(l, r, bottom, top, low) {
      const split = low ? y + 0.36 : -0.31;
      for (const [m, d, w] of [
        ["concrete", 0, 0.24],
        ["rain", 0.13, 0.02],
        ["foam", 0.18, 0.08],
        ["chalk", -0.142, 0.044],
      ]) {
        fill(wall, m, l, r, bottom, Math.min(split, top), d, w);
        fill(cut, m, l, r, Math.max(split, bottom), top, d, w);
      }
      if (top === -0.31) fill(low ? cut : structure, "veneer", l, r, -0.31, -0.265, 0, 0.2);
    }
    let left = a;
    for (const [l, r, door] of openings) {
      panel(left, l, -3.2, -0.31, section);
      const bottom = door ? y : -1.76,
        top = door ? -0.85 : -0.61;
      panel(l, r, -3.2, bottom, false);
      panel(l, r, top, -0.31, false);
      fill(glazing, door ? "veneer" : "glass", l, r, bottom, top, 0, 0.06);
      for (const u of [l, r, (l + r) / 2]) {
        if (door && u > l && u < r) continue;
        fill(glazing, "black", u - 0.034, u + 0.034, bottom, top, 0, 0.178);
      }
      for (const v of [bottom, top]) fill(glazing, "black", l, r, v - 0.032, v + 0.032, 0, 0.18);
      if (door) {
        fill(glazing, "smoke", l + 0.15, r - 0.15, y + 1.14, top - 0.12, 0.04, 0.022);
        fill(glazing, "brass", r - 0.18, r - 0.14, y + 0.89, y + 1.25, 0.092, 0.088);
      } else {
        fill(wells, "tile", l - 0.22, r + 0.22, -2.04, -1.94, 0.81, 1.2);
        fill(wells, "concrete", l - 0.28, r + 0.28, -2.04, section ? -1.55 : -0.29, 1.41, 0.12);
        for (const u of [l - 0.22, r + 0.22])
          fill(wells, "concrete", u - 0.06, u + 0.06, -2.04, section ? -1.55 : -0.29, 0.81, 1.2);
      }
      left = r;
    }
    panel(left, b, -3.2, -0.31, section);
  }
  run("N", -8.34, -6.59, 5.28, [
    [-5.4, -3.22],
    [-0.8, 0.95],
  ]);
  run("E", 5.16, -8.22, 4.04, [[0.36, 1.98]]);
  run("S", 4.04, 2.37, 5.28);
  run("E", 2.37, 4.16, 10.71);
  run("S", 10.71, -6.59, 2.49, [[0.17, 1.92]], true);
  run(
    "W",
    -6.47,
    -8.22,
    10.59,
    [
      [-6.65, -4.89],
      [-2.44, -1.37, true],
      [6.18, 8.08],
    ],
    true,
  );
  // Side entrance, with a clear landing and a retained stair to grade.
  box(wells, "concrete", -8.15, -6.59, y - 0.19, y, -2.7, -1.12);
  box(wells, "concrete", -8.22, -8.08, y - 0.19, -1.91, -2.77, 3.28);
  box(wells, "concrete", -8.16, -6.59, y - 0.19, -0.29, -2.8, -2.68);
  for (let i = 0; i < 16; i++) {
    const z = -1.12 + i * 0.275;
    box(wells, "concrete", -8.08, -6.69, y - 0.18, y + (i + 1) * 0.175, z, z + 0.275);
    box(wells, "ash", -8.08, -6.69, y + (i + 1) * 0.175 - 0.012, y + (i + 1) * 0.175, z, z + 0.032);
  }
  for (const x of [-2.02, 1.04]) {
    box(girder, "steel", x - 0.09, x + 0.09, -0.55, -0.265, -8.22, 10.59);
    for (const z of [-4.3, 0.06, 4.6, 8.16]) {
      box(strips, "concrete", x - 0.39, x + 0.39, footingY, -3.2, z - 0.39, z + 0.39);
      box(structure, "carbon", x - 0.064, x + 0.064, y, -0.55, z - 0.064, z + 0.064);
    }
  }
  // Frame around the same open stair bay as the oak finish and subfloor.
  for (let z = -8.41; z < 10.83; z += 0.46) {
    const end = z < 4.16 ? 5.28 : 2.49;
    for (const [l, r] of z > 0 && z < 4.28
      ? [
          [-6.59, -1.22],
          [0.1, end],
        ]
      : [[-6.59, end]])
      box(deck, "oak", l, r, -0.265, -0.075, z - 0.028, z + 0.028);
  }
  for (const x of [-1.26, 0.14]) box(deck, "veneer", x - 0.04, x + 0.04, -0.265, -0.075, 0, 4.28);
  for (const z of [-0.04, 4.32]) box(deck, "veneer", -1.3, 0.18, -0.265, -0.075, z - 0.04, z + 0.04);
  for (const [l, r, n, s] of footprint) {
    for (const x of [l + 0.032, r - 0.032]) box(deck, "veneer", x - 0.032, x + 0.032, -0.265, -0.075, n, s);
    if (n < 0) box(deck, "veneer", l, r, -0.265, -0.075, n, n + 0.064);
    box(deck, "veneer", s < 5 ? 2.49 : l, r, -0.265, -0.075, s - 0.064, s);
  }
  const stairs = part("Oak stair below main stair and glass guard");
  for (let i = 0; i < 17; i++) {
    const z = 4.28 - ((i + 0.5) * 4.28) / 17,
      level = y + ((i + 1) * -y) / 18;
    stairs.add("oak", [-0.56, level - 0.035, z], [1.24, 0.07, 0.267]);
    stairs.add("veneer", [-0.56, level - 0.094, z + 0.116], [1.22, 0.168, 0.027]);
    stairs.add("clear", [-1.155, Math.min(-0.49, level + 0.45), z], [0.025, 0.93, 0.249]);
  }
  for (const x of [-1.09, -0.03]) stairs.line("carbon", [x, y, 4.22], [x, -0.15, 0.02], 0.115, "box", 0.15);
  stairs.line("black", [-1.155, y + 1.1, 4.2], [-1.155, -0.033, 1.42], 0.052);
  stairs.line("black", [-1.155, -0.033, 1.42], [-1.155, -0.033, 0.08], 0.052);
  // Section of the rear terrace supports stops at the original post bases.
  const pads = part("Rear terrace pier foundations", "footing");
  const piers = part("Terrace supports", "bearing");
  pads.g.terrace = piers.g.terrace = true;
  for (const x of [-6.48, 0.55]) {
    box(pads, "concrete", x - 0.37, x + 0.37, footingY, -3.2, -12.12, -11.38);
    box(piers, "concrete", x - 0.17, x + 0.17, -3.2, -0.035, -11.92, -11.58);
  }
  furnish(part);
}

// Low partitions are section cuts. Tall service walls retain their finishes.
function furnish(part) {
  const room = (name) => {
    const g = part(name);
    return (m, x, y, z, w, h, d, shape, rot) => g.add(m, [x, y + floorY, z], [w, h, d], shape, rot);
  };
  const wall = room("Sectioned partitions and doorways");
  function partition(x, z, w, d, h = 1.12) {
    wall("chalk", x, h / 2, z, w, h, d);
    wall("oak", x, h + 0.012, z, w + 0.012, 0.024, d + 0.012);
  }
  partition(-4.83, -3.19, 3.03, 0.14);
  partition(-2.09, -3.19, 0.46, 0.14);
  partition(-2, -5.72, 0.14, 5.1, 2.48);
  partition(2.13, -6.92, 0.14, 2.65, 2.5);
  partition(2.13, -3.47, 0.14, 2.13);
  partition(3.54, -4.54, 2.99, 0.14, 1.6);
  partition(3.54, -1.34, 2.99, 0.14, 2.46);
  partition(1.06, 0.2, 0.14, 3.22);
  partition(1.06, 3.38, 0.14, 1.06);
  partition(3.06, 3.78, 3.98, 0.14);
  const bed = room("Bedroom · upholstered bed and wardrobe");
  bed("wool", -4.14, 0.017, -5.92, 3.16, 0.032, 3.28, "soft");
  bed("walnut", -4.14, 0.22, -6.35, 1.96, 0.34, 2.29, "soft");
  bed("linen", -4.14, 0.5, -6.35, 1.98, 0.31, 2.24, "soft");
  bed("felt", -4.14, 0.66, -7.54, 2.12, 1.19, 0.18, "soft");
  bed("pine", -4.14, 0.684, -5.61, 2.01, 0.09, 0.68, "soft");
  for (const s of [-1, 1]) {
    const x = -4.14 + s * 1.33;
    bed("chalk", -4.14 + s * 0.47, 0.73, -7.04, 0.84, 0.19, 0.46, "soft");
    bed("oak", x, 0.26, -7.09, 0.54, 0.52, 0.57);
    bed("brass", x, 0.68, -7.09, 0.048, 0.36, 0.048, "cylinder");
    bed("lamp", x, 0.92, -7.09, 0.32, 0.27, 0.32, "cylinder");
  }
  for (let i = 0; i < 4; i++) {
    bed("oak", -2.39, 1.155, -7.6 + i * 0.59, 0.56, 2.31, 0.579);
    bed("brass", -2.69, 1.14, -7.39 + i * 0.59, 0.04, 0.42, 0.04);
  }
  const service = room("Mechanical room · laundry and linen storage");
  service("steel", 4.24, 1.01, -7.43, 0.99, 2.02, 0.99, "cylinder");
  service("ash", 2.96, 0.91, -7.56, 0.93, 1.82, 0.99);
  for (const x of [2.72, 3.05, 4.1, 4.35]) service("copper", x, 2.22, -7.53, 0.064, 0.52, 0.064, "cylinder");
  for (const z of [-3.77, -3.07]) {
    service("ceramic", 4.58, 0.45, z, 0.74, 0.9, 0.68, "soft");
    service("black", 4.196, 0.47, z, 0.51, 0.063, 0.51, "cylinder", [0, 0, Math.PI / 2]);
    service("smoke", 4.156, 0.47, z, 0.38, 0.025, 0.38, "cylinder", [0, 0, Math.PI / 2]);
  }
  service("marble", 4.58, 0.945, -3.42, 0.83, 0.07, 1.44);
  for (let i = 0; i < 3; i++) service("oak", 4.64, 1.16, -2.45 + i * 0.41, 0.6, 2.32, 0.4);
  const bath = room("Tiled bathroom · glass shower and vanity");
  bath("tile", 3.05, 0.012, 1.23, 3.81, 0.024, 4.97);
  bath("ceramic", 4.12, 0.085, 2.94, 1.6, 0.14, 1.48);
  bath("clear", 3.28, 1.06, 2.94, 0.038, 2, 1.5);
  bath("clear", 4.12, 1.06, 2.19, 1.69, 2, 0.04);
  bath("chrome", 4.83, 1.45, 3.04, 0.047, 1.46, 0.047);
  bath("chrome", 4.66, 2.12, 3.04, 0.34, 0.046, 0.34, "cylinder");
  bath("veneer", 2.87, 0.52, -0.93, 2.18, 0.68, 0.63);
  bath("marble", 2.87, 0.897, -0.93, 2.24, 0.08, 0.66);
  bath("ceramic", 2.87, 0.971, -0.93, 0.69, 0.119, 0.43, "soft");
  bath("mirror", 2.87, 1.61, -1.245, 1.61, 0.89, 0.045);
  bath("ceramic", 4.55, 0.25, -0.34, 0.73, 0.45, 0.44, "soft");
  bath("ceramic", 4.83, 0.59, -0.34, 0.18, 0.6, 0.45, "soft");
  const cook = room("Walnut kitchenette · quartz bench");
  cook("walnut", 1.76, 1.17, 5.11, 0.71, 2.34, 0.87);
  for (let i = 0; i < 7; i++) {
    const z = 5.91 + i * 0.59;
    cook("veneer", 1.83, 0.45, z, 0.67, 0.89, 0.581);
    cook("brass", 1.48, 0.76, z, 0.035, 0.022, 0.38);
    cook("linen", 1.99, 1.97, z, 0.38, 0.84, 0.581);
  }
  cook("marble", 1.82, 0.922, 7.68, 0.74, 0.066, 4.15);
  cook("steel", 1.82, 0.961, 8.85, 0.47, 0.022, 0.68);
  cook("chrome", 2, 1.14, 8.84, 0.039, 0.36, 0.039, "cylinder");
  cook("chrome", 1.9, 1.31, 8.84, 0.23, 0.038, 0.039);
  cook("black", 1.81, 0.97, 6.62, 0.55, 0.026, 0.67);
  for (const z of [6.48, 6.76]) cook("steel", 1.81, 0.988, z, 0.22, 0.014, 0.22, "cylinder");
  cook("lamp", 1.82, 1.54, 7.68, 0.037, 0.034, 4.13);
  cook("oak", -0.28, 0.46, 7.63, 0.77, 0.9, 2.68);
  cook("marble", -0.34, 0.94, 7.63, 1.06, 0.088, 2.82);
  for (const z of [6.82, 7.63, 8.44]) {
    cook("carbon", -1.06, 0.33, z, 0.09, 0.64, 0.09, "cylinder");
    cook("wool", -1.06, 0.675, z, 0.44, 0.093, 0.44, "cylinder");
  }
  const living = room("Living and dining · linen, stone and oak");
  living("felt", -4.04, 0.019, 7.3, 3.75, 0.036, 3.81, "soft");
  for (let i = 0; i < 3; i++) {
    const x = -4.98 + i * 0.96;
    living("linen", x, 0.299, 6.08, 0.955, 0.49, 1.01, "soft");
    living("linen", x, 0.67, 5.71, 0.955, 0.69, 0.28, "soft");
    living(i === 1 ? "wool" : "pine", x, 0.673, 5.99, 0.52, 0.45, 0.21, "soft", [-0.21, 0, 0.09]);
  }
  living("linen", -4.98, 0.298, 7.07, 0.95, 0.49, 1.04, "soft");
  living("walnut", -3.84, 0.228, 7.66, 0.88, 0.42, 0.88, "cylinder");
  living("marble", -3.84, 0.474, 7.66, 1.31, 0.077, 1.31, "cylinder");
  living("oak", -4, 0.32, 10.02, 3.14, 0.52, 0.55);
  for (let i = 0; i < 32; i++) living("veneer", -5.52 + i * 0.098, 1.08, 10.31, 0.081, 2.16, 0.065);
  living("black", -4, 1.23, 10.18, 2.15, 1.16, 0.072);
  living("smoke", -4, 1.23, 10.13, 2.05, 1.06, 0.03);
  living("walnut", -3.82, 0.38, 1.77, 0.58, 0.76, 0.58, "cylinder");
  living("oak", -3.82, 0.795, 1.77, 1.68, 0.083, 1.68, "cylinder");
  for (let i = 0; i < 4; i++) {
    const x = Math.sin((i * Math.PI) / 2),
      z = Math.cos((i * Math.PI) / 2);
    living("wool", -3.82 + x * 1.09, 0.36, 1.77 + z * 1.09, 0.53, 0.51, 0.53, "soft");
    living("pine", -3.82 + x * 1.31, 0.67, 1.77 + z * 1.31, 0.54, 0.54, 0.11, "soft", [
      0,
      (i * Math.PI) / 2,
      0,
    ]);
  }
  for (let i = 0; i < 3; i++) {
    const z = 6.9 + i * 0.72;
    cook("brass", -0.28, 2.285, z, 0.018, 0.74, 0.018, "cylinder");
    cook("lamp", -0.28, 1.83, z, 0.24, 0.24, 0.24, "sphere");
  }
  for (const [x, z] of [
    [-5.77, 4.67],
    [-1.69, 9.73],
    [-5.84, -3.77],
  ]) {
    living("ceramic", x, 0.27, z, 0.51, 0.54, 0.51, "cylinder");
    for (let i = 0; i < 8; i++) {
      const a = i * 2.4;
      living(
        i % 2 ? "leaf" : "pine",
        x + 0.19 * Math.cos(a),
        0.82 + 0.09 * (i % 3),
        z + 0.19 * Math.sin(a),
        0.21,
        0.95,
        0.21,
        "spray",
        [0.4 * Math.sin(a), 0, -0.4 * Math.cos(a)],
      );
    }
  }
}
