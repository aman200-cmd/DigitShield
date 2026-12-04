import test from 'node:test';
import assert from 'node:assert/strict';
import { luhn, createLuhn, ean13, upca, verhoeff, createVerhoeff, damm, createDamm,
  runExperiment, enumerateMutations } from '../src/index.js';

// All examples are lab strings, including the classic short Luhn arithmetic example.
const cases = [
  [createLuhn(11), '7992739871', '3'], [luhn, '000000000000001', '8'],
  [ean13, '400638133393', '1'], [upca, '03600029145', '2'],
  [verhoeff, '236', '3'], [damm, '572', '4']
];
for (const [algorithm, payload, digit] of cases) {
  const label = algorithm.name + ' ' + payload.length;
  test(label + ' known answer, check digit and trace', () => {
    assert.equal(algorithm.calculateCheckDigit(payload), digit);
    assert.equal(algorithm.generate(payload), payload + digit);
    assert.equal(algorithm.validate(payload + digit).valid, true);
    const { steps, complete, checkDigit } = algorithm.explain(payload);
    assert.equal(checkDigit, digit);
    assert.equal(complete, payload + digit);
    assert.equal(steps.length, payload.length + 1);
    assert.equal(steps.at(-1).checkDigit, Number(digit));
    const visited = steps.slice(0, -1).sort((a, b) => a.position - b.position);
    assert.deepEqual(visited.map(s => s.position), Array.from(payload, (_, i) => i));
    assert.equal(visited.map(s => s.digit).join(''), payload);
    const bad = algorithm.validate(payload + ((Number(digit) + 1) % 10));
    assert.equal(bad.reason, 'checksum');
    assert.equal(bad.expected, digit);
    assert.ok(bad.message);
  });

  test(label + ' rejects malformed input consistently', () => {
    for (const value of [null, undefined, 123, [], {}, '', ' ', '-1', '1.0', '١٢', '０', '12\n']) {
      assert.equal(algorithm.validate(value).reason, 'format');
      assert.equal(algorithm.validateFormat(value, 'payload').valid, false);
      for (const method of ['generate', 'explain', 'calculateCheckDigit']) {
        assert.throws(() => algorithm[method](value), /string of ASCII digits/);
      }
    }
    assert.equal(algorithm.validate('0').reason, 'format');
    if (algorithm.length) {
      for (const delta of [-1, 1]) {
        const bad = '0'.repeat(algorithm.length + delta);
        assert.equal(algorithm.validate(bad).reason, 'format');
        assert.throws(() => algorithm.generate(bad.slice(1)), /exactly/);
      }
    }
    const zeros = '0'.repeat(payload.length);
    assert.ok(algorithm.generate(zeros).startsWith(zeros));
    assert.ok(algorithm.validate(algorithm.generate(zeros)).valid);
  });

  test(label + ' detects all substitutions, including edits to the check digit', () => {
    const original = payload + digit;
    const r = runExperiment(algorithm, original, enumerateMutations(original, ['single']));
    assert.equal(r.totalErrorsTested, 9 * original.length);
    assert.equal(r.checksumRejections, r.totalErrorsTested);
  });
}

test('payload operations expose the arithmetic and table transitions', () => {
  assert.deepEqual(damm.explain('572').steps.map(s => s.after ?? s.checkDigit), [9, 7, 4, 4]);
  // The middle 3 maps to 3 in permutation row 2. Combination row 3, column 3 gives 1.
  assert.deepEqual(verhoeff.explain('236').steps.map(s => s.after ?? s.checkDigit), [3, 1, 2, 3]);
  const { steps } = createLuhn(3).explain('19');
  assert.deepEqual(steps.map(s => s.sum), [9, 10, 10]);
  assert.equal(steps[0].product, 18);
  assert.deepEqual(upca.explain('00000000012').steps.slice(0, 2).map(s => s.contribution), [6, 1]);
});

test('adjacent swaps have the expected exact blind spots for all ordered digit pairs', () => {
  for (const algorithm of [luhn, ean13, upca, verhoeff, damm]) {
    for (let a = 0; a < 10; a++) {
      for (let b = 0; b < 10; b++) {
        if (a === b) continue;
        const payload = '0'.repeat((algorithm.length ?? 13) - 3) + a + b;
        const original = algorithm.generate(payload);
        const modified = payload.slice(0, -2) + b + a + original.at(-1);
        const diff = Math.abs(a - b);
        const slips = (algorithm === luhn && diff === 9)
          || ([ean13, upca].includes(algorithm) && diff === 5);
        assert.equal(algorithm.validate(modified).valid, slips, algorithm.name + ' swap ' + a + b);
      }
    }
  }
});

test('Verhoeff and Damm catch all unequal adjacent swaps throughout a long ID', () => {
  for (const algorithm of [verhoeff, damm]) {
    const n = algorithm.generate('001234567890987654321');
    const r = runExperiment(algorithm, n, enumerateMutations(n, ['adjacent']));
    assert.ok(r.trials.some(t => t.changedPositions.includes(n.length - 1)));
    assert.equal(r.detectionPercentage, 100);
  }
});

test('synthetic ID profiles preserve leading zeros and can enforce a chosen length', () => {
  for (const create of [createDamm, createVerhoeff, createLuhn]) {
    for (const size of [1, 0, -1, null, 2.5, Infinity]) assert.throws(() => create(size), /length/);
    const id = create(4);
    assert.equal(id.generate('000').length, 4);
    assert.equal(id.validate('00000').reason, 'format');
  }
  for (const id of [verhoeff, damm]) {
    for (const body of ['0', '00', '009', '09'.repeat(40)]) assert.ok(id.validate(id.generate(body)).valid);
  }
});
