import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeError, findCounterexamples, recoverDigits, suggestCorrections, benchmarkAlgorithms,
  adjacentHeatmap, optimizeWeights, createCustomChecksum, seededRandom, ean13, upca, createLuhn,
  verhoeff, damm } from '../src/index.js';

test('exhaustive and sampled counterexamples report actual changed numbers and traces', () => {
  const n = '0000000000512';
  const full = findCounterexamples(ean13,n);
  assert.deepEqual([full.tested,full.undetected], [3,1]);
  const e = full.examples[0];
  assert.equal(e.modified,'0000000005012');
  assert.deepEqual(e.changedPositions,[9,10]);
  assert.equal(e.errorType,'adjacent');
  assert.equal(e.analysis.before.total,10);
  assert.equal(e.analysis.after.total,20);
  assert.equal(e.analysis.moduloDelta,0);
  assert.equal(e.analysis.detected,false);
  const opts = { mode:'random',sampleSize:1,seed:45 };
  assert.deepEqual(findCounterexamples(ean13,n,opts),findCounterexamples(ean13,n,opts));
  assert.equal(findCounterexamples(ean13,n,opts).tested,1);
  assert.equal(findCounterexamples(ean13,n,{...opts,sampleSize:0}).mode,'random');
  assert.equal(findCounterexamples(damm,'5724').undetected,0);
  assert.throws(() => findCounterexamples(ean13,n,{mode:'partial'}),/mode|search/);
  assert.throws(() => findCounterexamples(damm,'5734'),/valid original/);
});

test('analysis covers format, last digit, Luhn fold, and both lookup traces', () => {
  assert.equal(analyzeError(ean13,'0000000000512','0').after.steps.length,0);
  const l = analyzeError(createLuhn(3),'190','180');
  assert.equal(l.moduloDelta,8);
  assert.equal(l.changes[0].after.contribution,7);
  for (const [a,n,m] of [[damm,'5724','5274'],[verhoeff,'2363','2633']]) {
    const r = analyzeError(a,n,m);
    assert.equal(r.detected,true);
    assert.ok(r.changes.some(p => p.before.after !== p.after.after));
    assert.ok(r.explanation.includes('state'));
  }
  const r = analyzeError(upca,'012345678905','012345678900');
  assert.equal(r.delta,-5);
  assert.equal(r.moduloDelta,5);
  assert.throws(() => analyzeError(damm,'5724','5724'),/changed/);
});

test('recovery finds every completion, including a missing check digit and leading zero', () => {
  for (const a of [createLuhn(4),ean13,upca,verhoeff,damm]) {
    const code = a.generate('0'.repeat((a.length ?? 4)-2)+'9');
    for (let i = 0; i < code.length; i++) {
      assert.deepEqual(recoverDigits(a,code.slice(0,i)+'?'+code.slice(i+1)).completions,[code]);
    }
  }
  const all = recoverDigits(damm,'?7??');
  const oracle = Array.from({length:100},(_,i)=>damm.generate(Math.floor(i/10)+'7'+i%10));
  assert.equal(all.tested,1000);
  assert.deepEqual(all.completions,oracle);
  assert.deepEqual(recoverDigits(createCustomChecksum(2,4),'?1').completions,[]);
  for (const mask of ['123','??a','?????',null,'?']) assert.throws(()=>recoverDigits(damm,mask));
  assert.throws(()=>recoverDigits(ean13,'???'),/13/);
});

test('every possible correction is one allowed edit, with ambiguous alternatives retained', () => {
  const r = suggestCorrections(damm,'5274');
  assert.ok(r.candidates.some(c=>c.modified==='5724' && c.errorType==='adjacent'));
  assert.ok(r.candidates.some(c=>c.errorType==='single'));
  const expected = [];
  for (let i=0; i<10000; i++) {
    const s=String(i).padStart(4,'0');
    const diff=[0,1,2,3].filter(j=>s[j]!=='5274'[j]);
    const [a,b]=diff;
    if (damm.validate(s).valid && (diff.length===1 || (diff.length===2 && b===a+1 &&
      s[a]==='5274'[b] && s[b]==='5274'[a]))) expected.push(s);
  }
  assert.deepEqual(r.candidates.map(c=>c.modified).sort(),expected);
  assert.match(r.message,/possible/);
  assert.equal(suggestCorrections(ean13,'12').tested,0);
  assert.throws(()=>suggestCorrections(damm,'5724'),/invalid/);
});

