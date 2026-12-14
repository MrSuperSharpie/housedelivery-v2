import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";

const dir = "../../artifacts/solace-phase5/refined/";
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await page.goto("http://127.0.0.1:4183/experiences/solace?capture");
  await page.locator("#loading").waitFor({ state: "hidden" });
  const results = [];
  for (const [width, height] of [
    [1280, 720],
    [390, 844],
    [844, 390],
    [1024, 768],
  ]) {
    await page.setViewportSize({ width, height });
    const report = await page.evaluate(() => {
      const { model, camera, film, probe, duration } = capture;
      dispatchEvent(new Event("resize"));
      if (innerWidth === 1280) document.body.classList.add("recording");
      else document.body.classList.remove("recording");
      film(9);
      const v = camera.position.clone();
      const rows = [];
      const limits = { side: [0, 0], head: [999, 0], foot: [999, 0] };
      const top = document.querySelector("#mark").getBoundingClientRect().bottom;
      const bottom = document.querySelector("#caption").getBoundingClientRect().top;
      const rates = {};
      for (const hz of [24, 60, 120]) {
        let peak = 0,
          angular = 0,
          previous;
        for (let i = 0; i <= duration * hz; i++) {
          const t = i / hz;
          const progress = probe(t);
          const pos = camera.position.toArray();
          const rot = camera.quaternion.toArray();
          const origin = v.set(0, 0, 0).project(camera);
          const x = (origin.x * innerWidth) / 2,
            y = (-origin.y * innerHeight) / 2;
          if (previous) {
            peak = Math.max(peak, Math.hypot(x - previous.x, y - previous.y));
            angular = Math.max(angular, camera.quaternion.angleTo(previous.q));
          }
          previous = { x, y, q: camera.quaternion.clone() };
          if (hz !== 24) continue;
          const { visible } = model.layout(progress, innerWidth / innerHeight < 0.86, t >= 42);
          const kitchen = visible.find((g) => g.lane === "kitchen");
          rows.push([
            t,
            progress,
            ...pos,
            ...rot,
            camera.fov,
            x,
            y,
            ...kitchen.offset.toArray(),
            kitchen.scale,
          ]);
          if (t < 8.5 || t > 48 || (t > 27 && t < 41.5)) continue;
          for (const g of visible) {
            if (g.opacity < 0.03) continue;
            const { min, max } = g.bounds;
            for (let j = 0; j < 8; j++) {
              v.set(j & 1 ? max.x : min.x, j & 2 ? max.y : min.y, j & 4 ? max.z : min.z)
                .multiplyScalar(g.scale)
                .add(g.offset)
                .project(camera);
              const py = ((1 - v.y) * innerHeight) / 2;
              if (Math.abs(v.x) > limits.side[0]) limits.side = [Math.abs(v.x), t];
              if (py - top < limits.head[0]) limits.head = [py - top, t];
              if (bottom - py < limits.foot[0]) limits.foot = [bottom - py, t];
            }
          }
        }
        rates[hz] = { peak, angular };
      }
      const changes = [
        [8.5, 16.5],
        [16.5, 20.5],
        [20.5, 23.5],
        [23.5, 26.5],
        [42, 46],
      ].map(([start, end]) => {
        let maxStep = 0,
          maxAcceleration = 0,
          signChanges = 0,
          last = 0;
        for (let i = start * 24 + 1; i <= end * 24; i++) {
          const a = rows[i],
            b = rows[i - 1],
            c = rows[i - 2];
          const dx = a[10] - b[10];
          if (Math.abs(dx) > 0.00001) {
            if (dx * last < 0) signChanges++;
            last = dx;
          }
          maxStep = Math.max(maxStep, Math.hypot(dx, a[11] - b[11]));
          maxAcceleration = Math.max(
            maxAcceleration,
            Math.hypot(...[10, 11].map((j) => a[j] - 2 * b[j] + c[j])),
          );
        }
        return { start, end, maxStep, maxAcceleration, signChanges };
      });
      return { rows, rates, limits, changes };
    });
    const { rows, ...details } = report;
    console.log(width, JSON.stringify(details));
    if (width === 1280)
      await writeFile(
        dir + "camera.csv",
        "seconds,assembly,x,y,z,qx,qy,qz,qw,fov,originX,originY,kitchenX,kitchenY,kitchenZ,kitchenScale\n" +
          rows.map((r) => r.map((n) => n.toFixed(6)).join(",")).join("\n"),
      );
    results.push({ width, height, ...details });
  }
  await writeFile(dir + "motion.json", JSON.stringify(results, null, 2));
  for (const result of results) {
    assert(result.limits.side[0] < 1);
    assert(result.changes.slice(1, 3).every((zone) => zone.signChanges === 0));
  }
} finally {
  await browser.close();
}
