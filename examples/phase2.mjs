// All examples are synthetic. Run with node examples/phase2.mjs from the project directory.
import { ean13, verhoeff, damm, findCounterexamples, recoverDigits, suggestCorrections,
  analyzeError, adjacentHeatmap, benchmarkAlgorithms, optimizeWeights } from '../src/index.js';

const barcode = ean13.generate('000000000051');
const search = findCounterexamples(ean13, barcode);
const example = search.examples[0];
console.log('Exhaustive adjacent swaps', search.tested, 'tested,', search.undetected, 'missed.');
console.log(example.original, '→', example.modified, 'at', example.changedPositions);
console.log(example.analysis.explanation);
const random = findCounterexamples(ean13, barcode, { mode: 'random', sampleSize: 2, seed: 42 });
console.log('Random adjacent swaps', random.tested, 'tested,', random.undetected, 'missed.');
console.log('Verhoeff recovery', recoverDigits(verhoeff, '2?63'));
const corrections = suggestCorrections(damm, '5274');
console.log('Possible repairs for 5274', corrections.candidates.map(c => c.modified), corrections.message);
console.log(analyzeError(damm, '5724', '5274').explanation);
const heat = adjacentHeatmap(ean13, [barcode]);
console.log('Observed 05 swaps', heat.matrix[0][5], 'left position 9', heat.positions[9]);
const optimization = optimizeWeights();
console.log('Balanced optimum, length 12', optimization.best.map(r => [r.a, r.b]), optimization.best[0]);
const benchmark = benchmarkAlgorithms({ seed: 42, cases: 20, perType: 10 });
console.log('Matched benchmark', benchmark.scope, 'seed', benchmark.seed);
console.table(benchmark.rows.map(({byType, ...row}) => row));
