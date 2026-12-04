import { makeAlgorithm } from './core.js';

const combine = [
  '0123456789', '1234067895', '2340178956', '3401289567', '4012395678',
  '5987604321', '6598710432', '7659821043', '8765932104', '9876543210'
];
const permute = [
  '0123456789', '1576283094', '5803796142', '8916043527',
  '9453126870', '4286573901', '2793806415', '7046913258'
];
const inverse = '0432156789';

// Read from the right. Row zero of the permutation is reserved for the future check digit.
function compute(payload, steps) {
  let state = 0;
  for (let position = payload.length - 1; position >= 0; position--) {
    const digit = Number(payload[position]);
    const row = (payload.length - position) % 8;
    const mapped = Number(permute[row][digit]);
    const before = state;
    state = Number(combine[before][mapped]);
    steps?.push({ operation: 'permute-and-combine', position, digit, row, mapped, before, after: state });
  }
  const checkDigit = Number(inverse[state]);
  steps?.push({ operation: 'inverse', state, checkDigit });
  return String(checkDigit);
}
export function createVerhoeff(length) { return makeAlgorithm('Verhoeff', compute, length); }
export const verhoeff = createVerhoeff();
