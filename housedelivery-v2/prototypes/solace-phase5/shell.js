// Coordinates are metres. The front faces +Z, with the garage on the right.
export const H = 2.97;
export function envelope({ group }) {
  function wall(f, side, z, a, b, finish, holes = [], sample = false) {
    const cross = side === "E" || side === "W",
      sign = side === "N" || side === "W" ? -1 : 1;
    const norm = (d) => (cross ? [d * sign, 0, 0] : [0, 0, d * sign]);
    const place = (x, y, d) => (cross ? [z + sign * d, y + H * f, x] : [x, y + H * f, z + sign * d]);
    const opts = (d, phase, other = {}) => ({
      side,
      front: side === "S",
      move: norm(d),
      phase,
      sample,
      ...other,
    });
    const piece = (g, m, x, y, d, w, h, t, shape) =>
      g.add(m, place(x, y, d), cross ? [t, h, w] : [w, h, t], shape);
    const layers = [
      ["interior", "Painted gypsum lining", "chalk", -0.093, 0.016, 0.26, 0.44, 0],
      ["wall", "Vapour control", "film", -0.083, 0.004, 0.48, 0.43, 0.25],
      ["wall", "Insulated stud cavity", "batt", 0, 0.134, 0.72, 0.42, 0.51],
      ["wall", "Structural sheathing", "oak", 0.082, 0.016, 0.97, 0.41, 0.78],
      ["wall", "Air barrier", "air", 0.093, 0.005, 1.23, 0.4, 1.05],
      ["wall", "Continuous insulation", "foam", 0.13, 0.064, 1.49, 0.4, 1.33],
      ["wall", "Weather membrane", "rain", 0.165, 0.005, 1.74, 0.39, 1.61],
      ["wall", "Rainscreen battens", "veneer", 0.184, 0.032, 2, 0.38, 1.87],
      [
        "skin",
        finish === "limestone" ? "Stone veneer" : "Fibre cement panels",
        finish,
        0.218,
        0.036,
        3.48,
        0.18,
        2.22,
      ],
    ].map(([s, name, mat, d, t, dist, start, detail], i) => ({
      g: group(
        s,
        name,
        f,
        opts(dist, [start, i === 8 ? 0.315 : 0.52], { shell: true, detail: norm(detail) }),
      ),
      mat,
      d,
      t,
      i,
    }));
    const steel = group(
      "frame",
      "Cold-formed steel channels",
      f,
      opts(0.16, [0.82, 0.98], { variant: "steel", detail: norm(0.51) }),
    );
    const wood = group(
      "frame",
      "Timber studs and plates",
      f,
      opts(0.16, [0.82, 0.98], { variant: "timber", detail: norm(0.51) }),
    );
    const brace = group(
      "frame",
      "Diagonal strap and joint plates",
      f,
      opts(0.16, [0.82, 0.98], { detail: norm(0.51) }),
    );
    function block(l, r, base, top) {
      const w = r - l,
        h = top - base,
        x = (l + r) / 2,
        y = (base + top) / 2;
      if (w < 0.008 || h < 0.008) return;
      const count = Math.max(1, Math.ceil((w - 0.05) / 0.52));
      for (const { g, mat, d, t, i } of layers) {
        if (i === 0 || i === 3 || i === 5 || i === 8) piece(g, mat, x, y, d, w, h, t);
      }
      for (const ty of [base + 0.016, top - 0.016]) {
        piece(wood, "oak", x, ty, 0, w, 0.032, 0.14);
        piece(steel, "steel", x, ty, 0, w, 0.008, 0.154);
        for (const edge of [-0.074, 0.074]) piece(steel, "steel", x, ty, edge, w, 0.036, 0.007);
      }
      for (let n = 0; n <= count; n++) {
        const u = l + 0.025 + (n * (w - 0.05)) / count;
        piece(wood, "oak", u, y, 0, 0.044, h - 0.064, 0.14);
        piece(steel, "steel", u - 0.019, y, 0, 0.007, h - 0.036, 0.142);
        for (const edge of [-0.068, 0.068]) piece(steel, "steel", u, y, edge, 0.042, h - 0.036, 0.007);
        if (n % 2 === 0 && h > 0.35) piece(brace, "chrome", u, base + 0.065, 0.076, 0.068, 0.116, 0.009);
      }
      if (w > 1.12 && h > 2)
        brace.line(
          "steel",
          place(l + 0.04, base + 0.09, 0.077),
          place(r - 0.04, top - 0.09, 0.077),
          0.054,
          "box",
          0.01,
        );
    }
    let left = a;
    for (const [l, r, base, top, div = 2, type = "Window"] of holes) {
      block(left, l, 0, H);
      block(l, r, 0, base);
      block(l, r, top, H);
      left = r;
      const x = (l + r) / 2,
        y = (top + base) / 2,
        h = top - base,
        w = r - l;
      const header = group("frame", "Opening header", f, opts(0.16, [0.82, 0.98], { detail: norm(0.51) }));
      piece(header, "steel", x, top - 0.006, 0, w, 0.044, 0.142);
      const g = group("windows", type, f, opts(2.65, [0.29, 0.415], { sample: false }));
      const trim = group(
        "skin",
        "Flashing and recessed reveals",
        f,
        opts(3.48, [0.18, 0.315], { sample: false }),
      );
      for (const u of [l + 0.029, r - 0.029]) {
        piece(g, "black", u, y, 0.042, 0.058, h, 0.126);
        piece(trim, "basalt", u, y, 0.165, 0.024, h, 0.14);
      }
      for (const v of [base + 0.029, top - 0.029]) {
        piece(g, "black", x, v, 0.04, w, 0.058, 0.128);
        piece(trim, "black", x, v, 0.177, w, 0.023, 0.165);
      }
      if (type === "Garage door" || type === "Entrance door") {
        const garage = type === "Garage door";
        piece(g, garage ? "walnut" : "veneer", x, y, 0.026, w - 0.085, h - 0.09, 0.095);
        if (garage) {
          for (let j = 1; j < 48; j++)
            piece(g, "basalt", l + (j * w) / 48, y, 0.075, 0.009, h - 0.088, 0.007);
        } else
          for (let k = 1; k < 14; k++)
            piece(g, "basalt", x, base + (k * h) / 14, 0.075, w - 0.08, 0.008, 0.006);
        if (!garage) {
          piece(g, "brass", r - 0.14, y, 0.131, 0.032, 0.7, 0.044, "soft");
          for (const dy of [-0.3, 0.3]) piece(g, "brass", r - 0.14, y + dy, 0.096, 0.03, 0.04, 0.064);
          for (const dy of [-0.84, 0, 0.84]) piece(g, "chrome", l + 0.056, y + dy, 0.08, 0.027, 0.11, 0.03);
        }
      } else {
        for (let k = 1; k < div; k++) piece(g, "black", l + (k * w) / div, y, 0.048, 0.054, h, 0.118);
        for (let k = 0; k < div; k++)
          for (const depth of [0.015, 0.065])
            piece(g, "glass", l + ((k + 0.5) * w) / div, y, depth, w / div - 0.052, h - 0.084, 0.009);
        if (type.includes("door")) piece(g, "brass", l + w / div + 0.08, 1.05, 0.119, 0.022, 0.41, 0.026);
      }
    }
    block(left, b, 0, H);
  }
  wall(0, "S", 10.5, -6.49, -2.09, "ash", [[-5.19, -3.67, 0.23, 2.34]], true);
  wall(0, "S", 10.32, -2.09, 2.64, "chalk", [
    [-2.04, -0.83, 0, 2.55, 1, "Entrance door"],
    [-0.03, 1.77, 0, 2.56, 2, "Curtain wall"],
  ]);
  wall(0, "S", 10.72, 2.64, 6.49, "ash", [[2.69, 6.12, 0, 2.16, 1, "Garage door"]]);
  wall(1, "S", 9.94, -6.14, -2.09, "chalk", [[-5.35, -3.66, 0.19, 2.09]]);
  wall(1, "S", 10.38, -2.09, 2.36, "carbon", [
    [-2.03, -0.81, 0, 2.36, 1],
    [-0.03, 1.77, 0, 2.36],
  ]);
  wall(1, "S", 9.94, 2.36, 4.56, "chalk", [[2.65, 4.35, 0.18, 2.09, 1]]);
  for (let f = 0; f < 2; f++) {
    wall(f, "W", f ? -6.14 : -6.49, f ? -11.83 : -6.93, f ? 9.94 : 10.5, f ? "chalk" : "ash", [
      [f ? -10.91 : -6.34, f ? -7.7 : -2.72, 0.17, 2.45, 3, "Sliding doors"],
      [-1.65, 1.75, 0.29, 2.34, 3],
      [3, 4.13, 1.38, 2.42, 1],
      [6.87, 9.18, 0.25, 2.36],
    ]);
    wall(f, "E", f ? 4.56 : 5.18, -8.36, f ? 9.94 : 4.16, "chalk", [
      ...(f
        ? [
            [-7.6, -5.84, 0.47, 2.36],
            [-4.13, -3.45, 1.91, 2.4, 1],
          ]
        : []),
      [-1.65, 1.94, 0.17, 2.44, 3],
      ...(f
        ? [
            [4.56, 5.32, 1.39, 2.24, 1],
            [6.65, 9.24, 0.25, 2.37],
          ]
        : []),
    ]);
    wall(f, "N", -8.36, 0.64, f ? 4.56 : 5.18, "chalk", [
      f ? [1.25, 4.16, 0.15, 2.5, 3, "Sliding doors"] : [1.11, 4.26, 0.15, 2.5, 3, "Sliding doors"],
    ]);
  }
  wall(0, "N", -6.93, -6.49, 0.64, "chalk", [
    [-6.05, -2.13, 0.01, 2.6, 4, "Folding glass doors"],
    [-1.93, 0.42, 0.01, 2.6, 2, "Sliding doors"],
  ]);
  wall(0, "W", 0.64, -8.36, -6.93, "chalk");
  wall(1, "E", 0.64, -11.83, -8.36, "chalk");
  wall(1, "N", -11.83, -6.14, 0.64, "chalk", [
    [-5.83, -2.6, 0.1, 2.5, 3],
    [-1.96, 0.39, 0.1, 2.5],
  ]);
  wall(0, "E", 6.49, 4.16, 10.72, "ash", [[5.13, 8.33, 1.84, 2.4, 3]]);
  wall(0, "N", 4.16, 5.18, 6.49, "ash");
  for (const f of [0, 1]) {
    const y = f * H;
    const pier = group("skin", "Limestone entrance pier", f, {
      front: true,
      move: [0, 0, 3.93],
      phase: [0.19, 0.31],
    });
    const height = f ? 3.55 : H;
    pier.add("limestone", [-2.91, y + height / 2, 11.06], [1.68, height, 0.32]);
    for (const x of [-3.69, -2.13]) pier.add("limestone", [x, y + height / 2, 10.4], [0.12, height, 1]);
    pier.add("limestone", [-2.91, y + height / 2, 9.92], [1.68, height, 0.08]);
    if (f) pier.add("ash", [-2.91, y + height, 10.58], [1.73, 0.055, 1.36]);
    const slats = group("skin", "Walnut entry screen", f, {
      front: true,
      move: [0, 0, 3.6],
      phase: [0.2, 0.31],
    });
    slats.add("veneer", [-0.429, y + H / 2, 10.61], [0.783, H, 0.15]);
    for (let i = 0; i < 5; i++) slats.add("walnut", [-0.16 + i * 0.038, y + H / 2, 10.732], [0.023, H, 0.11]);
  }
  // Return the outer panels around the exposed ends of perpendicular layers.
  for (const [f, x, z, s, finish] of [
    [0, -6.49, 10.5, -1, "ash"],
    [0, 6.49, 10.72, 1, "ash"],
    [1, -6.14, 9.94, -1, "chalk"],
    [1, 4.56, 9.94, 1, "chalk"],
    [0, -6.49, -6.93, -1, "ash"],
    [1, -6.14, -11.83, -1, "chalk"],
    [1, 4.56, -8.36, 1, "chalk"],
    [0, 5.18, -8.36, 1, "chalk"],
    [0, 6.49, 4.16, 1, "ash"],
    [1, 0.64, -11.83, 1, "chalk"],
  ]) {
    const n = z > 8 ? 1 : -1;
    const cap = group("skin", "Folded corner trim", f, {
      front: n === 1,
      move: [s * 3.48, 0, 0],
      phase: [0.18, 0.315],
    });
    cap.add(finish, [x + s * 0.117, f * H + H / 2, z + n * 0.117], [0.234, H, 0.234]);
  }
  const terrace = group("skin", "Terrace fascia", 1, { move: [0, 0, -3.46], phase: [0.18, 0.315] });
  terrace.add("chalk", [-2.79, 2.806, -11.981], [6.981, 0.357, 0.083]);
  terrace.add("chalk", [0.686, 2.806, -10.164], [0.087, 0.357, 3.62]);
  const apron = group("skin", "Perimeter flashing", 0, { move: [0, 0.79, 0], phase: [0.18, 0.315] });
  for (const [x, w, z, d] of [
    [-6.45, 0.59, 1.82, 17.83],
    [-4.27, 4.54, 10.405, 0.71],
    [5.254, 0.276, -2.05, 12.83],
    [5.61, 2.21, 7.46, 6.99],
  ]) {
    apron.add("ash", [x, 2.985, z], [w, 0.035, d]);
  }
  for (const f of [0, 1]) {
    const frame = group("frame", "Interior columns and spanning beams", f, {
      move: [0, 0.14, 0],
      phase: [0.81, 0.96],
    });
    for (const x of [-2.15, 0.65]) {
      frame.add("steel", [x, H * f + 2.562, 0.94], [0.136, 0.16, 17.41]);
      for (const z of [-7.7, -2, 4.26, 9.58]) frame.add("steel", [x, H * f + 1.244, z], [0.122, 2.49, 0.122]);
    }
  }
  const portal = group("skin", "Projecting charcoal surround", 1, {
    front: true,
    move: [0, 0, 4.68],
    phase: [0.17, 0.29],
  });
  for (const y of [2.85, 5.78]) portal.add("carbon", [0.16, y, 11.13], [5.76, 0.63, 1.17]);
  for (const [x, w] of [
    [-2.43, 0.58],
    [2.45, 1.18],
  ])
    portal.add("carbon", [x, 4.315, 11.13], [w, 2.3, 1.17]);
  portal.add("veneer", [0.1, 5.46, 11.08], [3.91, 0.025, 1.05]);
  for (const x of [-1.56, 0.6, 2.24]) portal.add("lamp", [x, 2.52, 11.07], [0.112, 0.022, 0.112], "cylinder");
  const garage = group("skin", "Garage fascia and coping", 0, {
    front: true,
    move: [0, 0, 3.48],
    phase: [0.18, 0.315],
  });

  garage.add("carbon", [4.64, 2.99, 10.94], [4.19, 0.043, 0.08]);
  const ledge = group("frame", "Terrace rim beam", 0);
  ledge.add("steel", [-2.966, 2.601, -11.75], [7.22, 0.15, 0.18]);
  ledge.add("steel", [-6.473, 2.601, -9.344], [0.166, 0.15, 4.826]);
  ledge.add("steel", [0.55, 2.601, -9.344], [0.166, 0.15, 4.826]);
  for (const x of [-6.48, 0.55]) {
    const post = group("frame", "Terrace support", 0, { move: [0, 0, -0.31], phase: [0.8, 0.96] });
    post.add("steel", [x, 1.3, -11.75], [0.19, 2.6, 0.19]);
    group("skin", "Terrace column wrap", 0, { move: [0, 0, -3.47], phase: [0.2, 0.32] }).add(
      "chalk",
      [x, 1.34, -11.75],
      [0.29, 2.68, 0.29],
    );
  }
}

