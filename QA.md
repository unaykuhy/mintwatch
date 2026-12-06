# Row 9 QA and release audit

Validated on December 6, 2026. This report records local QA only. No kit was downloaded, no bundle was created, and nothing was submitted. The starting repository was clean at `bf8541fcbf35f945e1df61ce489be6c4d88d4a80`; the required drand anchor and round matched before edits, and the GitHub remote HEAD matched.

## Board and model checks

- 198 unique ranked snapshot protocols, ranks 1 through 198 with no gaps or duplicates, positive integer implied values in non-increasing order, and all 40 watchlist slugs present.
- Every emitted row has top-level `farm_steps` and a structured `farm_plan`. All 198 plans have nine steps. The 1,782 step strings contain 254 to 354 trimmed characters each, within the required 20 to 600. The nested farm-step alias remains for dashboard compatibility.
- All 758 protocols have a lane and written reason: 128 priced peers, 288 token-recorded, 144 excluded, 40 watchlist, 138 early and 20 off-list. This reconciles to 198 ranked + 416 token-recorded/priced peers + 144 excluded.
- Default scenario: $5,000 capital, 3 hours/week, 154 SKIP, 44 WAIT, 0 FARM. The dashboard does not fabricate a FARM example for screenshots.
- Value fit: 117 peers after 11 cap/TVL exclusions; a=5.9517, b=0.5798. Typical miss x3.60 LOO and x2.84 walk-forward versus x4.76 and x4.91 flat.
- Odds: ten-fold Brier 0.1472 versus 0.2226 base; walk-forward 0.1203 versus 0.2182 base. Age, growth and category are selected; log TVL is rejected. No isotonic recalibration is applied.
- P50/P80 realised coverage is 50.43%/81.20% on the 117 pooled held-out residuals used to set cutoffs. This is not independent future coverage. Bootstrap mean P90-P10 rank spread is 37.62 places across 200 value refits with odds fixed.
- The seven protected model files and the vendor dossier builder are unchanged. The five mockup-only names are absent from entry source, dashboard and emitted data. The policy file containing the prohibition is excluded from that scan.

The snapshot contains no token-launch dates. Listing age is a timing proxy. Bands, odds and rank ranges remain snapshot-conditional. D6 changes one coefficient by one marginal bootstrap standard error, holding other coefficients and odds fixed and ignoring correlation. D12 shows LOO log(actual/predicted) errors, which differ from the pooled five-fold conformal residuals. Peer similarity remains a disclosed heuristic.

## Determinism, runtime and offline use

Two complete builds to separate temporary directories compare byte-for-byte. Builds use `MAKEFUN_OUTPUT_DIR`; no output data or generated logs are retained in this repository. Files are 0644 and child directories are 0755. The output mount itself is not chmodded.

Node 22.23.4 passed from working directory `/`, pinned to CPU 0 in an isolated network namespace with only loopback and no routes: exit 0, 14.484 seconds, maximum RSS 169,252 KiB. Docker and Podman are unavailable, as is an enforceable memory cgroup. A 1 GiB virtual-address-limit experiment failed in Node's WebAssembly TypeScript parser before app startup; that limit is not equivalent to a 1 GiB RAM container. The actual Docker CPU/RAM sandbox remains untested.

Browser QA passed 39 checks and opened all 198 detail dialogs with 14 modules each. Tests covered filters, compare, routes, keyboard search, modal focus, Escape, both themes and persistence, High Contrast, favicon, filtered previous/next, sensitivity and residuals. Both palettes' text tokens meet 4.5:1 against the three surface tokens; comprehensive chart alternatives and minimum text sizes remain incomplete.

| Offline test | Local requests | Remote requests | Browser errors |
|---|---:|---:|---:|
| Disconnected context, local-file interception | 22 | 0 | 0 |
| Direct file:// load, context offline | 11 | 0 | 0 |

Both tests reported `navigator.onLine=false`; service workers were blocked. Direct disk use rendered the board and a protocol detail.

## Final screenshots and dossier

Both the browser QA agent and the builder visually read every final screenshot. The dark board and light detail/filter views remain clearly readable. All files are 1440 x 1080 JPEG and below 524,288 bytes.

| File | Bytes | Theme/view |
|---|---:|---|
| screenshots/1-board.jpg | 319,839 | Dark board |
| screenshots/2-detail.jpg | 330,398 | Light protocol detail |
| screenshots/3-filtered.jpg | 316,830 | Light filtered board |

Raw dashboard source including the compiled shared farm engine is 65,514 / 65,536 bytes: 22 bytes remain. No source minification was performed in this session; obsolete factor-chart CSS was removed after its replacement by coefficient sensitivity.

The dossier is generated solely by the unchanged vendor builder, is canonical, and remains below 4 MiB with three images. Its 65,536-byte text allowance includes file metadata and code fences. It therefore explicitly omits the last five lines, 867 bytes, of views.js. This source-tail limitation remains open; reducing dashboard scope further would be required to show every source byte within the dossier budget. Raw snapshot data and duplicate diagnostic payloads are not embedded.

Stable board SHA256: `6b230cabb3a61f1df1a420ed46ee4cd5c187949860fefda073719b6c053eb0b5`.

Stable data.js SHA256: `ac9ee021a0ae92ea1fedc3b4197e93584d58b0cb2de4d687ea4f4e6659e54857`.

Model run hash: `df1de55e6c73953521195e4eea733c4e9c29d99eee5057a6468b0ad5dc93b6ab`. It identifies snapshot and model inputs, not a cryptographic signature of dashboard code.

## Local kit and release boundary

