// Optional final packaging pass. Retain the actual approved H.264 packets
// up to the 40-second keyframe, without encoding either section again.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { writeFile, rename, unlink } from "node:fs/promises";
import assert from "node:assert/strict";

const local = "node_modules/@ffmpeg-installer/darwin-x64/ffmpeg";
const run = (...args) => execFileSync(existsSync(local) ? local : "ffmpeg", ["-v", "error", ...args]);
const dir = "../../artifacts/solace-phase5/";
const approved = "../solace-phase4/Solace-Phase-4-4K.mp4";
const film = "Solace-Phase-5-4K.mp4";
const list = dir + "sections.ffconcat",
  output = dir + "joined.mp4";
function packets(file) {
  const lines = run("-i", file, "-c:v", "copy", "-f", "framecrc", "-").toString().trim().split("\n");
  return {
    header: lines.filter((line) => line.startsWith("#")),
    frames: lines.filter((line) => !line.startsWith("#")),
  };
}
const a = packets(dir + approved),
  b = packets(dir + film);
assert.deepEqual(a.header, b.header);
const split = 40 * 24;
assert.equal(b.frames.length, 58 * 24);
assert(!b.frames[split].includes("F=0x0"));
await writeFile(list, `ffconcat version 1.0\nfile '${approved}'\noutpoint 40\nfile '${film}'\ninpoint 40\n`);
try {
  run(
    "-f",
    "concat",
    "-auto_convert",
    "0",
    "-safe",
    "0",
    "-i",
    list,
    "-c:v",
    "copy",
    "-movflags",
    "+faststart",
    output,
  );
  const final = packets(output);
  assert.deepEqual(final.frames, [...a.frames.slice(0, split), ...b.frames.slice(split)]);
  await rename(output, dir + film);
  console.log("Verified 960 approved frames and 432 new frames.");
} finally {
  await unlink(list);
}
