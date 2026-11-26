import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';
const baseUrl = process.env.EXECUTIVE_QA_URL || 'http://127.0.0.1:3212/executive/';
const contactEmail = baseUrl.includes('/brian') ? 'bfong@housedelivery.ca' : 'edavis@housedelivery.ca';
const output = process.env.EXECUTIVE_QA_OUTPUT || '/tmp/hd-executive-final-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const results=[];
try {
  for(const [width,height] of [[1440,1000],[1920,1080],[768,1024],[390,844],[320,740],[667,375]]) {
    const page=await browser.newPage({viewport:{width,height}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    assert.equal((await page.goto(baseUrl,{waitUntil:'networkidle'})).status(),200);
    assert.equal(await page.locator('h1').count(),1);
    assert.match(await page.locator('h1').innerText(),/we’re already/);
    assert.ok(await page.locator('h1').isVisible());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${width}: overflow`);
    const film = page.locator('#hero-film');
    await page.waitForFunction(() => document.querySelector('#hero-film').currentTime > 0.2);
    const media = await film.evaluate(({paused, muted, loop, playsInline, currentSrc}) => ({paused, muted, loop, playsInline, currentSrc}));
    assert.equal(media.paused, false);
    assert.ok(media.muted && media.loop && media.playsInline);
    assert.ok(media.currentSrc.endsWith(width <= 700 ? '-mobile.mp4' : '-desktop.mp4'));
    assert.ok(await film.evaluate(video => video.duration >= 8.5 && video.duration < 9));
    await page.screenshot({path:`${output}/hero-${width}.png`});
    await page.getByRole('button',{name:'Pause film'}).click();
    assert.equal(await film.evaluate(video => video.paused), true);
    if (width === 1440 || width === 390) {
      await film.evaluate(video => new Promise(resolve => {
        video.addEventListener('seeked', resolve, {once:true});
        video.currentTime = video.duration - .24;
      }));
    }
    await page.getByRole('button',{name:'Play film'}).click();
    await page.waitForFunction(() => !document.querySelector('#hero-film').paused);
    if (width === 1440 || width === 390) {
      await page.waitForFunction(() => {
        const video = document.querySelector('#hero-film');
        return video.currentTime > .1 && video.currentTime < 1 && !video.paused;
      });
    }
    await page.locator('#the-advantage').screenshot({path:`${output}/metrics-${width}.png`});
    await page.locator('#delivery-model').scrollIntoViewIfNeeded();
    for(let i=0;i<4;i++) {
      const button=page.locator(`[data-phase-button="${i}"]`);
      await button.click();
      assert.equal(await button.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.model-stage').getAttribute('data-phase'),String(i));
      assert.ok((await page.locator('#stage-description').innerText()).length>100);
      const illustration = page.locator('#architecture-model svg');
      assert.ok(await illustration.isVisible());
      await page.waitForFunction(stage => [...document.querySelectorAll('[data-stage-illustration]')].every(diagram => {
        const isActive = Number(diagram.dataset.stageIllustration) === stage;
        return Number(getComputedStyle(diagram).opacity) === (isActive ? 1 : 0);
      }), i);
      assert.equal(await page.locator('#delivery-model img, #delivery-model svg image').count(), 0);
      assert.ok(await page.evaluate(() => {
        const visualBottom = document.querySelector('.model-caption').getBoundingClientRect().bottom;
        const controlsTop = document.querySelector('.phase-controls').getBoundingClientRect().top;
        return visualBottom <= controlsTop;
      }), `Stage ${i + 1} overlaps controls at ${width}px`);
      if (width === 1440 || width === 390) {
        await page.evaluate(() => {
          const section = document.querySelector('.delivery-section');
          scrollTo({top:section.offsetTop + 25,behavior:'instant'});
        });
        await page.waitForTimeout(1300);
        await page.screenshot({path:`${output}/phase-${i}-${width}.png`});
      }
    }
    await page.getByRole('button',{name:'In parallel',exact:true}).click();
    await page.waitForTimeout(1300);
    await page.screenshot({path:`${output}/model-${width}.png`});
    // Manual selection remains stable while the reader scrolls.
    await page.evaluate(()=>scrollBy(0,100));await page.waitForTimeout(100);
    assert.equal(await page.locator('.model-stage').getAttribute('data-phase'),'1');
    if (await page.locator('#resume-scroll').isVisible()) await page.locator('#resume-scroll').click();
    assert.ok(await page.locator('#resume-scroll').isHidden());
    for(const count of [1,20,50,100,500]) {
      await page.locator(`[data-homes="${count}"]`).click();
      assert.equal(await page.locator('#community-homes use').count(),count);
      assert.equal(await page.locator(`[data-homes="${count}"]`).getAttribute('aria-pressed'),'true');
    }
    await page.locator('[data-homes="50"]').click();
    const duplex = page.getByRole('img',{name:/BC Duplex concept/});
    await duplex.evaluate(image => image.decode());
    assert.match(await duplex.evaluate(image => image.currentSrc), /bc-duplex(?:-small)?\.webp$/);
    await page.waitForTimeout(1100);
    await page.screenshot({path:`${output}/scale-${width}.png`});
    await page.getByText('Explore coordination, timing and responsibilities',{exact:false}).click();
    assert.ok(await page.getByRole('heading',{name:'Canadian construction and completion'}).isVisible());
    const inclusion = page.getByRole('link',{name:/Explore the Inclusion Library/});
    assert.equal(await inclusion.getAttribute('href'),'https://www.housedelivery.ca/inclusions');
    assert.equal(await inclusion.getAttribute('target'),'_blank');
    const mailto=await page.locator('#project-mailto').getAttribute('href');
    assert.ok(mailto.startsWith(`mailto:${contactEmail}?`));
    assert.match(decodeURIComponent(mailto),/Approximate number of homes/);
    // Verify both clipboard paths without opening the OS share sheet.
    await page.evaluate(() => {
      Object.defineProperty(navigator,'share',{value:undefined,configurable:true});
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async url=>{window.testShareUrl=url;}},configurable:true});
    });
    await page.evaluate(() => history.replaceState(null,'','?test=private#conversation'));
    await page.locator('#share-button').click();
    assert.equal(await page.evaluate(() => window.testShareUrl), baseUrl);
    assert.match(await page.locator('#share-status').innerText(), /link copied/);

    await page.evaluate(()=>{Object.defineProperty(navigator,'share',{value:undefined,configurable:true});Object.defineProperty(navigator,'clipboard',{value:{writeText:async()=>{throw new Error('denied')}},configurable:true});});
    await page.locator('#share-button').click();
    assert.equal(await page.locator('#share-status').innerText(),`Copy this link to share: ${baseUrl}`);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${width}: overflow after sharing`);
    await page.locator('.footer').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>[...document.images].filter(image=>!image.closest('[hidden]')).every(image=>image.complete));
    const broken=await page.evaluate(()=>[...document.images].filter(image=>!image.closest('[hidden]')&&(!image.complete||image.naturalWidth===0)).map(image=>image.src));
    assert.deepEqual(broken,[]);
    assert.deepEqual(errors,[]);
    await page.screenshot({path:`${output}/full-${width}.png`,fullPage:true});
    results.push(`PASS ${width}×${height}: background film, images, four stages, five scales, inclusion link, contact, sharing, layout and browser console`);
    console.log(results.at(-1));await page.close();
  }
  for (const [width,height] of [[1440,1000],[390,844],[320,740]]) {
    const automatic = await browser.newPage({viewport:{width,height}});
    await automatic.goto(baseUrl);
    for (const [index,fraction] of [.05,.35,.65,.95].entries()) {
      await automatic.evaluate(fraction=>{
        const section = document.querySelector('.delivery-section');
        const sticky = document.querySelector('.delivery-sticky');
        const top = parseFloat(getComputedStyle(sticky).top) || 0;
        const travel = section.offsetHeight - sticky.offsetHeight;
        scrollTo({top:section.offsetTop-top+(travel+top)*fraction,behavior:'instant'});
      },fraction);
      await automatic.waitForFunction(index=>document.querySelector('.model-stage').dataset.phase===String(index),index);
    }
    await automatic.close();
    results.push(`PASS ${width}×${height}: scrolling advances all four stages without a click`);
  }
  const failedFilm = await browser.newPage();
  await failedFilm.route('**/willow-nook-*.mp4', route => route.fulfill({status:404}));
  await failedFilm.goto(baseUrl);
  await failedFilm.waitForFunction(() => document.querySelector('#hero-film').error !== null);
  assert.ok(await failedFilm.locator('.hero-image img').isVisible());
  assert.ok(await failedFilm.locator('#hero-film-control').isHidden());
  assert.equal(await failedFilm.locator('#hero-film').getAttribute('data-visible'),null);
  await failedFilm.close();results.push('PASS failed video: approved still remains visible');
  const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const filmRequests = [];
  reduced.on('request', request => { if (request.url().endsWith('.mp4')) filmRequests.push(request.url()); });
  await reduced.goto(baseUrl,{waitUntil:'networkidle'});
  assert.deepEqual(filmRequests, []);
  assert.ok(await reduced.locator('.hero-image img').isVisible());
  assert.equal(await reduced.locator('.model-stage').getAttribute('data-phase'),'3');
  assert.equal(await reduced.locator('.delivery-sticky').evaluate(el=>getComputedStyle(el).position),'relative');
  await reduced.getByRole('button',{name:'In parallel',exact:true}).click();
  assert.equal(await reduced.locator('.model-roof').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
  await reduced.close();results.push('PASS reduced motion: static completed scene, no sticky scroll sequence or transitions, controls usable');
  const saveData = await browser.newPage();
  await saveData.addInitScript(() => Object.defineProperty(navigator,'connection',{value:Object.assign(new EventTarget(),{saveData:true})}));
  await saveData.goto(baseUrl,{waitUntil:'networkidle'});
  assert.equal(await saveData.locator('#hero-film').getAttribute('src'),null);
  await saveData.close();results.push('PASS data saver: background film source is not requested');
  const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}});
  await nojs.goto(baseUrl);
  assert.ok(await nojs.locator('h1').isVisible());assert.equal(await nojs.locator('#community-homes use').count(),20);
  assert.match(await nojs.locator('noscript').innerText(),/three parallel workstreams/);
  assert.ok((await nojs.locator('#project-mailto').getAttribute('href')).startsWith('mailto:'));
  await nojs.getByText('Explore coordination, timing and responsibilities',{exact:false}).click();
  assert.ok(await nojs.getByRole('heading',{name:'Canadian construction and completion'}).isVisible());
  await nojs.close();results.push('PASS no JavaScript: headline, static illustrations, sequence, contact and native disclosures remain usable');
  const keyboard=await browser.newPage();await keyboard.goto(baseUrl);await keyboard.keyboard.press('Tab');
  assert.equal(await keyboard.locator(':focus').innerText(),'Skip to the experience');
  await keyboard.keyboard.press('Enter');
  await keyboard.locator('[data-phase-button="1"]').focus();await keyboard.keyboard.press('Enter');
  assert.equal(await keyboard.locator('[data-phase-button="1"]').getAttribute('aria-pressed'),'true');
  await keyboard.close();results.push('PASS keyboard: skip navigation and stage activation');
  await writeFile(`${output}/results.txt`,results.join('\n')+'\n');
  console.log(results.slice(-3).join('\n'));
}finally{await browser.close();}
