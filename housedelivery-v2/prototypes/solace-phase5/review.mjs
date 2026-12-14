import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";
import { strict as assert } from "node:assert";
const dir = "../../artifacts/solace-phase5/refined/";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
let page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
function listen(page) {
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e.message);
  });
  page.on("console", (m) => {
    if (m.type() !== "log") console.log(m.text().slice(0, 550));
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("requestfailed", (r) => errors.push(r.url()));
}
listen(page);
try {
  const url = "http://127.0.0.1:4183/experiences/solace";
  await page.goto(url + "?capture");
  await page.locator("#loading").waitFor({ state: "hidden" });
  console.log(
    await page.evaluate(() => {
      const gl = capture.renderer.getContext();
      return [
        gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL),
        capture.model.groups.length,
        capture.renderer.info.render,
      ];
    }),
  );
  const views = [
    ["01-home", 0],
    ["02-exterior", 0.2],
    ["03-envelope", 0.4],
    ["04-interior", 0.6],
    ["kitchen", 0.749],
    ["utility", 0.8],
    ["transition", 0.89],
    ["return", 43.33],
    ["05-frame", 0.965],
    ["06-exploded", 1],
    ["court", 0.025],
    ["front", 0, 0, 0.055],
    ["left", 0, -Math.PI / 2, 0.06],
    ["right", 0, Math.PI / 2, 0.06],
    ["rear", 0, Math.PI, 0.07],
    ["rear-angle", 0, 2.55, 0.17],
    ["elevated", 0, 0.56, 0.48],
    ["partway", 0.498],
    ["room-reveal", 0.54],
    ...[
      0, 3, 5, 6, 7.5, 17.75, 19.4, 20.8, 21.4, 28, 31, 34, 37.8, 40.5, 44.5, 46, 51.25, 52.15, 53.2, 56, 60,
      64,
    ].map((t) => ["story-" + t, t]),
    ["reassembled", 0],
    ["07-closing", 0],
    ["mobile", 0],
    ["mobile-inside", 0.6],
    ["mobile-utility", 0.8],
    ["mobile-frame", 1],
    ...[
      0, 3, 5, 6, 7.5, 17.75, 19.4, 20.8, 21.4, 28, 31, 34, 37.8, 40.5, 44.5, 46, 51.25, 52.15, 53.2, 56, 60,
      64,
    ].map((t) => ["mobile-story-" + t, t]),
    ["mobile-end", 0],
  ];
  for (const [file, ...args] of views) {
    if (process.argv.length > 2 && !process.argv.includes(file)) continue;
    if (file.startsWith("mobile") && page.viewportSize().width !== 390) {
      await page.close();
      page = await browser.newPage({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
      });
      listen(page);
      await page.goto(url + "?capture");
      await page.locator("#loading").waitFor({ state: "hidden" });
    }
    await page.evaluate(
      ({ args, file }) => {
        dispatchEvent(new Event("resize"));
        if (file.includes("story-")) {
          capture.pose(0);
          capture.film(args[0]);
        } else if (file === "return") capture.film(args[0]);
        else if (file === "reassembled") capture.film(46);
        else if (file.endsWith("closing") || file.endsWith("end")) capture.film(capture.duration);
        else capture.pose(...args);
      },
      { args, file },
    );
    await page.screenshot({ path: dir + file + ".png" });
    console.log(file);
  }
  if (process.argv.length === 2) {
    for (const [width, height] of [
      [320, 568],
      [820, 1180],
      [844, 390],
      [558, 327],
      [1024, 768],
    ]) {
      await page.setViewportSize({ width, height });
      for (const t of [3, 31, 37.8, 52.15, 56, 64]) {
        await page.evaluate((t) => {
          dispatchEvent(new Event("resize"));
          capture.film(t);
        }, t);
        await page.screenshot({ path: dir + "pathways-" + width + "-" + t + ".png" });
      }
    }
    const result = await page.evaluate(() => {
      const { model, pose, film } = capture;
      function sample(n) {
        if (n != null) pose(n);
        return model.meshes.flatMap((m) => Array.from(m.instanceMatrix.array.slice(0, m.count * 16)));
      }
      const a = sample(0);
      sample(1);
      sample(0.46);
      for (const t of [0, 5, 8.5, 11.9, 16, 19, 22, 26, 28, 31, 34, 37, 39, 41, 43, 46, 51, 53, 56, 61, 64])
        film(t);
      const b = sample(null);
      return [a.length / 16, a.length === b.length && a.every((v, i) => v === b[i])];
    });
    console.log("Assembled count, round-trip", result);
    assert(result[1]);
    await writeFile(dir + "review.json", JSON.stringify({ result, errors }));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
