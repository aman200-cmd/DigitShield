import test from 'node:test';
import assert from 'node:assert/strict';
import {execute} from '../ui/instruments.js';
import {renderResult} from '../ui/results.js';

const config={algorithm:'EAN-13',number:'0000000000512',mode:'exhaustive',type:'single'};
test('payload scope and complete scope use separate position counts',()=>{
  for(const [region,count] of [['complete',117],['payload',108]]){
    const r=execute('mutate',{...config,region});
    assert.equal(r.totalErrorsTested,count);
    assert.equal(r.unique,count);
    assert.equal(r.errorsDetected,r.checksumRejections);
    assert.equal(r.errorsDetected+r.errorsUndetected,count);
    assert.equal(r.detectionPercentage,100);
  }
});
test('insertion counts distinguish events from distinct output strings',()=>{
  const r=execute('mutate',{...config,type:'insert',region:'payload'});
  assert.equal(r.totalErrorsTested,130);assert.equal(r.formatRejections,130);assert.ok(r.unique<130);
  for(const trial of r.rows)assert.equal(trial.modified.at(-1),'2');
});
test('experiment caps, bounded retained rows and unsupported inputs',()=>{
  assert.throws(()=>execute('mutate',{...config,budget:1}),/limit/);
  assert.equal(execute('mutate',{...config,type:'double'}).rows.length,200);
  assert.throws(()=>execute('validate',{algorithm:'constructor',number:'123'}),/algorithm/);
  assert.throws(()=>execute('validate',{algorithm:'Damm',number:'0'.repeat(65)}),/limit/);
  assert.throws(()=>execute('mutate',{...config,mode:'manual',region:'payload',positions:'12',digits:'9'}));
});
test('manual repeated digit swap and empty experiment remain distinguishable',()=>{
  const d={...config,number:'0000000000000',type:'adjacent'};
  assert.throws(()=>execute('mutate',{...d,mode:'manual',positions:'0,1',digits:''}),/unchanged/);
  const r=execute('mutate',d);assert.equal(r.totalErrorsTested,0);assert.equal(r.detectionPercentage,null);
  assert.match(renderResult('mutate',r),/No eligible/);
});
test('generic Luhn examples use the supplied length profile',()=>{
  for(const [number,valid] of [['79927398713',true],['79927398714',false],['1099',true],['1909',true]]){
    assert.equal(execute('validate',{algorithm:'Luhn',profileLength:number.length,number}).status.valid,valid);
  }
});
test('formatted text escapes markup even if the caller passes an unexpected string',()=>{
  const html=renderResult('recover',{tested:10,completions:['<b data-name="untrusted">test</b>']});
  assert.ok(!html.includes('<b data-name'));assert.ok(html.includes('&lt;b'));
});