The installed kit is version 0.1.0, level 44, build 257080ff04e3. All 20 manifest sizes and SHA256 values match. The vendor helper matches the kit byte-for-byte. The local check with native recorded Codex sessions passes intake, transcript presence/recording/structure/window, authored coverage, assistant turns, priced usage, revisions and own-work checks. Authored coverage exceeds 66%, above the 30% threshold; there are more than five text turns and repeated revisions. The sole remaining check failure is `transcripts_run_record`: the final run record and bundle have not been created. Wrapper event logs are not a substitute for the native session records. Gitleaks is not installed.

The final committed check uses the installed kit only:

```sh
MAKEFUN_OFFLINE=1 /home/hatch/workspace/tools/node-22.23.4/bin/node /home/hatch/workspace/makefun/token-radar-kit/cli/makefun.mjs check --kit /home/hatch/workspace/makefun/token-radar-kit --repo /tmp/mintwatch --transcripts /home/hatch/.mintwatch-codex-home/sessions --json
```

The user has required a fresh level-127 kit before any bundle or submission. That download remains pending user approval. After approval, preserve the native recorded sessions and include the true opening prompt, system and instruction files, harness/provider/model/effort declarations, tool declarations and required parent context in the real run record. Do not reconstruct or fabricate transcript content. Signing, ownership, remote About checks, uploaded bundle checks and server grading remain release/submission work. No local grade is provided for this bounty.

Three official live badge endpoints returned HTTP 200 with SVG content types using HEAD requests; their real URLs are in the README. GitHub About must be set by the user in repository settings. Suggested description: Pre-token radar for 198 protocols: transparent value ranges, tested snapshot odds, and costed farming plans from a sealed 758-protocol snapshot. Topics: makefun, ai-agents, bounties, trading, defi, token-radar. Website: https://make.fun/c/token-radar-01.

## Updated concept audit, sections 0 through 23

PASS means the local section's core workflow is present and tested. GAP identifies every remaining difference from the concept; it is not a claim of failed server grading.

| Section | Result | Finding and remaining gap |
|---|---|---|
| 0 Overview | PASS | Observatory, evidence and personal farming economics work. |
| 1 Deliverables | GAP | Local output, public board contract, screenshots and canonical dossier pass. Fresh-kit harness bundle/run record, remote metadata and submission-only compliance remain unverified. |
| 2 Competitive targets | GAP | Outstanding feature ambitions remain in sections 4-7, 10, 12-14 and 16. |
| 3 Observatory concept | PASS | Radar, evidence and action workflows work offline. |
| 4 Visual identity | GAP | High Contrast toggle and embedded SVG favicon added. Separate prescribed SVG wordmark/logo, embedded fonts, avatars and motion remain absent. High Contrast is session-level. |
| 5 Navigation | GAP | Dedicated full-screen Radar route, complete filter/compare URL serialization and browser Back behavior remain incomplete. |
| 6 Board | GAP | KPI mini-charts, excluded-reason Sankey branches, radar leader-line collision handling, header sorting/aria-sort, density controls, avatars, scaled interval candles, inline expansion and quadrant/calendar alternatives remain absent. Best-per-hour sorting is a preset. |
| 7 Detail D1-D14 | GAP | Coefficient +/-s.e. sensitivity, per-peer LOO residuals and filtered previous/next added. Peer similarity remains heuristic rather than a fitted similarity model; sensitivity is tabular rather than the proposed tornado. D12 prioritizes held-out residuals over a separate cap/TVL ratio column. |
| 8 Filtered views | PASS | Eight presets, filters, chips, computed summaries, ghost histograms, mini radar, save and send work. |
| 9 Farm Book | PASS | Constraints, reserve, benchmark, allocation, calendar and ICS work. |
| 10 Supporting features | GAP | Palette Enter fixed; compare, lookup, checklist and ICS pass. Extra shortcuts, explain mode, tour and CSV/JSON exports remain absent. |
| 11 Evidence/Method | PASS | E1-E8, exact tables, provenance, glossary, assumptions and caveats work. |
| 12 Model | GAP | Protected models preserved. Pooled five-fold bands are not jackknife+ or independent coverage tests; size/category are jointly fitted, odds fixed during rank bootstrap, listing age proxies launch dates, recalibration not applied. |
| 13 Farming economics | GAP | Nine-step costed plans pass the official public contract. Proposed ten-step structure and simple/time-weighted or ever/horizon comparison toggles remain absent. |
| 14 Integrity | GAP | External hashes, kit manifest and output checks pass; row checksum/run hash remain labelled. Live browser preflight, cryptographic browser verification and compliance strips remain absent. |
| 15 Microcopy | PASS | Candidate language, comparisons, assumptions, units and financial disclaimer remain honest. |
| 16 Accessibility/offline | GAP | Offline disk use, focus, keyboard and text-token contrast pass. Comprehensive chart descriptions/alternative tables and prescribed minimum text sizes remain incomplete. |
| 17 Screenshots | PASS | All three views recaptured at 1440x1080 JPEG within byte cap; both themes visually read. |
| 18 Documentation | GAP | README and three real live badges complete; About text prepared. User must set About metadata. Dossier is canonical but metadata overhead cuts the final 867 source bytes. |
| 19 Technical structure | GAP | Node 22, one CPU, disconnected build, deterministic outputs and permissions pass. Actual Docker with enforced 1 GiB RAM remains untested. |
| 20 Comparison ambitions | GAP | Inherits the remaining feature differences above; no parity claim is made. |
| 21 Roadmap | PASS | Row 9 local QA completed; release and submission remain separate authorized work. |
| 22 Final safeguards | GAP | Level-44 checks have only run-record failure. Level-127 download needs approval; fresh-kit checks, final harness/run record/bundle, release metadata, enforced Docker memory and server-only checks remain pending. |
| 23 Honest limitations | PASS | No launch dates, snapshot timing proxy, assumptions, conditional uncertainty and financial risks disclosed. |
