// The laundry return sits between the east glazing and garage entry.
// Its equipment, counter, lighting and wall lining travel together.
export function climate({ group }) {
  const laundry = group("climate", "Laundry and air distribution", 0, { utility: true });
  const heat = group("climate", "West side heat pump and mounting pad");
  const sideways = [0, Math.PI / 2, 0];
  const drum = (part, mat, x, y, z, d, depth) =>
    part.add(mat, [x, y, z], [d, depth, d], "cylinder", [0, 0, Math.PI / 2]);
  const ring = (part, mat, x, y, z, d, r) => part.add(mat, [x, y, z], [d, d, r], "ring", sideways);
  const add = laundry.add;
  add("tile", [4.33, 0.04, 2.94], [1.47, 0.025, 1.82]);
  add("chalk", [5.03, 1.34, 2.94], [0.07, 2.59, 1.82]);
  for (const z of [2.07, 3.81]) add("veneer", [4.65, 1.33, z], [0.69, 2.58, 0.055]);
  add("marble", [4.63, 0.949, 2.94], [0.735, 0.065, 1.72]);
  for (const z of [2.36, 3.01]) {
    add("ceramic", [4.66, 0.48, z], [0.63, 0.85, 0.612], "soft");
    add("brushed", [4.34, 0.81, z], [0.036, 0.15, 0.598], "soft");
    add("enamel", [4.317, 0.805, z + 0.13], [0.012, 0.074, 0.18]);
    drum(laundry, "chrome", 4.3, 0.8, z - 0.1, 0.078, 0.036);
    drum(laundry, "black", 4.325, 0.448, z, 0.482, 0.062);
    ring(laundry, "brushed", 4.299, 0.448, z, 0.464, 0.23);
    drum(laundry, "enamel", 4.287, 0.448, z, 0.368, 0.042);
    drum(laundry, "smoke", 4.266, 0.448, z, 0.292, 0.008);
  }
  add("veneer", [4.656, 0.48, 3.546], [0.64, 0.85, 0.408]);
  add("oak", [4.79, 1.56, 2.94], [0.413, 0.045, 1.67]);
  add("lamp", [4.63, 1.53, 2.94], [0.033, 0.013, 1.58]);
  for (const z of [2.41, 2.99, 3.5])
    for (let i = 0; i < 3; i++) add("linen", [4.78, 1.625 + i * 0.081, z], [0.33, 0.077, 0.38], "soft");
  add("ceramic", [4.85, 2.175, 2.82], [0.283, 0.342, 1.15], "soft");
  add("black", [4.708, 2.068, 2.82], [0.035, 0.082, 1.069], "soft");
  add("brushed", [4.678, 2.062, 2.82], [0.079, 0.018, 1.057], "box", [0, 0, 0.22]);
  add("chalk", [4.94, 2.545, 2.94], [0.105, 0.135, 1.66]);
  for (let i = 0; i < 3; i++) add("carbon", [4.883, 2.505 + i * 0.037, 2.94], [0.012, 0.013, 1.49]);
  // Condenser on the solid return between two west windows. No exposed service routes.
  const z = 5.5;
  heat.add("concrete", [-7.099, -0.19, z], [0.72, 0.15, 1.45]);
  for (const u of [-0.39, 0.39]) {
    heat.add("black", [-7.08, -0.062, z + u], [0.39, 0.106, 0.083]);
    heat.add("steel", [-7.08, 0.023, z + u], [0.45, 0.068, 0.084]);
  }
  heat.add("ceramic", [-7.087, 0.513, z], [0.438, 0.91, 1.187], "soft");
  heat.add("brushed", [-7.09, 0.976, z], [0.473, 0.034, 1.216], "soft");
  heat.add("carbon", [-7.314, 0.5, z + 0.273], [0.013, 0.817, 0.012]);
  for (let i = 0; i < 7; i++)
    heat.add("steel", [-7.316, 0.593 + i * 0.035, z + 0.426], [0.016, 0.015, 0.193]);
  const fan = z - 0.132;
  drum(heat, "black", -7.312, 0.505, fan, 0.753, 0.031);
  for (let i = 0; i < 5; i++) {
    const a = (i * 2 * Math.PI) / 5;
    heat.add(
      "steel",
      [-7.331, 0.505 + 0.208 * Math.cos(a), fan + 0.208 * Math.sin(a)],
      [0.018, 0.27, 0.126],
      "soft",
      [a + 0.34, 0, 0],
    );
  }
  for (let i = 1; i < 10; i++)
    heat.add("black", [-7.35, 0.505, fan], [0.014, 0.728, 0.009], "box", [(Math.PI * i) / 9, 0, 0]);
  for (let i = 0; i < 10; i++)
    heat.add("black", [-7.359, 0.505, fan], [0.82 - i * 0.072, 0.82 - i * 0.072, 0.07], "wire", sideways);
  drum(heat, "brushed", -7.369, 0.505, fan, 0.136, 0.036);
}
