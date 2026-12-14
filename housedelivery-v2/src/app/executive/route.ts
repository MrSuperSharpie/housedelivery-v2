import { renderExecutive } from "@/lib/executive/render";

export const dynamic = "force-static";

export async function GET() {
  return new Response(await renderExecutive("edgar"), {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
