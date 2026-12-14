import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Materialize the supplied MP3 at build time with environment-specific keys.
// The repository contains AES-256-GCM ciphertext (nonce, payload, tag).
export const dynamic = "force-static";

export async function GET() {
  const production = process.env.VERCEL_ENV === "production";
  const preview = process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "feature/solace-first-light-soundtrack";
  const key = production
    ? process.env.SOLACE_FIRST_LIGHT_PRODUCTION_KEY
    : preview ? process.env.SOLACE_FIRST_LIGHT_PREVIEW_KEY : undefined;
  if (production && !key) throw new Error("Missing Solace production audio key");
  if (!key) return new Response(null, { status: 404 });
  const file = production ? "first-light.production.mp3.enc" : "first-light.mp3.enc";
  const data = await readFile(path.join(process.cwd(), "src/lib/solace/audio", file));
  const cipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "base64"),
    data.subarray(0, 12),
  );
  cipher.setAuthTag(data.subarray(-16));
  const audio = Buffer.concat([
    cipher.update(data.subarray(12, -16)),
    cipher.final(),
  ]);
  return new Response(new Uint8Array(audio), {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow, noarchive",
    },
  });
}
