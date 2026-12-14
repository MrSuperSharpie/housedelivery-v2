import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright-core";

const base = process.env.HD_PRINT_QA_BASE_URL ?? "http://localhost:3167";
assert.ok(/^http:\/\/(?:localhost|127\.0\.0\.1):\d+$/.test(base), "This browser check runs only against a local site.");
const output = process.env.HD_PRINT_QA_OUTPUT ?? "/private/tmp/hd-lookbook-print-qa";
// Point these IDs at two isolated saved Mayne fixtures; this check blocks every POST.
const savedIds = {
  premium: process.env.HD_PRINT_QA_PREMIUM_ID ?? "11111111-1111-4111-8111-111111111111",
  signature: process.env.HD_PRINT_QA_SIGNATURE_ID ?? "22222222-2222-4222-8222-222222222222",
};

await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXECUTABLE_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

async function preparePage(context) {
  await context.route("**/*", (route) => route.request().method() === "POST" ? route.abort() : route.continue());
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__printChecks = [];
    window.print = () => {
      const images = [...document.querySelectorAll("[data-look-book-print-page] img")];
      window.__printChecks.push({
        imageCount: images.length,
        complete: images.every((image) => image.complete && image.naturalWidth > 0),
        scrollY,
        coverTop: document.querySelector("#home-look-book-content")?.getBoundingClientRect().top,
      });
    };
  });
  return page;
}

async function checkDownload(page, button, label, savePdf, requireIncomplete = false) {
  const before = await page.locator("[data-look-book-print-page] img").evaluateAll((images) => ({
    total: images.length,
    incomplete: images.filter((image) => !image.complete || image.naturalWidth === 0).length,
  }));
  assert.ok(before.total >= 8, `${label}: selected images are present`);
  if (requireIncomplete) {
    assert.ok(before.incomplete > 0, `${label}: this check starts before all images have loaded`);
  }
  await button.evaluate((element) => element.click());
  await page.waitForFunction(() => window.__printChecks.length === 1, undefined, { timeout: 70_000 });
  const printed = await page.evaluate(() => window.__printChecks[0]);
  assert.equal(printed.complete, true, `${label}: print starts only after every image has decoded`);
  assert.equal(printed.imageCount, before.total, `${label}: no selected images were omitted`);
  if (savePdf) {
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", printBackground: true, preferCSSPageSize: true, margin: { top: 0, right: 0, bottom: 0, left: 0 } });
    assert.ok(pdf.length > 100_000, `${label}: generated PDF contains images`);
    await writeFile(`${output}/${label}.pdf`, pdf);
  }
  return { ...before, printed };
}

try {
  const results = [];
  for (const tier of ["premium", "signature"]) {
    const savedContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const saved = await preparePage(savedContext);
    const response = await saved.goto(`${base}/lookbook/${savedIds[tier]}`, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200);
    await saved.locator("[data-lookbook-saved-actions]").waitFor();
    assert.equal(await saved.locator(`#home-look-book[data-look-book-finish-level="${tier}"]`).count(), 1);
    const savedResult = await checkDownload(saved, saved.locator('[data-lookbook-saved-actions] button').filter({ hasText: "Download PDF" }), `mayne-${tier}-saved`, true, true);
    assert.ok(savedResult.printed.scrollY < 1500, `${tier}: downloaded near the top without scrolling through the Look Book`);
    results.push({ tier, view: "saved", ...savedResult });
    await savedContext.close();

    const freshContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
    const fresh = await preparePage(freshContext);
    await fresh.goto(`${base}/homes/mayne?inclusionTier=${tier}`, { waitUntil: "domcontentloaded" });
    for (let step = 0; step < 12 && await fresh.locator("[data-lookbook-lead-capture]").count() === 0; step++) {
      await fresh.locator('[data-category-state="active"] [data-confirm-category]').first().click();
    }
    await fresh.locator('#home-look-book[data-look-book-personalized="true"]').waitFor();
    await fresh.waitForFunction(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne") ?? "null")?.reviewStatus === "ready-for-review");
    await fresh.reload({ waitUntil: "domcontentloaded" });
    await fresh.locator('#home-look-book[data-look-book-personalized="true"]').waitFor();
    await fresh.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      document.querySelector("#home-look-book-content").scrollIntoView({ block: "start" });
    });
    const freshResult = await checkDownload(fresh, fresh.getByRole("button", { name: "Download My Look Book" }).last(), `mayne-${tier}-unsaved`, false, true);
    assert.ok(Math.abs(freshResult.printed.coverTop) < 150, `${tier}: unsaved download starts at the Look Book cover`);
    results.push({ tier, view: "unsaved", ...freshResult });
    await freshContext.close();
  }

  const automaticContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const automaticPage = await preparePage(automaticContext);
  await automaticPage.goto(`${base}/lookbook/${savedIds.premium}?download=1`, { waitUntil: "domcontentloaded" });
  await automaticPage.waitForFunction(() => window.__printChecks.length === 1, undefined, { timeout: 70_000 });
  assert.equal(await automaticPage.evaluate(() => window.__printChecks[0].complete), true, "automatic saved Look Book printing waits for images");
  await automaticContext.close();

  const failureContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const failurePage = await preparePage(failureContext);
  await failurePage.goto(`${base}/lookbook/${savedIds.premium}`, { waitUntil: "domcontentloaded" });
  await failurePage.locator("[data-lookbook-saved-actions]").waitFor();
  await failurePage.locator("[data-look-book-print-page] img").first().evaluate((image) => {
    image.removeAttribute("srcset");
    image.src = "data:image/png;base64,not-an-image";
  });
  await failurePage.locator('[data-lookbook-saved-actions] button').filter({ hasText: "Download PDF" }).click();
  await failurePage.locator('[data-lookbook-saved-actions] [role="alert"]').waitFor();
  assert.equal(await failurePage.evaluate(() => window.__printChecks.length), 0, "a failed image never produces an incomplete PDF");
  await failureContext.close();
  console.log(JSON.stringify({ passed: true, results, automaticPrintComplete: true, failedImageBlocked: true, customerInquiriesSent: 0 }, null, 2));
} finally {
  await browser.close();
}
