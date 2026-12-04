# Three minutes at the bench

Open the packaged `DigitShield.html` directly, or run `npm run dev -- --host 127.0.0.1 --port 5173` and open the printed address. Once dependencies are installed, the demonstration needs no external service. If the graphics driver fails, continue with the flat specimen and the same instruments. A console-only fallback is `node examples/phase2.mjs`.

| Time | Action | What to explain |
|---|---|---|
| 0:00–0:30 | Select EAN-13 on the optical bench. Advance one digit, explode the specimen and play its calculation. | The first barcode digit is encoded by the parity of six symbols. Alternating weights turn the twelve payload digits into one expected check digit. |
| 0:30–1:10 | Open Try the invisible swap. Swap the highlighted 0 and 5. Restore them, then choose Luhn and swap 0 and 9. | The EAN payload sum goes from 8 to 18. Adding the supplied 2 gives 10 and 20. For generic Luhn, both 1099 and 1909 total 20. |
| 1:10–2:30 | In Experiment Studio, start the guided demo. Advance through generation, arithmetic, substitution, counterexample, explanation and exhaustive trials. | A single replacement is caught. A passing mutation is a real missed error. A 13-digit code has 117 possible single substitutions. |
| 2:30–3:00 | Show comparison and recovery. Exit the demo. | The benchmark reuses the same payload edits. The mask tests every allowed completion. A successful checksum alone cannot identify the original. |

## Architecture in a minute

Input strings enter the form unchanged. A disposable module worker calls one of ten instrument adapters, which call the existing mathematical modules. Weighted algorithms emit contribution steps. Table algorithms emit state transitions. The UI renders these records. The Three.js model and error chamber use the same engine. Only the CRT preference survives refresh. Calculator results and experiment examples stay in memory. A user-triggered JSON download contains aggregate counts and experiment settings.

## Twenty viva questions

1. **Why strings?** Leading zeros carry positional meaning. Long numeric values can also exceed JavaScript's exact integer range.
2. **Where does the check digit go?** The engine generates the payload's expected digit and appends it on the right.
3. **How does validation work?** Check the format, recalculate from the payload and compare the expected and supplied final digits.
4. **How does Luhn handle a product of 18?** Its decimal digits sum to 9. Subtracting 9 gives the same result for any doubled product above 9.
5. **Why count from the right?** The multiplier next to the check digit stays fixed as payload length changes.
6. **How do EAN-13 and UPC-A differ?** They have twelve and eleven payload digits respectively. They use the same right-aligned 3,1 weight pattern.
7. **What is the first EAN symbol?** The leading digit selects the parity pattern of the next six symbols. It has no separate seven-module symbol.
8. **Why can EAN miss a swap?** The sum changes by the difference in weights times the difference in digits. A difference of five gives a multiple of ten.
9. **Why does Luhn miss 09 ↔ 90?** The doubling transformation maps 0 to 0 and 9 to 9. Switching which one is doubled preserves their total.
10. **What does Damm track?** One table state. The current state selects the row and the next digit selects the column.
11. **What does Verhoeff add?** A position-dependent permutation before combining the digit with the current state. An inverse supplies the final check digit.
12. **Are all swaps detected?** Damm and Verhoeff detect unequal adjacent swaps. More distant exchanges depend on the algorithm and identifier.
13. **Why exclude identical swaps?** The observed string would be unchanged. Counting them would artificially inflate the missed-error rate.
14. **How many double substitutions exist?** Choose two positions and one of nine different digits at each. The count is 81 × n(n−1)/2.
15. **Why are unique outputs and events different?** Removing either of two identical neighbors produces the same output through different edits.
16. **What is the detection denominator?** All eligible tested mutation events, counting length-based rejections as detected. Empty sets have an undefined percentage.
17. **Does an empty random search prove a guarantee?** No. It describes only the sampled edits. An exhaustive search also has a specified finite domain.
18. **How does recovery scale?** With k missing digits, at most ten to the power k assignments must be checked. The UI limits k to four.
19. **Why a worker?** It protects the interaction thread during bounded experiments. Cancellation terminates the worker and discards its pending result.
20. **What does a passing checksum establish?** Arithmetic consistency. Ownership, identity, product registration and authenticity require separate evidence.

## Time and space

For n digits, validation and generation take O(n) time. An explanation retains O(n) steps. An exhaustive double-substitution run has O(n²) candidate edits and takes O(n³) time when each changed string is built and checked. The experiment studio bounds work to 25,000 events, keeps at most 200 display rows and retains distinct strings while counting unique outputs. Random reservoir sampling scans its bounded population. Recovery takes O(10^k × n) time plus storage for valid completions.
