import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium,BASE_URL} from './browser.mjs';
const browser=await chromium.launch({channel:'chrome',args:['--use-angle=metal','--ignore-gpu-blocklist']});
try{
 const dir=process.env.COSMOS_REVIEW_DIR;if(dir)await fs.mkdir(dir,{recursive:true});
 const page=await browser.newPage({viewport:{width:1280,height:800},locale:'en-US'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));await page.goto(BASE_URL+'/?test=1');await page.waitForFunction(()=>window.__cosmos);
 const title=page.locator('#craft-title'),next=page.locator('#craft-next'),mark=page.locator('#briefing-locator'),ring=page.locator('.portrait-mark');
 const shot=async name=>{if(dir)await page.screenshot({path:`${dir}/intro-${name}.jpg`,quality:90});};
 const photos=async files=>{const images=page.locator('#craft-plate img:visible');assert.equal(await images.count(),files.length);await images.evaluateAll(ims=>Promise.all(ims.map(im=>im.decode())));assert.deepEqual(await images.evaluateAll(ims=>ims.map(im=>im.getAttribute('src').split('/').pop())),files);};
 assert.equal(await title.innerText(),'Voyager 1');await photos(['voyager-launch.jpg']);await shot('model');
 const stage=page.locator('#craft-stage'),before=await stage.screenshot();await stage.focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(160);assert.ok(!before.equals(await stage.screenshot()));
 await next.click();await photos(['voyager-io-plume.jpg','end-saturn.webp']);assert.equal(await title.innerText(),'Two encounters');
 await page.waitForTimeout(1200);const opacity=await page.locator('.saturn-print').evaluate(el=>getComputedStyle(el).opacity);assert.equal(opacity,'1');await shot('encounters');
 await page.keyboard.press('ArrowRight');assert.equal(await title.innerText(),'Pale Blue Dot');await photos(['pale-blue-dot-display.jpg']);assert.ok(await ring.isHidden());await shot('earth');
 await page.keyboard.press('c');assert.equal(await mark.getAttribute('aria-pressed'),'true');assert.ok(await ring.isVisible());await page.keyboard.press('ArrowRight');assert.ok(await ring.isVisible());await mark.click();assert.ok(await ring.isHidden());
 await page.setViewportSize({width:1024,height:640});await page.emulateMedia({reducedMotion:'reduce'});await page.click('#studio-options summary');await page.click('#landing-language');await page.click('#studio-options summary');await page.waitForFunction(()=>document.documentElement.lang==='zh-CN');assert.match(await title.innerText(),/蓝点/);await mark.click();await shot('earth-zh');
 await page.click('#craft-prev');assert.equal(await page.locator('.saturn-print').evaluate(el=>el.getAnimations().length),0);await shot('encounters-zh');await page.click('#craft-prev');await shot('model-zh');
 await page.click('#studio-options summary');await page.click('#exhibit-switch');assert.match(await page.locator('#craft-number').innerText(),/01 \/ 05/);await next.click();await page.click('#studio-options summary');await page.click('#exhibit-switch');assert.match(await page.locator('#craft-number').innerText(),/01 \/ 03/);
 assert.equal(await page.evaluate(()=>localStorage.getItem('cosmos-voyager-save-v2')),null);await page.click('#begin');await page.waitForFunction(()=>__cosmos.game.stage==='launch'&&__cosmos.game.mode==='play');assert.deepEqual(errors,[]);
 console.log('Three presenter-paced pages: four local photographs, model rotation, fade/hold, optional locator, keyboard, Chinese, reduced motion, optional study and launch verified.');
}finally{await browser.close();}
