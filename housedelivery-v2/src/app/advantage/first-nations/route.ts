import { readFile } from "node:fs/promises";
import path from "node:path";

import { renderFirstNationsAdvantage } from "@/lib/advantage/first-nations";

export const dynamic = "force-static";

export async function GET() {
  const template = await readFile(
    path.join(process.cwd(), "src/lib/advantage/template.html"),
    "utf8",
  );
  return new Response(renderFirstNationsAdvantage(template), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
