import { createLuhn } from './luhn.js';
import { ean13 } from './ean13.js';
import { upca } from './upca.js';
import { createVerhoeff } from './verhoeff.js';
import { createDamm } from './damm.js';
import { errorTypes, sampleMutations, applyMutation } from './mutations.js';
import { seededRandom } from './random.js';
import { boundedInt } from './limits.js';

// Prepare a common edit schedule on eleven shared payload digits before starting the timers.
export function benchmarkAlgorithms({ seed = 1, cases = 20, perType = 10 } = {}) {
  boundedInt(cases, 1, 100, 'Case count');
  boundedInt(perType, 1, 100, 'Edits per type');
  const random = seededRandom(seed);
  const workload = [];
  for (let i = 0; i < cases; i++) {
    const payload = Array.from({ length: 11 }, () => Math.floor(random() * 10)).join('');
    const edits = errorTypes.flatMap(type => sampleMutations(payload, perType, [type], random));
    workload.push({ payload, edits });
  }
  const rows = [];
  for (const algorithm of [createLuhn(12), ean13, upca, createVerhoeff(12), createDamm(12)]) {
    const prefix = algorithm === ean13 ? '0' : '';
    const schedule = workload.map(({ payload, edits }) => ({
      original: algorithm.generate(prefix + payload),
      edits: edits.map(edit => ({ ...edit, positions: edit.positions.map(i => i + prefix.length) }))
    }));
    const row = { algorithm: algorithm.name, tested: 0, detected: 0, formatRejections: 0, checksumRejections: 0,
      byType: Object.fromEntries(errorTypes.map(t => [t, { tested: 0, detected: 0 }])) };
    const start = performance.now();
    for (const { original, edits } of schedule) {
      for (const edit of edits) {
        const { modified } = applyMutation(original, edit);
        const status = algorithm.validate(modified);
        row.tested++;
        row.byType[edit.type].tested++;
        if (!status.valid) {
          row.detected++;
          row.byType[edit.type].detected++;
          if (status.reason === 'format') row.formatRejections++;
          else row.checksumRejections++;
        }
      }
    }
    row.elapsedMs = performance.now() - start;
    row.detectionPercentage = 100 * row.detected / row.tested;
    rows.push(row);
  }
  return { seed, cases, perType, scope: 'Shared 11-digit payload edits, fixed-length validators', rows };
}
