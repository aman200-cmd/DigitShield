# DigitShield checksum laboratory

[Open the live DigitShield lab](https://incandescent-bunny-e604ff.netlify.app/)

On Windows, double-click **Start DigitShield.cmd** in this folder. It starts the preview on your computer and opens `http://127.0.0.1:5201/`. Keep the launcher window open during the demo. If the preview is already running, use the same address in your existing browser tab. The launcher uses Node.js and npm. For a terminal launch with an existing build, run `npm start`.

For a demo without a server, run `npm run build:offline` after installing the dependencies. Double-click `dist/DigitShield.html` to open the complete lab locally. The file embeds its fonts, 3D scene and calculation worker. Run `node qa/offline.mjs` to check this build in Chrome with networking disabled.

**Every digit matters.** Explore the mathematics behind digital trust. Generate and validate a synthetic identifier, introduce a typing error, then measure what the check digit catches. The official challenge asks students to calculate the final digit, simulate mistakes such as replacements and swaps, and explain both detected and missed errors.

Use **Discover a failure** to reveal an undetected EAN-13 or Luhn swap. Use **Start guided demo** in Instruments for the eight-stage walkthrough. [Three-minute script, architecture, complexity and 20 viva questions](DEMONSTRATION.md) · [Implementation and verification record](IMPLEMENTATION_STATUS.md)

## Run the website

From this directory, install the locked dependencies with `npm ci` and start the local lab with `npm run dev -- --host 127.0.0.1 --port 5173`. Open the local address printed by Vite. Use `npm run build` to produce a static website in `dist/` and `npm run preview` to test that build. The site bundles Three.js and its fonts locally.

Home shows one station per digit around the checksum orbit. Open its controls to switch between all five algorithms. The barcode and card laboratories each have their own independent specimen. Type a synthetic identifier to validate it, or select Generate and enter its payload. Click a digit to inspect the arithmetic. Drag one register digit onto another to swap them, or use Swap with neighbor from the keyboard. The barcode beam illustrates the encoded bars. The card can flip over and separate its layers during Luhn playback.

The error chamber compares two known missed swaps and accepts all six manual edits. Its position labels start at one. The workbench’s manual trial form labels its zero-based positions explicitly. Experiment Studio, Algorithm Arena, Recovery Laboratory and Advanced Research share the worker-backed instruments. Select a measured heatmap cell or comparison bar for its underlying counts.

For browser regression checks, build the offline file, then run `node qa/benches.mjs` and `node qa/offline.mjs`. The former checks both interactive benches, all six chamber edits, the research rooms, and flat fallbacks. Run `node qa/review.mjs` to save screenshots at four viewport sizes.

The instruments run the engine in a dedicated browser worker. Switching tools or editing inputs cancels pending work. Use the step slider or calculation table to inspect each weighted contribution or table transition. The engine and website use synthetic inputs in memory. Reloading the page clears the workbench.

The specimen selector also provides a synthetic Luhn card, a UPC-A barcode and state registers for Verhoeff and Damm. Validation, generation, analysis and mutation results update the model. Short Luhn specimens use an explicit complete length. The workbench's mutation budget is at most 25,000 events. Reports count distinct outputs separately, retain the first 200 rows, paginate ten at a time and provide up to five illustrative misses. JSON exports omit identifiers and include reproducible configuration and aggregate counts.

## Production verification and privacy

Run `npm test` for the mathematical and frontend regressions. To exercise the production site in installed Google Chrome, run `npm run build` and `npm run preview -- --port 5175 --strictPort`, then `npm run test:browser` from a second terminal. Set `DIGITSHIELD_URL` to use another local production preview. The browser suite exercises genuine interactions, CSP, export counts, cancellation, storage, network destinations and graphics fallback.

All calculation and rendering code runs locally. The only persistent preference is the CRT switch. There is no account service, database, telemetry, camera input or ingestion endpoint. Serve only the contents of `dist/` in production. The Vite preview sets CSP, frame restrictions, MIME sniffing protection, referrer and feature policies. Static hosts that understand `_headers` can use the emitted file. Other hosts need equivalent response-header configuration and HTTPS. Inline styles support live mathematical graphics. Scripts and fonts are restricted to the same origin. Do not publish the development checkout.

Run `node --test` from this directory (verified with Node.js 24). The modules under `src/` also work as browser ES modules. All inputs, intermediate results and reports stay in memory. Use invented digit strings for every card or ID experiment.

## A two-minute demonstration

Save the following lines as `demo.mjs` alongside this guide and run `node demo.mjs`.

```js
import { ean13, enumerateMutations, runExperiment } from './src/index.js';
const payload = '000000000051';
const original = ean13.generate(payload);
console.table(ean13.explain(payload).steps);
const swaps = enumerateMutations(original, ['adjacent']);
const report = runExperiment(ean13, original, swaps);
console.table(report.trials);
console.log(report.errorsDetected, report.totalErrorsTested, report.detectionPercentage);
```

Look at the swap between the last leading zero and the five. One position has weight 1 and the other has weight 3. Moving five units between those positions changes the sum by ten. The final decimal digit of the sum stays the same, so the swapped barcode passes.

## How the mathematics works

The **payload** is the part before the final check digit. Validation removes that last digit, calculates what belongs there from the remaining digits and compares the two.

| Algorithm | Complete length in this lab | How to calculate the check digit |
| --- | --- | --- |
| Luhn | 16 by default. Use `createLuhn(length)` for a different synthetic profile. | Read the payload from the right. Double the first digit you visit and every other digit after it. If doubling produces two digits, add them together (equivalently, subtract 9). Add all contributions. The check digit brings the sum up to a multiple of 10. |
| EAN-13 | 13 | Starting at the right of the 12-digit payload, multiply alternately by 3 and 1. Add the products. Append the digit that makes the sum a multiple of 10. |
| UPC-A | 12 | Apply the same rule to the 11-digit payload. Counting from the right keeps the weight next to the check digit equal to 3 for both barcode formats. |
| Verhoeff | At least 2. Use `createVerhoeff(length)` for fixed-length IDs. | Start with state 0 and read right to left. A repeating eight-row table relabels each digit according to position. A second table combines the current state with that relabeled digit. The inverse table gives the check digit that cancels the final state. The check-digit slot occupies position zero in this cycle. |
| Damm | At least 2. Use `createDamm(length)` for fixed-length IDs. | Start in row 0. Read each payload digit from the left and use it as the column. The table entry tells you the next row. Append the final row number. Reading that digit takes you to a diagonal entry, and every diagonal entry is zero. |

For a Damm example, reading `572` visits rows 9, 7 and 4. The completed number is `5724`. For a Luhn example, doubling 9 contributes 9 and doubling 0 contributes 0. Swapping adjacent 0 and 9 therefore preserves their combined contribution in either order.

The two barcode lengths follow the GS1 identifier formats. The Verhoeff permutation, combination and inverse tables can be checked against the Apache implementation. [GS1 General Specifications](https://ref.gs1.org/standards/genspecs/21.0.1/#page=33) · [Apache Commons Validator](https://commons.apache.org/proper/commons-validator/xref/org/apache/commons/validator/routines/checkdigit/VerhoeffCheckDigit.html)

## Calling the engine

Import an algorithm from `src/index.js`. It exposes the following methods.

| Method | Result |
| --- | --- |
| `validateFormat(value, part)` | Returns `{ valid, message }` after checking ASCII digits and length. Choose `'payload'` or the default `'complete'`. Spaces, separators, and numeric input fail explicitly. |
| `calculateCheckDigit(payload)` | Returns one digit as a string. |
| `generate(payload)` | Appends the calculated digit and returns the complete string, including leading zeros. |
| `explain(payload)` | Returns the payload, complete number, check digit, one step per input digit in calculation order and a final step. Positions count from zero on the left. Weighted steps expose products and running sums. Table steps expose the state before and after each lookup. |
| `validate(complete)` | Returns validity, a message and a reason (`format`, `checksum` or `null`). After format validation succeeds, the result includes the expected and actual final digits. |

Calculation, generation and explanation throw a descriptive error on invalid payloads. To explain a complete number, check its format first, then call `explain(complete.slice(0, -1))` and compare the result to the supplied last digit. The length factories take the full length including the check digit. A successful validation establishes arithmetic consistency only.

## Designing an experiment

`applyMutation(original, edit)` applies one manual edit and reports the original, modified string, error type and edited positions. Positions count from zero on the original string. An insertion position is the gap before that digit, including the gap at the end. A deletion records the removed digit's original index.

| Edit type | Example edit object | Action |
| --- | --- | --- |
| Single substitution | `{ type: 'single', positions: [0], digits: '8' }` | Replace one digit. |
| Adjacent transposition | `{ type: 'adjacent', positions: [0, 1] }` | Exchange neighboring digits. |
| Non-adjacent transposition | `{ type: 'nonAdjacent', positions: [0, 2] }` | Exchange digits with a gap between them. |
| Double substitution | `{ type: 'double', positions: [0, 2], digits: '83' }` | Replace both specified digits in order. |
| Insertion | `{ type: 'insert', positions: [0], digits: '8' }` | Add one digit. |
| Deletion | `{ type: 'delete', positions: [0] }` | Remove one digit. |

Give position pairs in increasing order. Each substitution must change its position and swapped digits must differ. Invalid manual edits throw an error.

- **Manual.** Pass an array of edit objects to `runExperiment(algorithm, original, edits)`. Each item is one trial.
- **Exhaustive.** Omit `edits` to test all six types, or pass `enumerateMutations(original, types)` for a selection. This generator produces one eligible operation at a time, including operations on the check digit. Deleting either of two identical neighboring digits counts as two typing errors because the edited positions differ.
- **Random.** Pass `sampleMutations(original, count, types)` as the edits. It scans the eligible operations once and keeps a uniform sample without replacement. Every operation has equal probability, so types with many operations occur more often. Requesting more than the population returns the whole population. A fourth argument can supply a reproducible random-number function returning values in [0, 1).

`runExperiment` requires a valid original. Each trial records whether validation caught the edit and the reason. Format failures and checksum failures add up to all detected errors. A format failure counts as detected even though the checksum was never evaluated. Detection percentage is 100 times detected divided by tested, or `null` when there are no eligible trials.

To limit memory during a large run, pass `{ includeTrials: false, exampleLimit: 3 }` as the fourth argument. Totals still include every trial. By default the report includes all trials and up to five undetected examples. Double substitutions alone produce 81 alternatives per pair of positions, so exhaustive experiments grow quickly with identifier length.

## Phase 2 verification and integration

Run `node --test` for the complete suite and `node examples/phase2.mjs` for a live demonstration of all seven advanced features. Both run offline. The public entry point is `src/index.js`. All positions are zero-based. A percentage is on a scale of 0 to 100. An empty set of eligible edits has a null percentage.

### Public functions

| Call | What the caller receives |
| --- | --- |
| `findCounterexamples(algorithm, original, { types = ['adjacent'], mode = 'exhaustive', sampleSize = 100, seed = 1, exampleLimit = 3 } = {})` | Searches a supplied valid string. Returns the mode, number tested, number undetected and up to the requested number of examples with both calculations. Exhaustive mode finishes every selected edit even after filling the example list. Random mode tests a sample without replacement and returns the seed and requested sample size. |
| `analyzeError(algorithm, original, modified)` | Requires a valid original and a changed value. Returns both calculations, verdict, reason and readable explanation. Weighted traces expose each contribution, the total including the supplied check digit, signed change and normalized modulo-10 change. Table traces show states before and after lookups. The changes list aligns corresponding calculation steps in traversal order. A format rejection has an empty edited trace. |
| `recoverDigits(algorithm, pattern)` | Replaces one to four question marks with every digit combination. Returns the pattern, assignments tested and all checksum-valid completions, including strings starting with zero. A missing final check digit is allowed. |
| `suggestCorrections(algorithm, original)` | For an invalid numeric identifier, tests every one-digit replacement and every unequal neighboring swap. Returns the initial validation status, number tested, candidate mutations and a message explaining uncertainty. A malformed or wrong-length input yields zero trials under these numeric edit rules. |
| `benchmarkAlgorithms({ seed = 1, cases = 20, perType = 10 } = {})` | Returns configuration and five rows with operation counts, detection percentage, per-type counts, format and checksum rejections and elapsed milliseconds. |
| `adjacentHeatmap(algorithm, originals)` | Tests all unequal adjacent swaps in an array of valid synthetic identifiers, including the check-digit boundary. Returns a 10-by-10 matrix indexed by original left/right digit, per-position counts indexed by the left position, and a total. Each bucket gives tested, missed and observed vulnerability percentage. Duplicate inputs act as repeated observations. |
| `createCustomChecksum(a, b, length?)` | Creates an algorithm with the same five methods as the built-ins. Starting next to the check digit, payload weights alternate a, b, a, b. Each weight is an integer from 1 to 9. The check digit has weight 1. |
| `optimizeWeights({ length = 12, objective = 'balanced', scope = 'complete' } = {})` | Returns all 81 ordered pairs ranked by theoretical percentage, plus all pairs tied for first. Objectives are single, adjacent or balanced. Rank on payload or complete identifiers. Each row also reports rates for edits involving the check digit. |
| `seededRandom(seed)` | Returns a deterministic function producing a number in [0, 1). The seed is an unsigned 32-bit integer. It is intended for repeatable experiments. |

The original mutation and experiment functions remain available. `runExperiment(algorithm, original, edits?, { exampleLimit, includeTrials, maxTrials } = {})` now throws on exceeding its trial budget. It never returns a partial report labeled exhaustive.

### How to interpret the results

**Matching a benchmark.** Each synthetic case supplies eleven shared payload digits. EAN-13 prepends a fixed zero. The other algorithms use a 12-digit complete profile. Every algorithm receives the same edits in the shared region, including the same replacement digits. The benchmark samples up to the requested count per error type per case, so short populations can reduce the total. Insertion at the last shared gap inserts before the check digit. Insertions and deletions fail the fixed-length gate. The timer covers mutation application, validation and counting. Generating inputs and sampling the shared schedule happen outside the timer. Seeded counts reproduce exactly. Timings vary with runtime warm-up, system load and algorithm order.

**Reading a heatmap.** A 100% cell with one trial means one observed miss. A null cell has no observations. The diagonal is always empty because swapping identical digits leaves the identifier unchanged. Corpus choice determines which pairs and positions receive coverage.

**Optimizing a checksum.** The theoretical model gives every payload of the selected length equal probability, including leading zeros. It counts each actual substitution or unequal adjacent swap at each eligible position. A single replacement changes the weighted sum by the weight times the digit difference. A swap changes it by the difference between the two weights times the digit difference. If that change is divisible by ten the edit passes. For a multiplier w there are gcd(w,10) − 1 nonzero differences modulo ten that escape detection.

The final digit is determined by the payload, so the optimizer calculates boundary swaps separately. It enumerates the last payload digit and the possible weighted remainders of the preceding digits. Uniform decimal inputs make those remainders uniform over the multiples of their weights' common divisor with ten. Aggregating their eligible swaps gives the complete-number rate. The balanced objective averages the single and adjacent percentages equally. A real population of typing errors may have a different mix. The regression suite checks all 81 weight pairs against direct enumeration of every valid three- and four-digit code.

**Work limits.** Experimental originals and recovery patterns have a 64-character ceiling. A single insertion can produce a 65-character edited value. Recovery tests at most 10,000 assignments. Random counterexample searches allow 10,000 sampled edits and 50 retained explanations. Reservoir sampling still scans the bounded edit population. Heatmaps allow 1,000 inputs. Benchmarks allow 100 cases and 100 edits per type per case. Optimization supports complete lengths 3 through 64, ensuring at least one payload-only adjacent pair. The general experiment and sampler cap trials or sample size at 200,000. For large runs, aggregate-only reports reduce memory. These synchronous computations may occupy a future UI thread.

### Independent checks

The audit uses fixed examples, left-to-right position probes and full-number arithmetic. The Luhn patent's seven-digit example appends 4, and prepending zero provides a parity check. Separate probes cover every digit at every payload position for lengths 2 through 22. The GS1 tests probe each weight separately for both lengths. [Luhn patent](https://patents.google.com/patent/US2950048A/en) · [GS1 check-digit calculation](https://ref.gs1.org/standards/genspecs/23.0.0/#page=471)

Damm's 100 published transitions are reached by selecting a prefix for each row. The Verhoeff tests reconstruct multiplication from rotations and reflections of a pentagon, and apply the basic permutation repeatedly. They exercise all 100 multiplication entries, 80 permutation entries and 10 inverses. The fixed examples include Damm 5724 and Verhoeff 12340. [Damm reference implementation](https://sources.debian.org/src/python-stdnum/1.5-1/stdnum/damm.py) · [Verhoeff tables](https://commons.apache.org/proper/commons-validator/xref/org/apache/commons/validator/routines/checkdigit/VerhoeffCheckDigit.html) · [Verhoeff reference vector](https://arthurdejong.org/python-stdnum/doc/1.17/stdnum.verhoeff)

For a string of length n, there are 9n single substitutions, 81 times n(n−1)/2 double substitutions, 10(n+1) insertions and n deletions. The number of unequal pairs is n(n−1)/2 minus the sum of f(f−1)/2 over digit frequencies f. Subtracting the unequal neighboring pairs gives the count of non-adjacent swaps. Tests compare these formulas to emitted edits and verify which positions changed.