export function plates({ group }) {
  const base = group("foundation", "Framed ground floor and stair opening");
  const garage = group("foundation", "Separate garage slab", 0, { garage: true });
  garage.add("concrete", [4.54, -0.165, 7.495], [4.1, 0.29, 6.67]);
  for (const [l, r, a, b] of [
    [-6.59, 5.28, -8.46, 0],
    [-6.59, -1.22, 0, 4.28],
    [0.1, 5.28, 0, 4.16],
    [0.1, 2.49, 4.16, 4.28],
    [-6.59, 2.49, 4.28, 10.83],
  ]) {
    base.add("concrete", [(l + r) / 2, -0.0475, (a + b) / 2], [r - l, 0.055, b - a]);
  }
  const outline = [
    [-6.24, 0.64, -11.94, -8.36],
    [-6.24, 4.66, -8.36, 10.06],
    [-2.2, 2.5, 10.06, 10.52],
  ];
  const floors = [
    [-6.24, 0.64, -11.94, -8.36],
    [-6.24, 4.66, -8.36, -5.95],
    [-6.24, -2.21, -5.95, 10.06],
    [0.56, 4.66, -5.95, 10.06],
    [-2.21, 0.56, -1.96, 0],
    [-2.21, 0.56, 4.27, 10.06],
    [-2.2, 2.5, 10.06, 10.52],
  ];
  function plate(g, m, rect, y, h) {
    const [l, r, a, b] = rect;
    g.add(m, [(l + r) / 2, y, (a + b) / 2], [r - l, h, b - a]);
  }
  for (const roof of [false, true]) {
    const rects = roof ? outline : floors,
      y = roof ? 5.65 : 2.68,
      s = roof ? "roof" : "frame",
      f = roof ? 2 : 1;
    const layer = (name, d, start, variant) =>
      group(s, name, f, { deck: true, move: [0, d, 0], phase: roof ? [start, 0.237] : [0.8, 0.98], variant });
    const joist = layer(roof ? "Roof channels" : "Floor joists", roof ? 1.23 : 0, 0.12, "steel");
    const timber = layer("Timber joists", roof ? 1.23 : 0, 0.12, "timber");
    const deck = layer(roof ? "Roof decking" : "Structural subfloor", roof ? 2.06 : 0.48, 0.112);
    for (const rect of rects) {
      const [l, r, a, b] = rect;
      for (let z = a + 0.041; z < b; z += 0.49) {
        joist.add("steel", [(l + r) / 2, y + 0.112, z], [r - l, 0.218, 0.009]);
        for (const dy of [0.009, 0.215]) joist.add("steel", [(l + r) / 2, y + dy, z], [r - l, 0.014, 0.073]);
        timber.add("oak", [(l + r) / 2, y + 0.112, z], [r - l, 0.223, 0.053]);
      }
      for (const x of [l + 0.034, r - 0.034]) {
        joist.add("steel", [x, y + 0.112, (a + b) / 2], [0.068, 0.224, b - a]);
        timber.add("oak", [x, y + 0.112, (a + b) / 2], [0.068, 0.224, b - a]);
      }
      plate(deck, "oak", rect, y + 0.251, 0.055);
      plate(
        group("interior", "Ceiling lining", roof ? 1 : 0, {
          ceiling: true,
          move: [0, 0.38, 0],
          phase: [0.49, 0.62],
        }),
        roof ? "chalk" : "veneer",
        rect,
        y - 0.024,
        0.048,
      );
    }
  }
  for (const [name, m, y, h, d, start] of [
    ["Roof vapour barrier", "film", 5.94, 0.016, 2.52, 0.103],
    ["Rigid roof insulation", "foam", 6.016, 0.134, 3, 0.096],
    ["Waterproof membrane", "felt", 6.095, 0.023, 3.62, 0.09],
  ]) {
    const layer = group("roof", name, 2, { move: [0, d, 0], phase: [start, 0.225] });
    for (const rect of outline) plate(layer, m, rect, y, h);
  }
  const edge = group("roof", "Parapet and folded coping", 2, { move: [0, 4.45, 0], phase: [0.079, 0.212] });
  const path = [
    [-6.3, -12],
    [0.7, -12],
    [0.7, -8.43],
    [4.72, -8.43],
    [4.72, 10.12],
    [2.56, 10.12],
    [2.56, 10.58],
    [-2.26, 10.58],
    [-2.26, 10.12],
    [-6.3, 10.12],
    [-6.3, -12],
  ];
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, v] = path[i];
    for (const [mat, y, h, t] of [
      ["chalk", 6.071, 0.28, 0.16],
      ["basalt", 6.23, 0.038, 0.19],
    ])
      edge.add(mat, [(x + u) / 2, y, (z + v) / 2], [Math.abs(x - u) + t, h, Math.abs(z - v) + t]);
  }
  for (const z of [-7, 8]) edge.add("black", [3.95, 6.12, z], [0.27, 0.041, 0.27], "cylinder");
}
