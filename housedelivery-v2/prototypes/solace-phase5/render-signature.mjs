import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { pathToFileURL } from "node:url";
import { mkdir, access } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { duration } from "./timing.js";
// Run from this directory. Keep the approved offline HTML independent of UI changes.
const { OUT, APPROVED_HTML, FF = "ffmpeg" } = process.env;
assert(OUT && APPROVED_HTML, "Set OUT and APPROVED_HTML to absolute paths");
await mkdir(OUT, { recursive: true });
await access(APPROVED_HTML);
const scale = process.argv.includes("--hd") ? 1 : 2;
const fps = 60,
  frames = Math.round(duration * fps);
const film = "House-Delivery-Experience";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 2,
  offline: true,
});
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e);
});
try {
  await page.goto(pathToFileURL(APPROVED_HTML).href + "?capture");
  await page.locator("#loading").waitFor({ state: "hidden", timeout: 60000 });
  const cdp = await page.context().newCDPSession(page);
  const info = await page.evaluate(async () => {
    document.body.classList.add("recording");
    // The approved offline cutaway measures the top of the slider. Keep its
    // anchor on the disclosure when controls are removed from the frame.
    const controls = document.querySelector(".controls");
    const disclosure = document.querySelector("small");
    controls.getBoundingClientRect = () => disclosure.getBoundingClientRect();
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
    dispatchEvent(new Event("resize"));
    capture.film(0);
    return [
      capture.duration,
      capture.cues,
      document.querySelector("#scene").width,
      document.querySelector(".controls").offsetHeight,
      document.querySelector("#sound").offsetHeight,
    ];
  });
  console.log("Film", info, frames);
  assert.equal(info[0], duration);
  assert.equal(info[2], 3840);
  assert.equal(info[3] + info[4], 0);
  const draw = (t) =>
    page.evaluate((t) => {
      capture.film(t);
      if (document.querySelector("#scene").getContext("webgl2").isContextLost()) throw Error("WebGL lost");
    }, t);
  const snap = async (format = "jpeg") =>
    Buffer.from(
      (
        await cdp.send("Page.captureScreenshot", {
          format,
          ...(format === "jpeg" ? { quality: 98 } : {}),
          fromSurface: true,
          optimizeForSpeed: true,
          clip: { x: 0, y: 0, width: 1920, height: 1080, scale },
        })
      ).data,
      "base64",
    );
  {
    const file = OUT + "/" + film + (scale === 2 ? "-4K-Master.mp4" : "-1080p.mp4");
    const ff = spawn(
      FF,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        String(fps),
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-i",
        "../../artifacts/solace-cinematic-edition/master/solace.m4a",
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-c:a",
        "copy",
        "-vf",
        "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p",
        "-c:v",
        "libx264",
        "-threads",
        "6",
        "-preset",
        "veryfast",
        "-crf",
        "15",
        "-profile:v",
        "high",
        "-level:v",
        "5.2",
        "-g",
        "120",
        "-colorspace",
        "bt709",
        "-color_primaries",
        "bt709",
        "-color_trc",
        "bt709",
        "-metadata",
        "title=THE HOUSE DELIVERY EXPERIENCE",
        "-metadata",
        "comment=The Future of Homebuilding.",
        "-movflags",
        "+faststart",
        "-n",
        file,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    ff.stdin.on("error", (error) => {
      if (error.code !== "EPIPE") throw error;
    });
    const done = once(ff, "close");
    const start = Date.now();
    for (let i = 0; i < frames; i++) {
      await draw(i / fps);
      const frame = await snap();
      // Reject a compositor fallback to CSS pixels before feeding the encoder.
      let marker = 2;
      while (marker < frame.length && frame[marker + 1] !== 0xc0 && frame[marker + 1] !== 0xc2) {
        assert.equal(frame[marker], 255);
        marker += 2 + frame.readUInt16BE(marker + 2);
      }
      assert.equal(frame.readUInt16BE(marker + 5), 1080 * scale);
      assert.equal(frame.readUInt16BE(marker + 7), 1920 * scale);
      if (errors.length) throw Error(errors.join(" "));
      if (!ff.stdin.write(frame)) await once(ff.stdin, "drain");
      if (i % 120 === 0) console.log(i, frame.length, ((Date.now() - start) / 1000).toFixed(1), "s");
    }
    ff.stdin.end();
    assert.equal((await done)[0], 0);
    console.log("Complete", frames);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

if (scale === 1) {
  const root = OUT + "/" + film;
  const encode = (args) => execFileSync(FF, ["-loglevel", "error", "-n", ...args], { stdio: "inherit" });
  encode([
    "-i",
    root + "-1080p.mp4",
    "-vf",
    "select=not(mod(n\\,2)),setpts=N/(30*TB)",
    "-r",
    "30",
    "-c:v",
    "libx264",
    "-preset",
    "fast",
    "-crf",
    "18",
    "-maxrate",
    "7M",
    "-bufsize",
    "12M",
    "-g",
    "60",
    "-pix_fmt",
    "yuv420p",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    root + "-Web.mp4",
  ]);
  encode(["-i", root + "-Web.mp4", "-an", "-c:v", "copy", "-movflags", "+faststart", root + "-Silent.mp4"]);
}
