import { phases, introduction, study } from "./timing.js";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const dir = "../../artifacts/solace-phase5/refined/",
  url = process.env.SOLACE_URL || "http://127.0.0.1:4183/experiences/solace";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(7000);
const errors = [],
  checks = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("requestfailed", (r) => errors.push(r.url()));
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  await wait(650);
  await page.screenshot({ path: dir + name + ".png" });
  checks.push(name);
};
const click = (id) => page.locator("#" + id).click();
const progress = () => page.locator("#progress").evaluate((el) => +el.value);
const setProgress = async (n) => {
  await page.locator("#progress").evaluate((el, n) => {
    el.value = n;
    el.dispatchEvent(new Event("input"));
  }, n);
  await wait(220);
};
try {
  await page.goto(url);
  await page.locator("#loading").waitFor({ state: "hidden" });
  assert.equal(await page.locator("button").count(), 5);
  assert.equal(await page.locator("#progress").count(), 1);
  assert.equal(await page.locator("#parts,#panel,#systems,#note,#tags,#timber,#cut,#inside").count(), 0);
  assert.equal(await page.locator("#mark").evaluate((i) => i.naturalWidth), 1370);
  assert.equal(
    await page.locator("#endmark").evaluate((i) => i.src === document.getElementById("mark").src),
    true,
  );
  await page.mouse.move(450, 290);
  await click("reset");
  await wait(100);
  const initial = await page.locator("#scene").screenshot();
  await page.mouse.click(780, 200);
  assert.equal(await page.locator("button").count(), 5);
  const headings = [
    "Finished Home",
    "Roofing.",
    "Windows.",
    "Kitchens.",
    "Appliances.",
    "Precision-engineered",
  ];
  for (const n of [0, 20, 40, 60, 80, 100]) {
    await setProgress(n);
    assert.equal(await progress(), n);
    const heading = await page.locator("h1").innerText();
    assert(heading.startsWith(headings[n / 20]));
    checks.push(heading);
  }
  await click("reset");
  await wait(250);
  assert.equal(await progress(), 0);
  await page.mouse.move(680, 450);
  await page.mouse.down();
  await page.mouse.move(250, 145, { steps: 12 });
  await page.mouse.up();
  await page.mouse.wheel(0, -16000);
  await shot("orbit-min-elevation");
  assert(!(await page.locator("#scene").screenshot()).equals(initial));
  await page.mouse.down();
  await page.mouse.move(1160, 870, { steps: 12 });
  await page.mouse.up();
  await page.mouse.wheel(0, 16000);
  await shot("orbit-max-elevation");
  await click("reset");
  await click("full");
  await wait(400);
  assert(await page.evaluate(() => !!document.fullscreenElement));
  await click("full");
  await wait(400);
  await page.evaluate(() => {
    const title = document.querySelector("h1");
    window.captions = [title.textContent];
    window.intervals = [];
    let last;
    const sample = (now) => {
      const label = document.getElementById("play").title;
      if (last && label === "Pause") window.intervals.push([title.textContent, now - last]);
      last = label === "Pause" ? now : null;
      if (label !== "Replay") requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
    new MutationObserver(() => window.captions.push(title.textContent)).observe(title, { childList: true });
  });
  await click("play");
  await page.waitForFunction(() => +document.querySelector("#progress").value > 2, null, { timeout: 26000 });
  await click("play");
  await wait(150);
  const paused = await progress();
  await wait(550);
  assert.equal(await progress(), paused);
  await click("play");
  await page.waitForFunction(() => document.querySelector("#play").title === "Replay", null, {
    timeout: 125000,
  });
  assert.equal(await progress(), 0);
  const captions = await page.evaluate(() => window.captions);
  const expected = [
    ...introduction.map((cue) => cue.text),
    ...phases.slice(1, 6),
    study.title,
    ...phases.slice(6),
  ];
  assert.deepEqual(captions, expected);
  const intervals = await page.evaluate(() => window.intervals);
  const timing = expected.map((phase) => {
    const frames = intervals
      .filter((row) => row[0] === phase)
      .map((row) => row[1])
      .sort((a, b) => a - b);
    return {
      phase,
      frames: frames.length,
      median: frames[Math.floor(frames.length * 0.5)],
      p95: frames[Math.floor(frames.length * 0.95)],
      max: frames.at(-1),
    };
  });
  await writeFile(dir + "realtime.json", JSON.stringify(timing, null, 2));
  checks.push(...captions.slice(6));
  await wait(300);
  await shot("finished-film");
  assert.equal(await page.locator("#reveal").evaluate((e) => getComputedStyle(e).opacity), "1");
  assert.equal(await page.locator(".controls").evaluate((e) => getComputedStyle(e).opacity), "1");
  await wait(1100);
  assert.equal(await page.locator("#play").getAttribute("title"), "Replay");
  checks.push("Holds on photograph with controls restored");
  await click("play");
  await wait(400);
  assert.equal(await page.locator("#play").getAttribute("title"), "Pause");
  await wait(550);
  assert.equal(await page.locator("#reveal").evaluate((e) => getComputedStyle(e).opacity), "1");
  assert((await page.locator("h1").innerText()).startsWith("House Delivery"));
  checks.push("Replay starts at opening");
  await click("reset");
  await click("advantage");
  await page.waitForFunction(() => !document.querySelector("#delivery").hidden);
  await wait(4150);
  await click("play");
  await wait(300);
  assert.equal(await progress(), 100);
  const stopped = await page.locator("#delivery").screenshot();
  await wait(320);
  assert(stopped.equals(await page.locator("#delivery").screenshot()));
  await setProgress(60);
  assert(await page.locator("#delivery").isHidden());
  assert((await page.locator("h1").innerText()).startsWith("Kitchens."));
  await click("reset");
  checks.push("Pause during delivery and return to manual exploration");
  await click("advantage");
  await page.waitForFunction(() => !document.querySelector("#delivery").hidden);
  await page.waitForFunction(() => document.body.classList.contains("photograph"), null, { timeout: 68000 });
  await page.waitForFunction(() => document.querySelector("#reveal").style.opacity === "1");
  assert.equal(await page.locator(".controls").evaluate((e) => getComputedStyle(e).opacity), "0");
  await page.mouse.move(400, 480);
  await wait(900);
  assert.equal(await page.locator(".controls").evaluate((e) => getComputedStyle(e).opacity), "1");
  await page.waitForFunction(() => document.querySelector("#play").title === "Replay", null, {
    timeout: 25000,
  });
  await setProgress(40);
  await wait(600);
  assert.equal(await progress(), 40);
  assert.equal(await page.locator("#reveal").evaluate((e) => getComputedStyle(e).opacity), "0");
  assert((await page.locator("h1").innerText()).startsWith("Windows."));
  await click("reset");
  await wait(400);
  assert.equal(await progress(), 0);
  assert.equal(await page.locator("#play").getAttribute("title"), "Explore the Home");
  checks.push("Reveal, pointer wake, final slider recovery and reset");
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [820, 1180],
    [558, 327],
  ]) {
    await page.setViewportSize({ width, height });
    await setProgress(width === 320 ? 60 : width === 558 ? 0 : width === 820 ? 80 : 100);
    await shot("responsive-" + width);
    assert(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          document.querySelector("footer").getBoundingClientRect().bottom <= innerHeight,
      ),
    );
  }
  const result = { checks, errors };
  await writeFile(dir + "checks.json", JSON.stringify(result, null, 2));
  console.log(result);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
