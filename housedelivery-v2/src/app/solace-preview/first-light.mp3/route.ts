import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Materialize the supplied MP3 only in this protected evaluation build.
// The repository contains AES-256-GCM ciphertext (nonce, payload, tag).
export const dynamic = "force-static";

export async function GET() {
  const key = process.env.SOLACE_FIRST_LIGHT_PREVIEW_KEY;
  if (
    !key ||
    process.env.VERCEL_ENV !== "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF !== "feature/solace-first-light-soundtrack"
  ) {
    return new Response(null, { status: 404 });
  }
  const data = await readFile(
    path.join(process.cwd(), "src/lib/solace/audio/first-light.mp3.enc"),
  );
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
