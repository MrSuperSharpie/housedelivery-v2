import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const binary = "node_modules/@ffmpeg-installer/darwin-x64/ffmpeg";
const base = "../../artifacts/solace-phase5/refined/Solace-Phase-5-";
execFileSync(existsSync(binary) ? binary : "ffmpeg", [
  "-loglevel",
  "error",
  "-y",
  "-i",
  base + "4K.mp4",
  "-an",
  "-vf",
  "scale=1920:1080:flags=lanczos",
  "-c:v",
  "libx264",
  "-preset",
  "fast",
  "-crf",
  "16",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
  base + "1080p.mp4",
]);
