import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {profiles,samples} from '../ui/instruments.js';
import {applyMutation} from '../src/index.js';

const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1440,height:900}});
  page.setDefaultTimeout(6500);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.goto(new URL('../dist/DigitShield.html',import.meta.url).href);
  await page.locator('#scene canvas').waitFor();
  assert.ok(await page.locator('#orbit-motion').isHidden());
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.locator('#orbit-motion').click();assert.equal(await page.locator('#orbit-motion').innerText(),'Resume motion');
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const [id,names] of [['barcode',['EAN-13','UPC-A']],['card',['Luhn']]]){
    const lab=page.locator('#'+id), get=role=>lab.locator('[data-part="'+role+'"]');
    await lab.evaluate(el=>el.scrollIntoView());await lab.locator('canvas').waitFor();
    for(const name of names){
      await get('profile').selectOption(name);
      await get('generate-mode').click();
      const payload=samples[name].slice(0,-1);
      await get('spec-number').fill(payload);await get('spec-form').locator('button').click();
      assert.equal(await get('register').innerText().then(v=>v.replace(/\s/g,'')),profiles[name].generate(payload));
      await get('validate-mode').click();await get('spec-number').fill('x');
      assert.equal(await get('register').locator('button').count(),0);
      await get('spec-number').fill(samples[name]);
      await get('register').locator('button').first().waitFor();
      await get('register').locator('button').first().click();
      assert.match(await get('scene-readout').innerText(),/Digit 1/);
      await get('scene-error').click();
      assert.match(await get('checksum-status').innerText(),/rejected/);
      await get('reset-scene').click();
    }
    const cells=get('register').getByRole('button');
    const initial=(await cells.allTextContents()).join('');
    const j=[...initial].findIndex(d=>d!==initial[0]);
    await cells.nth(0).dragTo(cells.nth(j));
    const expected=[...initial];[expected[0],expected[j]]=[expected[j],expected[0]];
    assert.equal(await get('spec-number').inputValue(),expected.join(''));
    await cells.first().focus();await cells.first().press('Enter');
    await get('swap-next').click();
    await get('witness').click();assert.match(await get('comparison').innerText(),/Undetected edit/);
    await get('speed').selectOption('450');await get('play').click();
    await page.waitForFunction(selector=>document.querySelector(selector).textContent.includes('running sum'),'#'+id+'-scene-readout');
    await get('play').click();await get('prev-digit').click();await get('next-digit').click();
    if(id==='card'){assert.equal(await get('explode').getAttribute('aria-pressed'),'true');await get('explode').click();}
    await get('explode').click();assert.equal(await get('explode').getAttribute('aria-pressed'),'true');
    const canvas=lab.locator('canvas');
    const before=await canvas.screenshot();
    await get('rotate').click();await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    assert.ok(!before.equals(await canvas.screenshot()),id+' camera responds to rotation');
    await get('reset-scene').click();
    await page.emulateMedia({reducedMotion:'no-preference'});
    const moving=await canvas.screenshot();
    await page.waitForTimeout(160);
    assert.ok(!moving.equals(await canvas.screenshot()),id+' animates at rest');
    await get('motion').click();assert.equal(await get('motion').innerText(),'Resume motion');
    await page.emulateMedia({reducedMotion:'reduce'});
    console.log(id+' generation, editing, weakness, motion, rotation, explosion and playback passed');
  }
  const chamber=page.locator('.chamber-editor');
  await chamber.locator('summary').click();
  const original='0000000000512';
  for(const [type,positions,digits] of [['single',[1],'8'],['adjacent',[9,10],''],['nonAdjacent',[0,10],''],['double',[0,1],'12'],['insert',[13],'4'],['delete',[12],'']]){
    await chamber.locator('[name=type]').selectOption(type);
    await chamber.locator('[name=first]').selectOption(String(positions[0]));
    if(positions.length===2)await chamber.locator('[name=second]').selectOption(String(positions[1]));
    if(digits)await chamber.locator('[name=digits]').fill(digits);
    await chamber.getByRole('button',{name:'Apply edit'}).click();
    const modified=applyMutation(original,{type,positions,digits}).modified;
    assert.ok((await chamber.locator('output').innerText()).includes(original+' → '+modified));
  }
  for(const [id,expected] of [['arena','Matched detection rates'],['recovery','valid completions'],['research','best weight pairs'],['studio','detected']]){
    await page.locator('#stations a[href="#'+id+'"]').click();
    await page.locator('#result h4').first().waitFor();assert.ok((await page.locator('#result h4').first().innerText()).includes(expected));
    if(id==='arena'){await page.locator('[data-comparison]').first().click();assert.match(await page.locator('.comparison-reading').innerText(),/rejections/);}
  }
  await page.locator('[data-key=heat]').click();await page.locator('.run').click();
  await page.locator('[data-cell]').first().click();assert.match(await page.locator('.cell-reading').innerText(),/tested swaps/);
  for(const [key,title] of [['correct','possible repairs'],['analyze','Edit passed'],['counter','undetected edits']]){
    await page.locator('[data-key="'+key+'"]').click();await page.locator('.run').click();
    await page.locator('#result h4').first().waitFor();assert.ok((await page.locator('#result h4').first().innerText()).includes(title));
  }
  const noGPU=await browser.newPage({offline:true,reducedMotion:'reduce'});
  await noGPU.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:original.call(this,type,...args);};
  });
  await noGPU.goto(new URL('../dist/DigitShield.html',import.meta.url).href);
  for(const id of ['barcode','card']){
    await noGPU.locator('#'+id).evaluate(s=>s.scrollIntoView());
    await noGPU.locator('#'+id+' .plain-specimen').waitFor();
    await noGPU.locator('#'+id+'-witness').click();
    assert.match(await noGPU.locator('#'+id+' [data-part=comparison]').innerText(),/Undetected edit/);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('All six manual edits, four research rooms, heatmap and comparison readings passed offline.');
}finally{await browser.close();}

