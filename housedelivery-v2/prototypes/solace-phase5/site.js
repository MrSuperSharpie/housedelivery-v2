import { randomStream } from "./surfaces.js";
export function site({ group }) {
  const random = randomStream(617);
  const plot = group("context", "Entry court and rear terrace", 0, {
    move: [0, -2.6, 0],
    phase: [0.01, 0.11],
  });
  // A slim site section remains until the lower level is revealed.
  const grade = group("context", "Section at grade", 0, { grade: true });
  grade.add("concrete", [0, -0.431, 0.93], [15.22, 0.27, 26.92]);
  plot.add("moss", [0, -0.273, 0.93], [15.18, 0.064, 26.89]);
  plot.add("veneer", [-2.91, -0.143, -9.61], [7.04, 0.229, 5.3]);
  for (let i = 0; i < 4; i++) {
    plot.add("concrete", [-1.56, -0.083 - i * 0.047, 11.34 + i * 0.835], [2.19, 0.138, 0.796]);
    for (let j = 0; j < 4; j++)
      plot.add("concrete", [2.86 + j * 1.32, -0.114 - i * 0.043, 11.29 + i * 0.882], [1.31, 0.158, 0.871]);
  }
  for (const [x, w] of [
    [-4.97, 4.42],
    [0.81, 2.45],
  ]) {
    plot.add("chalk", [x, 0.076, 12.28], [w, 0.65, 0.152]);
    plot.add("earth", [x, 0.054, 11.899], [w, 0.386, 0.68]);
    for (const s of [-1, 1]) plot.add("chalk", [x + s * (w / 2 - 0.06), 0.076, 11.899], [0.127, 0.65, 0.758]);
  }
  const foliage = group("context", "Garden planting", 0, { move: [0, -3.24, 0], phase: [0, 0.103] });
  function grass(x, y, z, h, count) {
    for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2,
        r = random() * 0.65 * h;
      const dx = r * Math.cos(a),
        dz = r * Math.sin(a);
      const end = y + h * (0.65 + random() * 0.51) - r * 0.58;
      const m = ["pine", "leaf", "moss"][i % 3];
      const joint = [x + dx * 0.42, y + (end - y) * 0.74, z + dz * 0.42];
      foliage.line(m, [x, y, z], joint, 0.055 * h, "spray", 0.026 * h);
      foliage.line(m, joint, [x + dx, end, z + dz], 0.057 * h, "leaf", 0.018 * h);
    }
  }
  for (const x of [-6.61, -5.74, -4.92, -3.93, -3.29, 0.03, 0.86, 1.66])
    grass(x, 0.22, 11.93, 0.535 + random() * 0.482, 51);
  for (let i = 0; i < 45; i++) {
    const x = -7.42 + i * 0.214;
    if (x < -2.61 || x > -0.42) grass(x, -0.238, 12.63, 0.17 + random() * 0.22, 13);
  }
  for (const x of [-7.06, 7.087])
    for (let i = 0; i < 19; i++) {
      const z = -11.99 + i * 1.21;
      grass(x, -0.25, x < 0 && z > 4.5 && z < 6.5 ? z - 2.4 : z, 0.31 + random() * 0.285, 17);
    }
  // Keep the roofline clear in elevation. Use low planting rather than tree proxies.
  for (let j = 0; j < 37; j++) {
    const x = -7.14 + j * 0.25;
    if (x < -2.76 || x > -0.35) grass(x, -0.226, 12.765, 0.154 + 0.129 * random(), 10);
  }
}
