import test from 'node:test';
import assert from 'node:assert/strict';
import { createLuhn, luhn, ean13, upca, verhoeff, damm, enumerateMutations,
  applyMutation, errorTypes, runExperiment, sampleMutations } from '../src/index.js';

// Independent fixtures are literal answers. See README for references and derivations.
test('reference vectors and odd/even parity from the left edge', () => {
  for (const [alg, code] of [[createLuhn(8),'48721484'], [createLuhn(9),'048721484'],
    [ean13,'6291041500213'], [upca,'012345678905'], [verhoeff,'2363'],
    [verhoeff,'12340'], [damm,'5724']]) {
    assert.equal(alg.generate(code.slice(0,-1)), code);
    assert.ok(alg.validate(code).valid);
  }
  for (let length = 2; length <= 22; length++) {
    const alg = createLuhn(length);
    for (let pos = 0; pos < length - 1; pos++) {
      for (let d = 0; d < 10; d++) {
        const body = '0'.repeat(pos) + d + '0'.repeat(length - pos - 2);
        const contribution = pos % 2 === length % 2 ? Number('0246813579'[d]) : d;
        assert.equal(alg.generate(body), body + (10 - contribution % 10) % 10);
      }
    }
  }
});

test('GS1 unit vectors verify every weight independently from the left', () => {
  for (const [alg, weights] of [[ean13,'131313131313'], [upca,'31313131313']]) {
    for (let i = 0; i < weights.length; i++) {
      const payload = '0'.repeat(i) + '1' + '0'.repeat(weights.length - i - 1);
      assert.equal(alg.calculateCheckDigit(payload), String(10 - Number(weights[i])));
    }
  }
});

test('Damm reference table, every transition and zero diagonal', () => {
  // python-stdnum published operation table, with a first digit chosen to reach each row.
  const rows = ['0317598642','7092154863','4206871359','1750983426','6123045978',
    '3674209581','5869720134','8945362017','9438617205','2581436790'];
  for (let row = 0; row < 10; row++) {
    assert.equal(rows[row][row], '0');
    for (let col = 0; col < 10; col++) {
      const body = String(rows[0].indexOf(String(row))) + col;
      const digit = rows[row][col];
      assert.equal(damm.generate(body), body + digit);
      assert.ok(damm.validate(body + digit).valid);
    }
  }
});

test('Verhoeff tables agree with dihedral multiplication and powers of the basic permutation', () => {
  // States 0–4 are rotations; 5–9 reflect as well. A reflection reverses the next rotation.
  function multiply(x, y) {
    const rotation = (x % 5 + (x < 5 ? 1 : -1) * (y % 5) + 5) % 5;
    return rotation + ((x < 5) !== (y < 5) ? 5 : 0);
  }
  const pairs = new Set(), rows = new Set(), inverses = new Set();
  for (let offset = 0; offset < 8; offset++) {
    for (let suffix = 0; suffix < 100; suffix++) {
      const body = String(suffix).padStart(2,'0') + '0'.repeat(offset);
      let state = 0;
      const steps = verhoeff.explain(body).steps;
      for (const [i, d] of [...body].reverse().entries()) {
        let mapped = Number(d);
        for (let k = 0; k < i + 1; k++) mapped = Number('1576283094'[mapped]);
        pairs.add(state * 10 + mapped);
        rows.add(((i + 1) % 8) * 10 + Number(d));
        state = multiply(state, mapped);
        assert.equal(steps[i].mapped, mapped);
        assert.equal(steps[i].after, state);
      }
      const check = steps.at(-1).checkDigit;
      inverses.add(state);
      assert.equal(multiply(check, state), 0);
    }
  }
  assert.deepEqual([pairs.size, rows.size, inverses.size], [100,80,10]);
});

test('exhaustive cardinalities follow position choices and digit multiplicities', () => {
  for (const n of ['0','0000','01010','012345','03330301']) {
    const size = n.length;
    const choose2 = x => x * (x - 1) / 2;
    const equalPairs = [...new Set(n)].reduce((sum,d) => sum + choose2(n.split(d).length - 1),0);
    const adjacent = [...n.slice(1)].filter((d,i) => d !== n[i]).length;
    const expected = [9*size, adjacent, choose2(size)-equalPairs-adjacent,
      81*choose2(size), 10*(size+1), size];
    for (const [index,type] of errorTypes.entries()) {
      const seen = new Set();
      for (const edit of enumerateMutations(n,[type])) {
        const { modified } = applyMutation(n,edit);
        assert.notEqual(modified,n);
        const [i,j] = edit.positions;
        if (type === 'nonAdjacent') assert.ok(j-i > 1);
        if (type === 'double') assert.ok(n[i] !== modified[i] && n[j] !== modified[j]);
        seen.add(JSON.stringify(edit));
      }
      assert.equal(seen.size,expected[index]);
      assert.equal([...enumerateMutations(n,[type])].length,expected[index]);
    }
  }
});

test('independent substitution loop checks all positions across generated fixtures', () => {
  for (const a of [luhn,ean13,upca,verhoeff,damm]) {
    for (const fill of ['0','091735','9876543210']) {
      const body = fill.repeat(20).slice(0,(a.length ?? 10)-1);
      const code = a.generate(body);
      assert.ok(a.validate(code).valid);
      assert.equal(code.slice(0,-1),body);
      for (let i = 0; i < code.length; i++) {
        for (const d of '0123456789') {
          if (d !== code[i]) assert.equal(a.validate(code.slice(0,i)+d+code.slice(i+1)).reason,'checksum');
        }
      }
    }
  }
});

test('invalid type fails before first yield, zero samples validate without traversing, trials bounded', () => {
  assert.throws(() => enumerateMutations('00',['single','oops']).next(),/Unknown/);
  assert.throws(() => sampleMutations('00',0,['oops']),/Unknown/);
  assert.deepEqual(sampleMutations('0'.repeat(64),0),[]);
  assert.throws(() => runExperiment(damm,'00',undefined,{maxTrials:0}),/limit/);
  assert.throws(() => enumerateMutations('0'.repeat(65)).next(),/64/);
  assert.equal(runExperiment(damm,'00',[],{maxTrials:0}).detectionPercentage,null);
});

test('blind spots also hold when the check digit itself is transposed', () => {
  for (const algorithm of [luhn, ean13, upca, verhoeff, damm]) {
    const observed = new Set();
    for (let suffix = 0; suffix < 1000; suffix++) {
      const body = String(suffix).padStart((algorithm.length ?? 5) - 1, '0');
      const code = algorithm.generate(body);
      const a = code.at(-2), b = code.at(-1);
      if (a === b) continue;
      observed.add(a + b);
      const difference = Math.abs(Number(a) - Number(b));
      const missed = (algorithm === luhn && difference === 9)
        || ([ean13, upca].includes(algorithm) && difference === 5);
      assert.equal(algorithm.validate(code.slice(0, -2) + b + a).valid, missed);
    }
    assert.equal(observed.size, 90);
  }
});
