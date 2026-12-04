# DigitShield implementation status

## Ready for the local demonstration

The Vite development site uses http://127.0.0.1:5173/. The tested production preview uses http://127.0.0.1:5175/. Start with Discover a failure, then use Start guided demo in Instruments. The three-minute narrative, complexity analysis and 20 viva answers are in DEMONSTRATION.md.

## Completed

- Preserved the mathematical engine, ten scientific instruments, known-answer vectors and all existing tests. Added a per-trial observer to the experiment engine for bounded reporting. The audit found no checksum arithmetic defect.
- Implemented the amber visual system, locally bundled type, optional CRT effects, GSAP transitions, responsive workbench and accessible text equivalents.
- Implemented live Three.js barcode, synthetic card and table-state specimens. Calculation playback, digit inspection, error introduction, rotation, reset and exploded views operate on engine-backed profiles. The barcode uses real EAN encoding, with UPC-A represented by leading-zero EAN-13.
- Built an animated failure chamber for EAN-13 0000000000512 and generic Luhn 1099. Separate readings show payload sum, supplied digit and remainder.
- Added eligibility scope, optional complete length, workload limit, cancellation, progress updates, distinct outputs, execution time, retained-row filtering, pagination, manual edit replays and aggregate JSON exports.
- Added category breakdowns to matched benchmarks, finite-search explanations, example reset, the eight-stage walkthrough and a console-only demonstration fallback.
- Added origin-scoped production security headers, font licenses, privacy documentation and repeatable browser checks.

## Architecture and checkpoint

The project is an untracked subdirectory beneath a wider Git root with no available commits. A source-only recovery archive was created before substantial edits at workspace work/before-master.zip. No user history was rewritten. Workers isolate expensive experiments; changing inputs, changing tools or cancelling a run terminates the current worker. A job identity check prevents stale results from replacing a newer reading. User-entered values stay in memory. Only ds-crt is persisted. Downloaded reports contain aggregate counts and configuration.

## Changed files

Landing page and styles: index.html, ui/style.css, ui/phosphor.css, public/digitshield.svg. Scene and exhibits: ui/specimen.js and ui/exhibits.js. Workbench: ui/app.js, ui/instruments.js, ui/results.js, ui/worker.js and src/experiment.js. Build and packaging: package.json, package-lock.json, vite.config.js, .gitignore and public/licenses/. Tests: test/master.test.js and qa/browser.mjs. Documentation: README.md, DEMONSTRATION.md and this file. Screenshot evidence is in the neighboring DigitShield-previews directory.

Added GSAP, Unbounded, Space Mono, VT323 and the Playwright Core development dependency. Retained Three.js and Space Grotesk. Removed the superseded IBM Plex Mono package.

## Bugs, risks and verification

| Severity | Area and condition | Impact and resolution | Verification |
|---|---|---|---|
| Low | ui/app.js worker completion during rapid submissions or navigation | An old completion could act on the current worker reference. Bound completions to their originating job. | Double-submit, cancel and change-tool production checks passed. |
| Low | vite.config.js and bundled CSS under same-origin font policy | An inlined small font was blocked. Explicit Latin WOFF2 resources and asset inlining disabled. | Final production run observed zero console errors. |
| Low | index.html browser icon request | Production smoke test reported a missing resource. Added a local icon. | Final clean-console regression passed. |
| Low | Payload-only insertion experiments | An insertion gap immediately before the check digit must be counted. Enumerate on the payload and apply edits to the complete string. | 130 events and retained check digit verified for a 12-digit payload. |
| Usability | Narrow viewport and tablet composition | The initial mobile model was too small and the headline words crowded together. Increased stage height, loosened type and adjusted tablet proportions. | Screenshot inspection before and after refinement. |

## Test and audit record

- Baseline suite: 55 passed, 0 failed. Baseline build and all ten instrument smoke checks passed.
- Final suite: 61 passed, 0 failed, 0 skipped (1.75 seconds on the final run). Includes original independent table, parity, checksum and mutation-count tests; new coverage includes short Luhn profiles, identifier length caps, unique insertion outputs, excluded check positions, bounded rows, empty sets and markup escaping.
- Final Vite build: 37 modules in 3.55 seconds. Main JavaScript 39.08 kB gzip, lazy specimen 126.02 kB gzip and worker 17.23 kB before compression. These are build measurements, not GPU timings.
- Browser: all ten instruments exercised. Separate production suite passed five scene profiles, CRT persistence, playback and rotation, both swaps, all eight demo stages, malformed input handling, rapid changes, cancellation, filtering, paging and exported counts. Initialization failure and simulated WebGL context loss both reached a working flat fallback.
- Visual checks: baseline, first amber pass, refined hero and workbench. Captured 1920×1080, 1440×900, 768×1024 and 390×844. Additional 320-pixel overflow check passed. The second refinement added the calculation probe, simplified secondary controls and gave the error chamber explicit mathematical readings.
- Security: npm audit returned zero known advisories. Production checks observed no off-origin requests or input submissions. Browser storage contained only the CRT setting. Local preview sent CSP, framing, permissions, referrer and MIME headers. Scoped signature scan of source and production output found no matching credential patterns; no project .env or VITE-prefixed process variables were observed. Production assets include static scripts, styles, fonts, icons, licenses and headers. Authentication, database authorization, server sessions and CSRF tokens do not apply to the static app.

## Pending or unverified

Physical devices, Safari/Firefox, assistive-technology user testing, GPU frame-time profiling, extended memory-soak testing, and public hosting/TLS/HSTS verification remain outstanding. The emitted _headers file needs a compatible host. No project commit history was available for historical credential review. The security checks are scoped and do not establish the absence of all vulnerabilities. Edit playback illustrates the first retained event, and the event viewer keeps at most 200 rows. The statistical totals cover the entire completed run.

