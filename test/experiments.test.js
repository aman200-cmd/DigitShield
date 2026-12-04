import test from 'node:test';
import assert from 'node:assert/strict';
import { applyMutation, enumerateMutations, sampleMutations, runExperiment, luhn,
  ean13, damm, errorTypes } from '../src/index.js';

const examples = [
  ['single', [0], '2', '201'], ['adjacent', [1, 2], '', '010'],
  ['nonAdjacent', [0, 2], '', '100'], ['double', [0, 2], '24', '204'],
  ['insert', [3], '0', '0010'], ['insert', [0], '9', '9001'], ['delete', [0], '', '01']
];
for (const [type, positions, digits, modified] of examples) {
  test('manual ' + type + ' at ' + positions, () => {
    assert.deepEqual(applyMutation('001', { type, positions, digits }),
      { original: '001', modified, errorType: type, changedPositions: positions });
  });
}

test('manual edits reject unchanged digits, wrong shapes, and out-of-range positions', () => {
  for (const [type, positions, digits] of [
    ['single', [1], '0'], ['single', [-1], '9'], ['single', [1.5], '9'],
    ['single', [0], 9], ['insert', [4], '1'], ['delete', [3]], ['adjacent', [0, 1]],
    ['nonAdjacent', [0, 1]], ['adjacent', [0, 2]], ['double', [0, 2], '02'],
    ['double', [1, 1], '23'], ['double', [2, 1], '23'], ['single', [], '1'],
    ['delete', [0], '1'], ['mystery', [0]], ['single', [0], '２']
  ]) assert.throws(() => applyMutation('001', { type, positions, digits }));
  assert.throws(() => applyMutation(123, {}), /string/);
});

test('exhaustive enumeration covers every changed operation once, including end positions', () => {
  const n = '001';
  const expected = [27, 1, 1, 243, 40, 3];
  errorTypes.forEach((type, i) => {
    const edits = [...enumerateMutations(n, [type])];
    assert.equal(edits.length, expected[i]);
    assert.equal(new Set(edits.map(e => JSON.stringify(e))).size, expected[i]);
    assert.ok(edits.every(e => applyMutation(n, e).modified !== n));
  });
  assert.throws(() => [...enumerateMutations(n, ['insert', 'insert'])], /distinct/);
  assert.throws(() => [...enumerateMutations(n, ['other'])], /Unknown/);
  assert.deepEqual([...enumerateMutations('1', ['double', 'adjacent', 'nonAdjacent'])], []);
});

test('random sample consists of distinct eligible edits and supports reproducible draws', () => {
  const types = ['single', 'insert'];
  const all = [...enumerateMutations('01', types)];
  const subset = sampleMutations('01', 9, types, () => 0.25);
  assert.equal(subset.length, 9);
  assert.equal(new Set(subset.map(e => JSON.stringify(e))).size, 9);
  for (const e of subset) assert.ok(all.some(a => JSON.stringify(a) === JSON.stringify(e)));
  assert.deepEqual(subset, sampleMutations('01', 9, types, () => 0.25));
  assert.deepEqual(sampleMutations('01', 100, types), all);
  assert.deepEqual(sampleMutations('00', 2, ['adjacent']), []);
  assert.deepEqual(sampleMutations('01', 0), []);
  for (const size of [-1, 1.2, NaN]) assert.throws(() => sampleMutations('0', size), /size/);
  for (const draw of [-1, 1, NaN]) assert.throws(() => sampleMutations('0', 1, types, () => draw), /draw/);
});

test('mixed manual report accounts for caught and missed errors', () => {
  const n = luhn.generate('09'.padEnd(15, '0'));
  const r = runExperiment(luhn, n, [
    { type: 'adjacent', positions: [0, 1] }, { type: 'delete', positions: [0] },
    { type: 'single', positions: [1], digits: '8' }
  ]);
  assert.deepEqual(r.trials.map(t => t.reason), [null, 'format', 'checksum']);
  assert.deepEqual([r.totalErrorsTested, r.errorsDetected, r.errorsUndetected,
    r.formatRejections, r.checksumRejections], [3, 2, 1, 1, 1]);
  assert.deepEqual(r.undetectedExamples, [r.trials[0]]);
  assert.equal(r.detectionPercentage, 200 / 3);
});

test('empty, invalid, bounded and random experiment reports', () => {
  const n = damm.generate('00');
  const empty = runExperiment(damm, n, enumerateMutations(n, ['adjacent']));
  assert.equal(empty.detectionPercentage, null);
  assert.equal(empty.totalErrorsTested, 0);
  assert.throws(() => runExperiment(damm, '01'), /valid original/);
  assert.throws(() => runExperiment(ean13, '1'), /valid original/);
  assert.throws(() => runExperiment(damm, n, [], { exampleLimit: -1 }), /limit/);
  const full = runExperiment(damm, n);
  assert.equal(full.errorsDetected + full.errorsUndetected, full.totalErrorsTested);
  assert.equal(full.formatRejections, 0);
  assert.ok(full.errorsUndetected > 1);
  const compact = runExperiment(damm, n, undefined, { exampleLimit: 1, includeTrials: false });
  assert.equal(compact.undetectedExamples.length, 1);
  assert.equal(compact.totalErrorsTested, full.totalErrorsTested);
  assert.equal(compact.trials, undefined);
  const random = runExperiment(damm, n, sampleMutations(n, 10, ['single']));
  assert.equal(random.checksumRejections, 10);
});
