import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const baseUrl = process.env.HD_QA_BASE_URL ?? "http://localhost:3157";
const browser = await chromium.launch({
  executablePath: process.env.CHROME_EXECUTABLE_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});

async function assertTier(page, tier) {
  await page.locator(`[data-selected-finish-level="${tier}"]`).waitFor();
  const levels = await page.locator("[data-option-level]").evaluateAll((options) =>
    [...new Set(options.map((option) => option.getAttribute("data-option-level")))],
  );
  assert.deepEqual(levels, [tier]);
  assert.equal(await page.locator('[data-home-category][data-category-kind]:not([data-category-kind="coordinated"])').count(), 8);
}

function projectDesignUrl(audience, variation, quantity, projectName, tier) {
  const url = new URL(`${baseUrl}/homes/mayne`);
  Object.entries({
    planner: audience,
    plannerProjectId: "HDP-QA-LOCAL",
    plannerProject: projectName,
    plannerLine: "mayne-line",
    plannerVariation: variation,
    plannerModel: "custom:mayne",
    plannerHome: "Mayne House",
    plannerDesign: `Design Group ${variation}`,
    plannerQuantity: String(quantity),
    plannerDeliveryGroup: "Active / First Build",
    plannerReturn: audience === "first-nations"
      ? "/first-nations-project-planner#planner-design-center"
      : `/project-portfolio-planner?audience=${audience}#planner-design-center`,
  }).forEach(([key, value]) => url.searchParams.set(key, value));
  if (audience !== "municipality-non-profit") url.searchParams.set("inclusionTier", tier);
  url.hash = "home-inclusions";
  return url.href;
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto(`${baseUrl}/homes/mayne#home-inclusions`);
  await page.locator("[data-finish-level-selector]").waitFor();
  assert.equal(await page.locator("[data-option-level]").count(), 0, "Mayne starts with a collection choice");
  await page.locator('[data-select-finish-level="premium"]').click();
  await assertTier(page, "premium");
  await page.locator('[data-category-state="active"] [data-confirm-category]').first().click();
  await page.waitForFunction(() => {
    const saved = localStorage.getItem("house-delivery:design-studio:v1:mayne");
    return saved && Object.values(JSON.parse(saved).inclusionSelections).some((selection) => selection?.status === "confirmed");
  });
  const premiumDraft = await page.evaluate(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne")));

  await page.locator('[data-select-finish-level="signature"]').click();
  await assertTier(page, "signature");
  await page.locator('[data-category-state="active"] [data-confirm-category]').first().click();
  await page.waitForFunction(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne")).finishLevel === "signature");
  const signatureDraft = await page.evaluate(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne")));
  assert.notDeepEqual(signatureDraft.inclusionSelections, premiumDraft.inclusionSelections);

  await page.locator('[data-select-finish-level="premium"]').click();
  await assertTier(page, "premium");
  await page.reload();
  await assertTier(page, "premium");
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne")));
  assert.deepEqual(restored.inclusionSelections, premiumDraft.inclusionSelections, "Premium choices survive a tier change and reload");
  await page.locator('[data-select-finish-level="signature"]').click();
  await assertTier(page, "signature");
  const signatureRestored = await page.evaluate(() => JSON.parse(localStorage.getItem("house-delivery:design-studio:v1:mayne")));
  assert.deepEqual(signatureRestored.inclusionSelections, signatureDraft.inclusionSelections, "Signature choices survive a tier change");

  for (let index = 0; index < 12 && await page.locator("[data-lookbook-lead-capture]").count() === 0; index++) {
    await page.locator('[data-category-state="active"] [data-confirm-category]').first().click();
  }
  await page.locator("[data-lookbook-lead-capture]").waitFor();
  assert.equal(await page.locator('[data-look-book-finish-level="signature"] [data-look-book-cover]').count(), 1);
  assert.equal(await page.locator("[data-look-book-print-page]").count() > 8, true);
  const pdf = await page.pdf({ format: "A4", printBackground: true });
  assert.ok(pdf.length > 100_000, "completed Look Book prints as a substantive PDF");

  for (const [audience, variation, quantity, tier] of [
    ["first-nations", "group-a", 6, "premium"],
    ["first-nations", "group-b", 4, "signature"],
    ["general-contractor", "gc-group", 1, "premium"],
    ["developer", "developer-group", 2, "signature"],
    ["municipality-non-profit", "municipal-group", 3, "premium"],
  ]) {
    await page.goto(projectDesignUrl(audience, variation, quantity, `QA ${audience}`, tier));
    await page.locator('[data-planner-design-context]').waitFor();
    assert.match(await page.locator('[data-planner-design-context]').innerText(), new RegExp(`${quantity} homes?`));
    await page.locator(`[data-select-finish-level="${tier}"]`).click();
    await assertTier(page, tier);
    const saved = await page.evaluate(({ variationId, tier, audience }) => JSON.parse(localStorage.getItem(`house-delivery:planner-design:v1:custom:mayne:${variationId}${audience === "municipality-non-profit" ? "" : `:${tier}`}`)), { variationId: variation, tier, audience });
    assert.equal(saved.finishLevel, tier);
  }
  const groupLevels = await page.evaluate(() => ["group-a", "group-b"].map((variation) =>
    JSON.parse(localStorage.getItem(`house-delivery:planner-design:v1:custom:mayne:${variation}:${variation === "group-a" ? "premium" : "signature"}`)).finishLevel,
  ));
  assert.deepEqual(groupLevels, ["premium", "signature"], "First Nations groups retain separate finish levels");

  for (const [route, audience] of [
    ["/first-nations-project-planner", "First Nations"],
    ["/project-portfolio-planner?audience=general-contractor", "General Contractor"],
    ["/project-portfolio-planner?audience=developer", "Developer"],
    ["/project-portfolio-planner?audience=municipality-non-profit", "Municipality"],
  ]) {
    const response = await page.goto(`${baseUrl}${route}`);
    assert.equal(response.status(), 200);
    assert.match(await page.locator("body").innerText(), new RegExp(audience, "i"));
  }

  let deliveryConfirmed = false;
  await page.route("**/api/inquiries", async (route) => {
    const payload = route.request().postDataJSON();
    assert.equal(payload.model, "mayne");
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(deliveryConfirmed ? { accepted: true, deliveryConfirmed: true } : { accepted: true }),
    });
  });
  await page.goto(`${baseUrl}/?model=mayne#reserve`);
  const form = page.locator("#reserve form");
  await form.waitFor();
  assert.equal(await form.locator('[name="model"]').inputValue(), "mayne");
  await form.locator('[name="firstName"]').fill("Test");
  await form.locator('[name="lastName"]').fill("Customer");
  await form.locator('[name="email"]').fill("test@example.invalid");
  await form.getByRole("button", { name: /Request a project review/i }).click();
  await form.getByRole("alert").waitFor();
  assert.equal(await page.getByText("Inquiry received").count(), 0, "transport-only success is not shown as receipt");
  deliveryConfirmed = true;
  await form.getByRole("button", { name: /Request a project review/i }).click();
  await page.getByText("Inquiry received").waitFor();
  assert.deepEqual(errors, []);
  console.log("Finish journeys passed: Mayne tiers, eight chapters, draft persistence, Look Book PDF, audience groups, routes, and mocked inquiry receipt gating.");
} finally {
  await browser.close();
}
