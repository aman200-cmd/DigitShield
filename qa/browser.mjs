import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
const origin=process.env.DIGITSHIELD_URL??'http://127.0.0.1:5175';
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({reducedMotion:'reduce',viewport:{width:1440,height:900}});
const errors=[],offsite=[],posts=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.location().url+" "+m.text().slice(0,150));});
page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))offsite.push(new URL(r.url()).origin);if(r.method()!=='GET')posts.push(r.method());});
const response=await page.goto(origin);
assert.match(response.headers()['content-security-policy'],/frame-ancestors 'none'/);
await page.locator('#scene canvas').waitFor();
await page.locator('#switch-model').click();
assert.match(await page.locator('.figure-label span').innerText(),/physical specimen/i);
await page.locator('#switch-model').click();
await page.locator('.orbit-settings summary').click();
await page.locator('#spec-number').fill('0000000000512');
await page.locator('#spec-form button').click();
assert.equal(await page.locator('#register span').allTextContents().then(d=>d.join('')),'0000000000512');
assert.match(await page.locator('#counts').innerText(),/3 swaps tested/);
await page.locator('#spec-number').fill('123');await page.locator('#spec-form button').click();
assert.match(await page.locator('#checksum-status').innerText(),/Format rejected/);
await page.locator('#reset-scene').click();
await page.locator('#crt').click();await page.reload();assert.equal(await page.locator('#crt').getAttribute('aria-pressed'),'false');
await page.locator('#crt').click();
await page.locator('.orbit-settings summary').click();
for(const name of ['Luhn','UPC-A','Verhoeff','Damm','EAN-13']){
  await page.locator('#profile').selectOption(name);await page.locator('#next-digit').click();
  assert.match(await page.locator('#scene').getAttribute('aria-label'),new RegExp(name));
  await page.locator('#scene-error').click();assert.match(await page.locator('#scene-readout').innerText(),/expected/);
  await page.locator('#reset-scene').click();
}
await page.locator('#play').click();await page.getByText('Pause calculation',{exact:true}).click();
await page.locator('#rotate').click();await page.locator('#reset-scene').click();
for(const [name,changed] of [['EAN-13','0000000005012'],['Luhn','1909']]){
  await page.locator('#failure-profile').selectOption(name);await page.locator('#swap').click();
  assert.match(await page.locator('#failure-reading').innerText(),/Missed error/);
  assert.equal(await page.locator('#strip').innerText().then(t=>t.replace(/\s/g,'')),changed);
}
await page.locator('#tour').click();
for(let i=0;i<8;i++){
  await page.locator('#result h4').first().waitFor();
  assert.match(await page.locator('#tour-step').innerText(),new RegExp('^'+(i+1)+' /'));
  if(i<7)await page.locator('#tour-next').click();
}
await page.locator('#tour-exit').click();await page.locator('[data-key="mutate"]').click();
await page.locator('#controls [name="type"]').selectOption('single');await page.locator('.run').click();
await page.locator('#result h4').first().waitFor();await page.locator('#result').getByRole('button',{name:'Next',exact:true}).click();
await page.getByLabel('Filter retained events').selectOption('miss');assert.match(await page.locator('#result').innerText(),/0 matching retained/);
const download=page.waitForEvent('download');await page.getByText('Export counts (JSON)').click();
const data=JSON.parse(await fs.readFile(await (await download).path(),'utf8'));assert.equal(data.totalErrorsTested,117);assert.equal(data.unique,117);assert.ok(!('original'in data));
// Cancel and change tabs synchronously before the worker can answer.
await page.evaluate(()=>{document.querySelector('.run').click();document.querySelector('#cancel-job').click();});
assert.match(await page.locator('#result').innerText(),/cancelled/);
await page.evaluate(()=>{document.querySelector('.run').click();document.querySelector('.run').click();document.querySelector('[data-key="validate"]').click();});
await page.getByRole('heading',{name:'Valid checksum',exact:true}).waitFor();
// An optional length belongs to the selected algorithm, just like its example.
const algorithmSelect = page.locator('#controls [name="algorithm"]');
await algorithmSelect.selectOption('Luhn');
await page.getByLabel('Complete length (optional)').fill('16');
await algorithmSelect.selectOption('Damm');
assert.equal(await page.getByLabel('Complete length (optional)').inputValue(), '');
await page.locator('.run').click();
await page.getByRole('heading',{name:'Valid checksum',exact:true}).waitFor();
for(const value of ['','   ','４００','-12','1.25','<b>text</b>']){
  await page.locator('[name="number"]').fill(value);await page.locator('.run').click();await page.getByRole('heading',{name:'Format rejected'}).waitFor();
}
assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),['ds-crt']);assert.deepEqual(offsite,[]);assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);
console.log('Production headers, five scene profiles, CRT persistence, playback, rotation, two animated failures, eight guided stages, pagination, filter, export parity, cancellation, rapid navigation and malformed inputs passed. No off-origin requests, input submissions or console errors.');
const lost=await page.locator('#scene canvas').evaluate(c=>{
  const ext=c.getContext('webgl2')?.getExtension('WEBGL_lose_context');if(!ext)return false;ext.loseContext();return true;
});
if(lost){await page.locator('#scene .plain-specimen').waitFor();await page.locator('#profile').selectOption('Damm');assert.match(await page.locator('#scene .plain-specimen').innerText(),/5724/);console.log('Context-loss fallback survived profile change.');}
const flat=await browser.newPage();await flat.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args);};
});
await flat.goto(origin);await flat.locator('#scene .plain-specimen').waitFor();await flat.getByRole('heading',{name:'Valid checksum'}).waitFor();console.log('WebGL-unavailable fallback passed.');
}finally{await browser.close();}
