import test from 'node:test';
import assert from 'node:assert/strict';
import { execute, profiles, samples } from '../ui/instruments.js';
import { encodeEAN13 } from '../ui/barcode.js';
import { renderResult } from '../ui/results.js';

test('the optical specimen encodes start, center, end and all twelve EAN symbols',()=>{
  const expected=['101','0001101','0100111','0101111','0111101','0001001','0110011',
    '01010','1000010','1000010','1000010','1110100','1000010','1100110','101'].join('');
  assert.equal(encodeEAN13('4006381333931'),expected);
  assert.equal(encodeEAN13('0000000000000').length,95);
  assert.throws(()=>encodeEAN13('123'));
});
test('each frontend profile validates its sample and preserves its leading digits',()=>{
  for(const algorithm of Object.keys(profiles)){
    const number=samples[algorithm];
    assert.ok(execute('validate',{algorithm,number}).status.valid);
    assert.equal(execute('generate',{algorithm,number:number.slice(0,-1)}).complete,number);
  }
  assert.equal(execute('validate',{algorithm:'Damm',number:'<invalid>'}).status.reason,'format');
});
test('manual edits report positions and guard no-ops; seeded search repeats',()=>{
  const d={algorithm:'EAN-13',number:'0000000000512',type:'adjacent',mode:'manual',positions:'9, 10',digits:''};
  assert.equal(execute('mutate',d).trials[0].modified,'0000000005012');
  assert.throws(()=>execute('mutate',{...d,positions:'0,1'}),/unchanged/);
  assert.throws(()=>execute('mutate',{...d,positions:'x'}),/positions/);
  const random={...d,mode:'random',count:2,seed:4};
  assert.deepEqual(execute('counter',random),execute('counter',random));
});
test('trace output exposes individual arithmetic and table states',()=>{
  for(const name of ['EAN-13','Damm','Verhoeff','Luhn']){
    const r=execute('validate',{algorithm:name,number:samples[name]});
    const html=renderResult('validate',r);
    assert.match(html,/Inspect step/);
    assert.match(html,/data-reading=/);
    assert.match(html,/Calculation steps/);
  }
});
