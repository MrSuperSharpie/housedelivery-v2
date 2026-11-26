import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { executiveRepresentatives, renderExecutive } from "./render";

test("rendered Edgar document preserves the final approved release outside the contact action", async () => {
  const html = (await renderExecutive("edgar")).replace(
    /&amp;body=[^"]+(?=")/,
    "",
  );
  assert.equal(
    createHash("sha256").update(html).digest("hex"),
    "2ac3fa42888682a3c7216c54019a4ea37ee5953c8cb27cfbfadd8a14b95787eb",
    "The approved wording, layout, metadata or image references changed",
  );
});

test("executive variants differ only in representative contact and page URL", async () => {
  const documents: string[] = [];
  for (const key of ["edgar", "brian"] as const) {
    const contact = executiveRepresentatives[key];
    const html = await renderExecutive(key);
    assert.ok(html.includes(`<link rel="canonical" href="https://www.housedelivery.ca${contact.pathname}">`));
    assert.ok(html.includes(`<meta property="og:url" content="https://www.housedelivery.ca${contact.pathname}">`));
    assert.ok(html.includes(`${contact.label} <span>Nahanni House Delivery Inc.</span>`));
    const href = html.match(/id="project-mailto" href="([^"]+)"/)![1].replaceAll("&amp;", "&");
    const email = new URL(href);
    assert.equal(email.protocol, "mailto:");
    assert.equal(email.pathname, contact.email);
    assert.equal(email.searchParams.get("subject"), "House Delivery — Housing opportunity");
    assert.ok(email.searchParams.get("body")!.startsWith(`Hi ${contact.firstName},\n\n`));
    assert.ok(!html.includes("{{"));
    const other = executiveRepresentatives[key === "edgar" ? "brian" : "edgar"];
    assert.ok(!html.includes(other.email));
    documents.push(html
      .replaceAll(`https://www.housedelivery.ca${contact.pathname}"`, "PAGE_URL\"")
      .replaceAll(contact.label, "CONTACT_LABEL")
      .replaceAll(contact.email, "CONTACT_EMAIL")
      .replaceAll(encodeURIComponent(`Hi ${contact.firstName},`), "GREETING"));
  }
  assert.equal(documents[0], documents[1]);
});

test("approved executive styling, films and imagery retain their recorded bytes", async () => {
  const manifest: Record<string, string> = JSON.parse(await readFile(
    path.join(process.cwd(), "src/lib/executive/approved-assets.json"), "utf8",
  ));
  for (const [file, expected] of Object.entries(manifest)) {
    const bytes = await readFile(path.join(process.cwd(), "public/executive", file));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), expected, file);
  }
});
