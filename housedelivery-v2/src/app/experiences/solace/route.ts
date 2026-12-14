import { readFile } from "node:fs/promises";
import path from "node:path";

// Keep the approved standalone presentation independent of the website shell.
export const dynamic = "force-static";

export async function GET() {
  const html = await readFile(
    path.join(process.cwd(), "src/lib/solace/template.html"), "utf8",
  );
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