test('heatmap aggregates ordered pairs, zero observations, repeated corpus and position totals', () => {
  const n = '0000000000512';
  const r = adjacentHeatmap(ean13,[n,n]);
  assert.equal(r.total.tested,6);
  assert.equal(r.matrix[0][5].missed,2);
  assert.equal(r.matrix[5][0].vulnerabilityPercentage,null);
  assert.equal(r.positions[9].missed,2);
  assert.equal(r.positions.at(-1).tested,2);
  assert.equal(r.positions.reduce((s,p)=>s+p.missed,0),r.total.missed);
  assert.equal(r.matrix.flat().reduce((s,p)=>s+p.tested,0),r.total.tested);
  assert.equal(adjacentHeatmap(damm,[]).total.vulnerabilityPercentage,null);
  assert.throws(()=>adjacentHeatmap(damm,['01']),/valid original/);
  assert.throws(()=>adjacentHeatmap(damm,Array(1001)),/size/);
});

test('seeded benchmarks reuse the same edit schedule and separate both rejection gates', () => {
  const run = seed => benchmarkAlgorithms({cases:3,perType:4,seed}).rows;
  const rows = run(91);
  const strip = rows => rows.map(({elapsedMs,...r})=>r);
  assert.deepEqual(strip(rows),strip(run(91)));
  assert.equal(rows.length,5);
  for (const row of rows) {
    assert.ok(row.elapsedMs >= 0 && Number.isFinite(row.elapsedMs));
    assert.equal(row.tested,rows[0].tested);
    assert.equal(row.formatRejections,row.byType.insert.tested+row.byType.delete.tested);
    assert.equal(row.detected,row.formatRejections+row.checksumRejections);
    assert.ok(Math.abs(row.detectionPercentage-row.detected/row.tested*100)<1e-12);
    assert.equal(row.byType.single.detected,row.byType.single.tested);
  }
  assert.deepEqual(rows[1].byType,rows[2].byType);
  assert.notEqual(seededRandom(1)(),seededRandom(2)());
  assert.throws(()=>seededRandom(-1),/Seed/);
  assert.throws(()=>benchmarkAlgorithms({cases:101}),/count/);
});

test('theory for all 81 weights agrees with exhaustive valid codes, including check-digit correlation', () => {
  for (const length of [3,4]) {
    for (const row of optimizeWeights({length}).rankings) {
      const alg = createCustomChecksum(row.a,row.b,length);
      const totals = {};
      for (const group of ['payload','checkDigit','complete']) totals[group] = {single:[0,0],adjacent:[0,0]};
      for (let i=0; i<10**(length-1); i++) {
        const n=alg.generate(String(i).padStart(length-1,'0'));
        for (let j=0; j<length; j++) {
          function record(type,modified,boundary) {
            const caught=Number(!alg.validate(modified).valid);
            for (const group of [boundary?'checkDigit':'payload','complete']) {
              totals[group][type][0]+=caught;
              totals[group][type][1]++;
            }
          }
          for (const d of '0123456789') {
            if (d!==n[j]) record('single',n.slice(0,j)+d+n.slice(j+1),j===length-1);
          }
          if (j+1<length && n[j]!==n[j+1]) {
            record('adjacent',n.slice(0,j)+n[j+1]+n[j]+n.slice(j+2),j===length-2);
          }
        }
      }
      for (const group of Object.keys(totals)) {
        for (const type of ['single','adjacent']) {
          const [caught,tested]=totals[group][type];
          assert.ok(Math.abs(row[group][type]-100*caught/tested)<1e-10);
        }
      }
    }
  }
});

test('optimization ranks every pair under each objective and scope', () => {
  for (const scope of ['payload','complete']) {
    for (const objective of ['balanced','single','adjacent']) {
      const r=optimizeWeights({scope,objective});
      assert.equal(new Set(r.rankings.map(x=>x.a+','+x.b)).size,81);
      const scores=r.rankings.map(x=>x.score);
      assert.deepEqual(scores,[...scores].sort((a,b)=>b-a));
      assert.ok(r.best.every(x=>x.score===scores[0]));
    }
  }
  assert.throws(()=>optimizeWeights({length:2}),/length/);
  assert.throws(()=>optimizeWeights({objective:'other'}),/objective/);
  assert.throws(()=>createCustomChecksum(0,3),/weight/);
});

test('expensive operations reject oversized requests and preserve the last insertion gap', () => {
  const n = damm.generate('0'.repeat(63));
  assert.equal(analyzeError(damm,n,n+'0').detected,false);
  assert.throws(()=>analyzeError(damm,n,n+'00'),/65/);
  assert.throws(()=>recoverDigits(damm,'0'.repeat(64)+'?'),/64/);
  assert.throws(()=>findCounterexamples(damm,n,{mode:'random',sampleSize:10001}),/size/);
  assert.throws(()=>findCounterexamples(damm,n,{exampleLimit:51}),/limit/);
  assert.throws(()=>benchmarkAlgorithms({perType:101}),/type/);
  assert.throws(()=>optimizeWeights({scope:'other'}),/scope/);
  assert.throws(()=>suggestCorrections(damm,'0'.repeat(65)),/64/);
});