## Prototype console redesign

Implemented the amber wireframe orbit and retained the physical barcode and card view. The status indicator, position register, trace and adjacent-swap experiment all read the current specimen. Trials skip identical neighbors. A format or checksum rejection clears the detection rate. Inputs remain in browser memory.

Desktop and mobile review found clipped digit labels at the top of the orbit. Increased camera clearance and recaptured 1920, 1440, 768 and 390 pixel screenshots. All four document widths matched their viewports.

Verification: 61 automated tests passed, zero failed or skipped. Production build passed. The expanded Chrome suite passed against a real Vite preview, including model switching, manual specimen input, leading zeros, invalid length, all five profiles, both animated failures, report operations and both WebGL fallback cases. The lazy Three.js chunk is 506.77 kB before compression (129.79 kB gzip).

GitHub publication is pending browser sign-in to the connected account. Prepared an isolated local main branch containing only the DigitShield source, tests, documentation and build configuration.

## Preview recovery

Follow-up on the in-app browser timeout: the automation sessions holding ports 5201 and 5202 were alive, but independent requests timed out. Stopped both owned sessions, reproduced the timeout with a fresh loopback listener, stopped that test and verified port 5201 was available again. Added a Windows launcher and a fixed-port npm start command. A host-session start requires the user to launch it because the environment rejected the external launch request. Verification from the in-app browser after that manual launch is pending.

The prior preview timed out on port 5201, and a fresh bind reported the port occupied. A replacement Vite preview on 5202 passed the production Chrome suite. Added a reproducible standalone HTML build so demos can continue when the local URL is unreachable. Tested the file directly in Chrome with networking disabled. The 3D scene rendered, validation completed, the introduced error was rejected and the mutation worker returned a report with zero HTTP requests. The engine regression suite passed all 61 tests.

## Dedicated laboratory refinement

The recoverable pre-refinement source checkpoint is 071c6e4. The baseline passed 61 tests. Inspection of the earlier source and rendered page found one shared physical model behind the orbit switch. Its camera stopped rendering once rotation settled. Both benches now use the same encoding, mutation and weighted-trace APIs as the original instruments.

Home is an adjustable digit-indexed metal orbit. Barcode Laboratory and Card Laboratory have independently mounted cameras, specimens, registers and playback cursors. The Error Chamber contains both missed swaps and a manual six-edit editor. Experiment Studio, Algorithm Arena, Recovery Laboratory and Advanced Research use a shared worker-backed workbench. The guided tour, all ten instruments, five checksum profiles, export, cancel and CRT preference are retained.

The first desktop and phone pass showed undersized orbit framing and boxed card digits. The next pass grouped the raised card digits, added a back face, exposed the selected arithmetic step, revised the tablet layout and tied the lime orbit sector to the selected digit. Rechecking the final captures exposed an unwired home motion button. Its toggle and reduced-motion behavior now have a browser regression check. Scoped older test selectors to their own instrument where new labs legitimately share button labels.

Verification completed on Windows Chrome. The complete Node suite passed 61 tests with zero failures. The production preview browser suite passed all profiles, both failure witnesses, the guided tour, report controls, malformed input, content security headers, WebGL initialization failure and context loss. Both offline browser suites passed. New checks cover generated values, live editing, six manual error types, actual rendered motion and rotation, drag-and-drop and keyboard selection, both missed-swap buttons, playback, speed, four research rooms, measured heatmap cells, comparison bars and both laboratory fallbacks. Offline runs observed zero HTTP requests and zero uncaught application errors on the normal rendering path.

Production build completed in 3.40 seconds and the offline build in 3.11 seconds. Vite reports the lazy Three.js chunk at 515.00 kB before compression and 133.08 kB gzip. The four captured viewport widths (1920, 1440, 768 and 390 pixels) matched document widths. Measured CSS contrast ratios were 10.38:1 for home body copy, 6.41:1 for barcode introductory copy and 15.78:1 for the primary action. These checks do not cover every accessible name, physical device, screen reader, browser or GPU.

The offline file and complete source archive are the local deliverables. Public hosting, physical mobile GPU profiling and other browser engines remain unverified.

## Public deployment and profile switching

Fixed a validator form bug that applied the previous algorithm's optional length to the next algorithm's example. The production browser suite now switches from 16-digit Luhn to Damm, checks the cleared length field and validates the four-digit Damm example.

The production and offline builds succeeded. All 61 Node tests passed with zero failures or skips. The production Chrome suite and both offline Chrome suites passed. The production suite observed no off-origin requests or form submissions and exercised both WebGL fallback paths.

Netlify deployed the production ZIP with the site root, assets, licenses and security headers. Opened https://incandescent-bunny-e604ff.netlify.app/ as a visitor, passed the temporary visitor gate, and verified the validator and EAN-13 missed-swap demonstration. The total changed from 10 to 20, and both remainders were zero. Netlify gives unclaimed previews a one-hour lifetime. Claiming the site in its owner's account is pending. GitHub denied this connection permission to create the first file in the repository. The Sites source host failed DNS resolution from the publisher. Neither route produced a confirmed live deployment.

## GitHub publication

Published the application, engine, tests, assets, build scripts, example and documentation to [aman200-cmd/DigitShield](https://github.com/aman200-cmd/DigitShield) on the public main branch through the signed-in GitHub website. All 61 local automated tests passed. Downloaded the source archive at commit `58959c7` and compared it with the working copy. All 62 tracked files matched byte for byte.

Netlify confirmed that the owner has claimed the site. Switched this site's visitor access to Public, opened the live laboratory, and added its address to the GitHub About section and README.
