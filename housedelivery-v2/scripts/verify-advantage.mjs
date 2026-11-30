import assert from 'node:assert/strict';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const url = process.argv[2];
if (!url || !new URL(url).hostname.endsWith('.vercel.app')) throw new Error('Pass the exact Vercel preview URL. Localhost is intentionally unsupported.');
const origin = new URL(url).origin;
const token = process.env.VERCEL_OIDC_TOKEN;
if (!token) throw new Error('Run through vercel env run to provide ephemeral authenticated preview access.');
const output = process.env.ADVANTAGE_QA_OUTPUT || '/tmp/hd-advantage-qa';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const results = [];
const stages = ['design', 'engineering', 'parallel', 'assembly', 'completion', 'occupancy'];
async function context(options = {}) {
  const ctx = await browser.newContext(options);
  // Never forward the authentication header to another origin.
  await ctx.route('**/*', async route => {
    const request = route.request();
    await route.continue({ headers: {
      ...request.headers(),
      ...(new URL(request.url()).origin === origin ? { 'x-vercel-trusted-oidc-idp-token': token } : {}),
    } });
  });
  return ctx;
}
async function loadedImages(page) {
  await page.locator('img:visible').evaluateAll(images => Promise.all(images.map(image => {
    // Explicitly request off-screen lazy images for asset verification.
    image.loading = 'eager';
    return image.decode().catch(() => {});
  })));
  assert.deepEqual(await page.locator('img:visible').evaluateAll(images => images.filter(image => !image.complete || !image.naturalWidth).map(image => new URL(image.src).pathname)), []);
}
try {
  for (const [width, height] of [[1440,1000],[1920,1080],[768,1024],[390,844],[320,740],[844,390]]) {
    const ctx = await context({ viewport: { width, height } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    const response = await page.goto(url, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200, 'Authenticated preview request');
    assert.equal(await page.locator('h1').count(), 1);
    assert.match(await page.locator('h1').innerText(), /Intelligently delivered/);
    assert.match(response.headers()['x-robots-tag'], /noindex/);
    assert.ok(await page.locator('#parallel').isVisible());
    await loadedImages(page);
    await page.screenshot({ path: `${output}/hero-${width}.png` });
    await page.locator('#journey').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await loadedImages(page);
    await page.locator('#journey').screenshot({ path: `${output}/parallel-${width}.png` });
    for (const [index, stage] of stages.entries()) {
      await page.locator(`[data-stage="${stage}"]`).click();
      assert.equal(await page.locator(`[data-stage="${stage}"]`).getAttribute('aria-current'), 'step');
      assert.equal(await page.locator('.chapter:visible').count(), 1);
      assert.ok(await page.locator(`#${stage}`).isVisible());
      assert.equal(await page.locator('#stage-position').innerText(), `0${index + 1} / 06`);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `${width}: overflow in ${stage}`);
      if (stage !== 'parallel') {
        await page.locator(`#${stage} summary`).click();
        assert.ok(await page.locator(`#${stage} details`).getAttribute('open') !== null);
        await page.locator(`#${stage} summary`).click();
      }
      await loadedImages(page);
    }
    await page.locator('#next-stage').click();
    assert.ok(await page.locator('#design').isVisible());
    assert.ok(await page.locator('#previous-stage').isDisabled());
    await page.locator('#next-stage').click();
    assert.ok(await page.locator('#engineering').isVisible());
    await page.locator('#previous-stage').click();
    assert.ok(await page.locator('#design').isVisible());
    await page.locator('[data-stage="parallel"]').click();
    for (const name of ['structure', 'inclusions', 'site']) {
      await page.locator(`[data-stream="${name}"]`).click();
      assert.equal(await page.locator(`[data-stream="${name}"]`).getAttribute('aria-pressed'), 'true');
      assert.equal(await page.locator('.stream-detail:visible').count(), 1);
      assert.ok(await page.locator(`#${name}-detail`).isVisible());
    }
    await page.waitForTimeout(3700);
    await page.locator('#replay').click();
    await page.waitForTimeout(200);
    await page.locator('#replay').click();
    assert.equal(await page.locator('#replay').innerText(), 'Resume coordination');
    assert.equal(await page.locator('.progress-track>span').first().evaluate(el => getComputedStyle(el).animationPlayState), 'paused');
    await page.locator('#replay').click();
    await page.waitForTimeout(3900);
    assert.equal(await page.locator('#replay').innerText(), 'Replay coordination');
    for (const count of [1,20,50,100,500]) {
      await page.locator(`[data-scale="${count}"]`).click();
      assert.equal(await page.locator('#scale-art g').count(), count);
      assert.equal(await page.locator(`[data-scale="${count}"]`).getAttribute('aria-pressed'), 'true');
    }
    await page.locator('[data-scale="20"]').click();
    await page.locator('.footer').scrollIntoViewIfNeeded();
    await loadedImages(page);
    const contact = await page.locator('.button-primary').getAttribute('href');
    assert.ok(contact.startsWith('mailto:edavis@housedelivery.ca?'));
    assert.match(decodeURIComponent(contact), /Approximate number of homes/);
    assert.deepEqual(errors, [], `${width}: browser errors`);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    await page.screenshot({ path: `${output}/full-${width}.png`, fullPage: true });
    results.push(`PASS ${width}×${height}: six stages, previous/next/restart, three workstreams, pause/resume/replay, disclosures, five scales, images, contact, no overflow or browser errors`);
    console.log(results.at(-1));
    await ctx.close();
  }
  const reducedContext = await context({ viewport: {width:390,height:844}, reducedMotion:'reduce' });
  const reduced = await reducedContext.newPage();
  await reduced.goto(`${url}#parallel`, {waitUntil:'networkidle'});
  assert.ok(await reduced.locator('#parallel').isVisible());
  assert.equal(await reduced.locator('.progress-track>span').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  assert.ok(await reduced.locator('#replay').isHidden());
  await reduced.locator('[data-stage="assembly"]').click();
  assert.ok(await reduced.locator('#assembly').isVisible());
  await reduced.screenshot({path:`${output}/reduced-motion.png`,fullPage:true});
  await reducedContext.close();
  results.push('PASS reduced motion: static connections, no transitions, six-stage navigation available');

  const nojsContext = await context({javaScriptEnabled:false, viewport:{width:390,height:844}});
  const nojs = await nojsContext.newPage();
  await nojs.goto(url,{waitUntil:'networkidle'});
  assert.equal(await nojs.locator('.chapter:visible').count(),6);
  assert.equal(await nojs.locator('.stream-detail:visible').count(),3);
  assert.equal(await nojs.locator('#scale-art g').count(),20);
  assert.ok(await nojs.locator('.scale-controls').isHidden());
  await nojs.locator('[data-stage="assembly"]').click();
  await nojs.locator('#assembly summary').click();
  assert.ok(await nojs.locator('#assembly details').getAttribute('open') !== null);
  assert.equal(await nojs.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await nojs.screenshot({path:`${output}/no-javascript.png`});
  await nojsContext.close();
  results.push('PASS no JavaScript: all six stages and three workstreams readable, native disclosures, anchor navigation, static scale study and contact');

  const keyboardContext = await context({viewport:{width:1440,height:1000}});
  const page = await keyboardContext.newPage();await page.goto(url,{waitUntil:'networkidle'});
  await page.keyboard.press('Tab');assert.equal(await page.locator(':focus').innerText(),'Skip to the delivery journey');
  await page.keyboard.press('Enter');assert.equal(await page.locator(':focus').getAttribute('id'),'journey');
  await page.locator('[data-stage="engineering"]').focus();await page.keyboard.press('Enter');
  assert.ok(await page.locator('#engineering').isVisible());
  await page.locator('#next-stage').focus();await page.keyboard.press('Enter');
  assert.equal(await page.locator(':focus').getAttribute('data-stage'),'parallel');
  await page.locator('[data-stream="inclusions"]').focus();await page.keyboard.press('Space');
  assert.ok(await page.locator('#inclusions-detail').isVisible());
  await page.locator('[data-scale="50"]').focus();await page.keyboard.press('Space');
  assert.equal(await page.locator('#scale-number').innerText(),'50');
  await keyboardContext.close();
  results.push('PASS keyboard: skip link, chapter activation, persistent focus, workstreams and scale controls');

  const deepContext = await context();const deep=await deepContext.newPage();
  await deep.goto(`${url}#completion`,{waitUntil:'networkidle'});
  assert.ok(await deep.locator('#completion').isVisible());
  await deep.reload({waitUntil:'networkidle'});assert.ok(await deep.locator('#completion').isVisible());
  await deepContext.close();results.push('PASS direct links: selected chapter survives reload');

  const routeHtml = await readFile(new URL('../.next/server/app/advantage.body',import.meta.url),'utf8');
  const template = await readFile(new URL('../src/lib/advantage/template.html',import.meta.url),'utf8');
  assert.equal(routeHtml,template);results.push('PASS preview HTML exactly matches the prerendered Next.js /advantage route');
  await writeFile(`${output}/results.txt`,results.join('\n')+'\n');
  console.log(results.slice(-5).join('\n'));
} finally { await browser.close(); }
