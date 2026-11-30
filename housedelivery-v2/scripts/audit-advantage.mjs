// Optional audit dependency: @axe-core/playwright (may be installed outside this repo).
// Set ADVANTAGE_AXE_MODULE to its absolute package directory when installed separately.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
const require = createRequire(import.meta.url);
const { default: AxeBuilder } = require(process.env.ADVANTAGE_AXE_MODULE || '@axe-core/playwright');
const url = process.argv[2];
if (!url || !new URL(url).hostname.endsWith('.vercel.app')) throw new Error('Pass the exact Vercel preview URL.');
const origin = new URL(url).origin;
const token = process.env.VERCEL_OIDC_TOKEN;
if (!token) throw new Error('Use vercel env run for ephemeral preview access.');
const output = process.env.ADVANTAGE_QA_OUTPUT || '/tmp/hd-advantage-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const results = [];
try {
  for (const width of [1440, 390]) {
    const context = await browser.newContext({ viewport: { width, height: 1000 }, reducedMotion: 'reduce' });
    await context.route('**/*', route => route.continue({ headers: {
      ...route.request().headers(),
      ...(new URL(route.request().url()).origin === origin ? { 'x-vercel-trusted-oidc-idp-token': token } : {}),
    } }));
    const page = await context.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    for (const stage of ['design', 'engineering', 'parallel', 'assembly', 'completion', 'occupancy']) {
      await page.locator(`[data-stage="${stage}"]`).click();
      const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      results.push({ width, stage, violations: audit.violations.map(violation => ({
        id: violation.id, impact: violation.impact,
        nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })),
      })) });
    }
    await page.locator('[data-stage="parallel"]').click();
    await page.locator('.parallel-heading').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${output}/viewport-parallel-${width}.png` });
    await context.close();
  }
  await writeFile(`${output}/accessibility.json`, JSON.stringify(results, null, 2));
  assert.deepEqual(results.flatMap(result => result.violations), [], 'Accessibility audit violations');
  console.log(`PASS ${results.length} audits: all six stages at desktop and mobile, zero automated WCAG A/AA violations.`);
} finally { await browser.close(); }
