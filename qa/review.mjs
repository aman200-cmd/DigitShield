import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const folder=fileURLToPath(new URL('../../DigitShield-previews/',import.meta.url));
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try {
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
  page.on('pageerror',e=>console.error(e.message));
  await page.goto(new URL('../dist/DigitShield.html',import.meta.url).href);
  await page.locator('#scene canvas').waitFor();
  await page.evaluate(()=>document.fonts.ready);
  for(const [width,height] of [[1920,1080],[1440,900],[768,1024],[390,844]]){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.screenshot({path:path.join(folder,'home-'+width+'.png')});
  }
  await page.setViewportSize({width:1440,height:900});
  for(const id of ['barcode','card']){
    await page.locator('#'+id).evaluate(s=>s.scrollIntoView());
    await page.locator('#'+id+' canvas').waitFor();
    await page.locator('#'+id).screenshot({path:path.join(folder,id+'-bench.png')});
  }
}finally{await browser.close();}

