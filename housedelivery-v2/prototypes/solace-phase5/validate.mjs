import { storyTime, ending } from "./timing.js";
import { sequence } from "./logistics.js";
import { chromium } from "playwright-core";

import { readFile, writeFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
const dir = "../../artifacts/solace-phase5/refined/";
const browser = await chromium.launch({ channel: "chrome", args: ["--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const issues = [];
const dependency = {};
for (let i = 0; i < ending.end * 24; i++) {
  const t = i / 24,
    cue = sequence(storyTime(t));
  for (const key of ["slab", "join", "erect"]) if (cue[key] === 1) dependency[key + "Ready"] ??= t;
  if (cue.erect > 0) {
    assert.equal(cue.slab, 1);
    assert.equal(cue.join, 1);
    dependency.erectionStart ??= t;
  }
  cue.dispatch.forEach((f, k) => {
    if (f > 0) dependency["shipment" + (k + 1)] ??= t;
  });
}
assert(dependency.slabReady < dependency.erectionStart);
assert(dependency.shipment1 < dependency.shipment2 && dependency.shipment2 < dependency.shipment3);
page.on("pageerror", (e) => issues.push(e.message));
page.on("request", (req) => {
  if (req.url().startsWith("http")) issues.push(req.url());
});
try {
  const url = new URL("../../artifacts/solace-phase5/refined/Solace-Phase-5.html", import.meta.url);
  await page.goto(url.href);
  await page.locator("#loading").waitFor({ state: "hidden" });
  assert.equal(
    await page.locator("#exterior").evaluate((i) => i.src.split(",")[1]),
    (await readFile("solace-1a.png")).toString("base64"),
  );
  const embedded = await page.locator("#mark").evaluate((i) => i.src.split(",")[1]);
  assert.equal(embedded, (await readFile("house-delivery-logo-tan.png")).toString("base64"));
  await page.locator("#progress").focus();
  await page.keyboard.press("End");
  await page.getByRole("heading", { name: "Precision-engineered structural framing." }).waitFor();
  await page.goto(url.href + "?capture");
  await page.locator("#loading").waitFor({ state: "hidden" });
  const results = await page.evaluate(() => {
    const { pose, model, camera } = capture;
    const counts = [];
    let limit = 0;
    for (let i = 0; i <= 100; i++) {
      pose(i / 100);
      if (i === 0 || i === 100) counts.push(model.meshes.reduce((s, m) => s + m.count, 0));
      for (const g of capture.visible) {
        if (g.system === "foundation" && g.offset.length() !== 0) throw Error("Foundation moved");
        for (let j = 0; j < 8; j++) {
          const v = g.bounds.min.clone();
          for (const [bit, key] of [
            [1, "x"],
            [2, "y"],
            [4, "z"],
          ])
            if (j & bit) v[key] = g.bounds.max[key];
          v.multiplyScalar(g.scale).add(g.offset).project(camera);
          limit = Math.max(limit, Math.abs(v.x), Math.abs(v.y));
        }
      }
    }
    return { counts, limit };
  });
  console.log(results);
  assert(results.limit <= 1, "Projected group bounds exceeded viewport");
  const additional = [];
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [1280, 720],
    [1024, 768],
    [558, 327],
    [820, 1180],
  ]) {
    await page.setViewportSize({ width, height });
    const bounds = await page.evaluate(() => {
      dispatchEvent(new Event("resize"));
      const { pose, camera } = capture;
      let limit = 0,
        clearance = Infinity;
      for (const fraction of [0, 0.2, 0.4, 0.53, 0.6, 0.8, 1]) {
        for (const a of [null, 0, 1.57, -0.53, 3.142]) {
          pose(fraction, a, a === 0 ? 0.05 : 0.69, 1.072);
          const logo = document.querySelector("#mark").getBoundingClientRect().bottom;
          const top = document.querySelector("#caption").getBoundingClientRect().top;
          for (const g of capture.visible) {
            if (g.system === "services" || g.variant === "timber") throw Error("Excluded geometry");
            if (g.opacity < 0.001) continue;
            for (let i = 0; i < 8; i++) {
              const v = g.bounds.min.clone(),
                hi = g.bounds.max;
              if (i & 1) v.x = hi.x;
              if (i & 2) v.y = hi.y;
              if (i & 4) v.z = hi.z;
              v.multiplyScalar(g.scale).add(g.offset).project(camera);
              limit = Math.max(limit, Math.abs(v.x), Math.abs(v.y));
              const y = ((1 - v.y) * innerHeight) / 2;
              clearance = Math.min(clearance, top - y, y - logo);
            }
          }
        }
      }
      return { limit, clearance };
    });
    console.log(width, bounds);
    additional.push({ width, height, ...bounds });
    assert(bounds.limit <= 1 && bounds.clearance >= 0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url.href);
  await page.locator("#loading").waitFor({ state: "hidden" });
  assert.equal(
    await page.locator("#exterior").evaluate((i) => i.src.split(",")[1]),
    (await readFile("solace-1a.webp")).toString("base64"),
  );
  assert.deepEqual(issues, []);
  await writeFile(
    dir + "verification.json",
    JSON.stringify({ dependency, results, additional, issues }, null, 2),
  );
} finally {
  await browser.close();
}
