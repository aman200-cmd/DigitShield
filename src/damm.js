import { makeAlgorithm } from './core.js';

const table = [
  '0317598642', '7092154863', '4206871359', '1750983426', '6123045978',
  '3674209581', '5869720134', '8945362017', '9438617205', '2581436790'
];

// Each digit selects a column. The entry in the current row becomes the next row.
function compute(payload, steps) {
  let state = 0;
  for (let position = 0; position < payload.length; position++) {
    const before = state;
    const digit = Number(payload[position]);
    state = Number(table[before][digit]);
    steps?.push({ operation: 'lookup', position, digit, before, after: state });
  }
  // Every diagonal entry is zero, so appending the current state finishes in row zero.
  steps?.push({ operation: 'diagonal', state, checkDigit: state });
  return String(state);
}
export function createDamm(length) { return makeAlgorithm('Damm', compute, length); }
export const damm = createDamm();
