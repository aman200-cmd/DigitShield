import { makeAlgorithm } from './core.js';
import { boundedInt } from './limits.js';

// a is the multiplier nearest the check digit, b is the next. The check digit has weight 1.
export function createCustomChecksum(a, b, length) {
  boundedInt(a, 1, 9, 'First weight');
  boundedInt(b, 1, 9, 'Second weight');
  return makeAlgorithm('Alternating ' + a + '/' + b, (payload, steps) => {
    let sum = 0;
    for (let offset = 0; offset < payload.length; offset++) {
      const position = payload.length - 1 - offset;
      const digit = Number(payload[position]);
      const weight = offset % 2 ? b : a;
      const product = digit * weight;
      sum += product;
      steps?.push({ operation: 'add', position, digit, weight, product, contribution: product, sum });
    }
    const checkDigit = (10 - sum % 10) % 10;
    steps?.push({ operation: 'complement', sum, modulus: 10, checkDigit });
    return String(checkDigit);
  }, length);
}

function gcd(a, b) { return b ? gcd(b, a % b) : a; }

// For each old digit, nine changes are possible. gcd(w,10)-1 of those give zero change mod 10.
function detectedPairs(weight) { return 10 * (10 - gcd(Math.abs(weight), 10)); }
function percentage(caught, tested) { return tested ? 100 * caught / tested : null; }

function evaluate(a, b, length) {
  const n = length - 1;
  const singles = Math.ceil(n / 2) * detectedPairs(a) + Math.floor(n / 2) * detectedPairs(b);
  const swaps = (n - 1) * detectedPairs(a - b);

  // Other payload digits give a uniform residue over multiples of this divisor.
  // For two payload digits only b occurs in the prefix; longer prefixes also contain a.
  const divisor = n === 2 ? gcd(b, 10) : gcd(gcd(a, b), 10);
  let eligible = 0;
  let caught = 0;
  for (let k = 0; k < 10; k++) {
    const prefix = k * divisor % 10;
    for (let d = 0; d < 10; d++) {
      const check = (10 - (prefix + a * d) % 10) % 10;
      if (d === check) continue;
      eligible++;
      if ((prefix + a * check + d) % 10 !== 0) caught++;
    }
  }
  return {
    a, b,
    payload: { single: percentage(singles, n * 90), adjacent: percentage(swaps, (n - 1) * 90) },
    checkDigit: { single: 100, adjacent: percentage(caught, eligible) },
    complete: { single: percentage(singles + 90, length * 90),
      adjacent: percentage(swaps + caught, (n - 1) * 90 + eligible) }
  };
}

// Rank all ordered pairs. Equal scores share first place; stable enumeration breaks display ties.
export function optimizeWeights({ length = 12, objective = 'balanced', scope = 'complete' } = {}) {
  boundedInt(length, 3, 64, 'Complete length');
  if (!['single', 'adjacent', 'balanced'].includes(objective)) throw new Error('Unknown optimization objective.');
  if (!['payload', 'complete'].includes(scope)) throw new Error('Choose payload or complete scope.');
  const rankings = [];
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 9; b++) {
      const row = evaluate(a, b, length);
      const rates = row[scope];
      row.score = objective === 'balanced' ? (rates.single + rates.adjacent) / 2 : rates[objective];
      rankings.push(row);
    }
  }
  rankings.sort((x, y) => y.score - x.score);
  return { length, objective, scope, rankings, best: rankings.filter(row => row.score === rankings[0].score) };
}
