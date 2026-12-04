import { digitString } from './core.js';
import { labSize, boundedInt } from './limits.js';

export const errorTypes = Object.freeze([
  'single', 'adjacent', 'nonAdjacent', 'double', 'insert', 'delete'
]);
const alphabet = '0123456789';

function checkOriginal(original) {
  labSize(original);
  if (!digitString(original)) throw new TypeError('Original must be a nonempty string of ASCII digits.');
}

// An edit names original positions, so deleting a digit does not mark the whole suffix.
export function applyMutation(original, { type, positions, digits = '' } = {}) {
  checkOriginal(original);
  if (!errorTypes.includes(type)) throw new Error('Unknown mutation type.');
  const pair = ['adjacent', 'nonAdjacent', 'double'].includes(type);
  const last = type === 'insert' ? original.length : original.length - 1;
  if (!Array.isArray(positions) || positions.length !== (pair ? 2 : 1)) {
    throw new Error('Supply ' + (pair ? 'two positions' : 'one position') + ' for ' + type + '.');
  }
  for (const p of positions) {
    if (!Number.isInteger(p) || p < 0 || p > last) throw new RangeError('Position outside the allowed range.');
  }
  const [i, j] = positions;
  if (pair && j <= i) throw new Error('Supply two different positions in increasing order.');
  if (type === 'adjacent' && j !== i + 1) throw new Error('Adjacent swaps need neighboring positions.');
  if (type === 'nonAdjacent' && j < i + 2) throw new Error('Non-adjacent swaps need a gap.');
  const count = { single: 1, double: 2, insert: 1 }[type] ?? 0;
  if (typeof digits !== 'string' || digits.length !== count || /[^0-9]/.test(digits)) {
    throw new Error('Supply exactly ' + count + ' ASCII replacement digits for ' + type + '.');
  }

  const chars = [...original];
  switch (type) {
    case 'single':
    case 'double':
      positions.forEach((p, index) => {
        if (chars[p] === digits[index]) throw new Error('Each substitution must change its digit.');
        chars[p] = digits[index];
      });
      break;
    case 'adjacent':
    case 'nonAdjacent':
      if (chars[i] === chars[j]) throw new Error('Swapping equal digits would leave the number unchanged.');
      [chars[i], chars[j]] = [chars[j], chars[i]];
      break;
    case 'insert':
      chars.splice(i, 0, digits);
      break;
    case 'delete':
      chars.splice(i, 1);
      break;
  }
  return { original, modified: chars.join(''), errorType: type, changedPositions: [...positions] };
}

function checkPopulation(original, types) {
  checkOriginal(original);
  if (!Array.isArray(types) || types.length > errorTypes.length || new Set(types).size !== types.length) {
    throw new Error('Supply an array of distinct mutation types.');
  }
  for (const type of types) if (!errorTypes.includes(type)) throw new Error('Unknown mutation type.');
}

// Yield each legal edit once. Distinct edit positions can produce the same output.
export function* enumerateMutations(original, types = errorTypes) {
  checkPopulation(original, types);
  for (const type of types) {
    for (let i = 0; i < original.length + Number(type === 'insert'); i++) {
      if (type === 'delete') yield { type, positions: [i] };
      else if (type === 'single' || type === 'insert') {
        for (const d of alphabet) {
          if (type === 'insert' || d !== original[i]) yield { type, positions: [i], digits: d };
        }
      } else {
        const first = i + (type === 'nonAdjacent' ? 2 : 1);
        const end = type === 'adjacent' ? Math.min(i + 2, original.length) : original.length;
        for (let j = first; j < end; j++) {
          if (type === 'double') {
            for (const a of alphabet) {
              if (a === original[i]) continue;
              for (const b of alphabet) {
                if (b !== original[j]) yield { type, positions: [i, j], digits: a + b };
              }
            }
          } else if (original[i] !== original[j]) yield { type, positions: [i, j] };
        }
      }
    }
  }
}

// Reservoir sampling gives every eligible edit the same chance without keeping the full list.
export function sampleMutations(original, count, types = errorTypes, random = Math.random) {
  boundedInt(count, 0, 200000, 'Sample size');
  if (count === 0) {
    checkPopulation(original, types);
    return [];
  }
  const sample = [];
  let seen = 0;
  for (const edit of enumerateMutations(original, types)) {
    seen++;
    if (sample.length < count) sample.push(edit);
    else if (count > 0) {
      const draw = random();
      if (!(typeof draw === 'number' && draw >= 0 && draw < 1)) throw new RangeError('Random draw must be in [0, 1).');
      const slot = Math.floor(draw * seen);
      if (slot < count) sample[slot] = edit;
    }
  }
  return sample;
}
