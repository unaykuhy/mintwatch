# Round 4, right-label precision session 5

Verified on December 9, 2026, against baseline `ce347d8`. This record supersedes the screenshot and source counts below. The change aligns all seven right-side Sankey labels with their own band endpoints while preserving the earlier left/middle separation fix.

| File | Change |
|---|---|
| `src/hero-copy.ts` | Set child endpoint centers to one 28-unit grid and carry each endpoint center and 24-unit label gap in its metadata. Child source edges, heights, colors, labels, and counts are preserved; all three main flow records remain byte-identical. |
| `dashboard/hero.js` | Render child labels from their flow metadata with `dominant-baseline="central"`, replacing the independent hard-coded positions. Middle labels retain x=240 and baselines 36/104/172. |
| `screenshots/1-board.jpg` | Fresh direct Chromium capture: 1440 × 1080, dark, CSS zoom 0.70, device scale 1, JPEG quality 90; 322,826 bytes. |
| `README.md`, `QA.md` | Update source measurements and record the verified geometry, captures, and build results. |

Before, the right bands ended at x=830 while their labels started at x=842, leaving only 12 units. Their endpoints followed a separate vertical layout. After, every label begins at x=854, exactly 24 units after its endpoint, matching the left/middle gap. Each band endpoint and label share one center; browser text bounding-box centers differ by less than 0.00001 SVG units.

| Right label | Endpoint center before | Shared endpoint/text center after |
|---|---:|---:|
| Bridge 43 | 7.368 | 12 |
| Liquid staking 48 | 29.876 | 40 |
| Exchange 42 | 51.266 | 68 |
| Versioned/wrapped 11 | 70.117 | 96 |
| watchlist 40 | 95.063 | 124 |
| early 138 | 127.018 | 152 |
| off-list 20 | 144.069 | 180 |

The seven labels remain in one column at uniform 28-unit intervals. Native and 4× right-label crops and the complete frame were reviewed, including an independent agent review: each label reads as its band's label, with no floating text, new overlap, truncation, cutoff, or blur. Pixel comparison with the committed baseline confines all changes to x=1144–1425, y=271–401, within the right Sankey. The left/middle Sankey and the rest of shot 1 are pixel-identical. Sentora Curator, Steakhouse Financial, and Gauntlet remain complete; Gauntlet ends at y=1076.5625.

| Screenshot | Bytes | Fresh capture verification |
|---|---:|---|
| `1-board.jpg` | 322,826 | Seven precisely aligned right labels and three complete board rows |
| `2-detail.jpg` | 312,087 | Byte-identical to the existing file |
| `3-detail-plan.jpg` | 329,081 | Byte-identical to the existing file |
| `4-filtered.jpg` | 326,458 | Byte-identical to the existing file |

The captures use headless Chromium 159.0.8154.6, the full Chromium executable, with local fonts ready, still/reduced-motion mode, dark theme, CSS zoom 0.70, and device scale 1. Shots 2–4 retain JPEG qualities 96/89/92. All four are sharp 1440 × 1080 frames, within the 300–350 KB target and below 512 KiB. All four routes report zero console/page errors and zero remote requests. No capture was resized or post-processed; temporary captures, crops, and build outputs remain outside the repository.

Two final `main.ts` runs under Node 24.22.1 produce byte-identical output directories, including dashboard, screenshots, and dossier. Generated dashboard source is **64,497 / 65,536 bytes**; dossier text is **65,335 / 65,536 bytes** with all ten source files present. No minification was added. HTTP(S) references remain absent from `dashboard/index.html` and `dashboard/app.css`; the existing SVG namespace DOM call at `dashboard/hero.js:18` is untouched. The scoped Impeccable detector reports no findings.

The board SHA-256 remains `f1adb5967b359431e43fe723383fea00ec6886f0964518020e7fe7a5d7927b25`. Checks confirm 198 unique rows, exact ranks 1–198, non-increasing implied values, 40/40 watchlist coverage, ten valid farm strings per row, and a written lane and reason for all 758 protocols: 198 ranked + 416 token-recorded/priced peers + 144 excluded. No model, number, or protocol data changed. No bundle, kit check, or submission was run.

# Round 4, Sankey fix session 4

Verified on December 9, 2026, from clean HEAD `ba2b622`. This session changes only the remaining Sankey label defect and refreshes shot 1. The data, model, counts, seven right-side labels, and three visible board rows are preserved.

| File | Change |
|---|---|
| `src/hero-copy.ts` | Move the three Snapshot flow bands from x=210–390 to x=9–216, connected to the source bar. Move only their destination edge down 16 SVG units so every band starts below the Snapshot text. Child-flow paths are unchanged. |
| `dashboard/hero.js` | Move the complete middle labels from x=164 to x=240, to the right of all three main bands. |
| `screenshots/1-board.jpg` | Fresh 1440 × 1080 dark capture at CSS zoom 0.70, device scale 1, JPEG quality 90; 322,560 bytes. |
| `QA.md` | Record the before/after geometry and verification results. |

Before, the middle text began at x=164 while the bands occupied x=210–390: the numbers 144, 416 and 198 landed on colored bands. After, the bands end at x=216 and all three labels begin at x=240, leaving a 24-unit gap. Rendered SVG bounding boxes confirm that none of the three labels intersects any flow band. “Excluded 144”, “Token recorded 416” and “Pre-token 198” are fully readable against the dark background. The first flow starts at x=9, y=20, directly beside the source bar and below “Snapshot 758”.

The seven right labels retain x=842 and baselines y=20/48/76/104/132/160/188, a uniform 28-unit interval. Their bands and labels are unchanged. Sentora Curator, Steakhouse Financial and Gauntlet remain complete; Gauntlet ends at y=1076.56 in the 1080px frame. Pixel comparison against the starting shot finds changes only within x=783–1056, y=271–400, inside the Sankey; the rest of shot 1 is pixel-identical.

Full-size shot 1, a native Sankey crop, and a 2× inspection crop were reviewed, including an independent agent review. Text is sharp, numbers are clear, and there are no new overlaps, truncations or cutoffs. Crops and temporary build output stay outside the repository. The committed screenshot is a direct Chromium capture, with no resizing or post-processing.

| Screenshot | Bytes | Verification |
|---|---:|---|
| `1-board.jpg` | 322,560 | Fresh capture; clear Sankey labels and three complete rows |
| `2-detail.jpg` | 312,087 | Fresh verification capture is byte-identical to the existing file |
| `3-detail-plan.jpg` | 329,081 | Fresh verification capture is byte-identical to the existing file |
| `4-filtered.jpg` | 326,458 | Fresh verification capture is byte-identical to the existing file |

All four images are 1440 × 1080 and remain within the 300–350 KB target and 512 KiB cap. All four routes render in headless Chromium with zero console/page errors and zero remote requests. Local fonts are ready before capture; dark theme, still/reduced-motion mode and zoom 0.70 are verified.

Two final `main.ts` runs under Node 24.22.1 produce byte-identical output directories, including screenshots and dossier. Dashboard source remains **64,576 / 65,536 bytes**, with no minification added. There are zero HTTP(S) references in `dashboard/index.html` and `dashboard/app.css`; the existing `hero.js` SVG namespace DOM call is untouched. The scoped Impeccable detector reports no findings.

Board SHA-256 remains `f1adb5967b359431e43fe723383fea00ec6886f0964518020e7fe7a5d7927b25`. Verification confirms 198 unique rows, exact ranks 1–198, non-increasing implied values, 40/40 watchlist slugs, ten valid farm-step strings per row, and written lanes/reasons for all 758 protocols: 198 ranked + 416 token-recorded/priced peers + 144 excluded. No bundle, kit check or submission was run.

# Round 4, fix session 3

This December 9, 2026 verification supersedes the screenshot and source counts below. The session started at `e1c88f1`; it preserves the removed favicon, 420px board radar, and Sankey right labels at x=842 with y=20/48/76/104/132/160/188. No data, model, number, or feature was changed.

| Fix | Before | After |
|---|---|---|
| Board frame | Only Sentora and Steakhouse fit; the current baseline put Gauntlet's bottom at y=1118.41 | Tighter headline/insight spacing and one view/export toolbar put Gauntlet's complete row at y=1027.28–1076.56 |
| D5 odds inputs | The disclosure was closed | It opens by default and shows Listing-age proxy 1.49 years, Conditional cohort odds 45.8%, and selected terms age, growth_7d, category. Responsive columns retain the complete D2–D9 frame; D8/D9 end at y=1073 |
| Filtered frame | TVL capture sorting produced ranks 2,3,5,6,4,18,7,10 | Capture state sorts implied value descending. Eleven complete rows read 2,3,4,5,6,7,8,10,11,12,13; RockawayX is rank 8; the subtitle says “sorted by implied value” |

Changes are limited to `dashboard/app.css`, `dashboard/app.js`, `dashboard/detail.js`, the four screenshots, and this verification record. The filtered summary uses less height so rank 13 ends at y=1077.22. The odds table stacks at narrow widths without horizontal overflow. Shot 3 was refreshed because expanded D5 slightly changes its scroll position; it still contains D8–D14, all ten farm steps, the entire nearest-peer caption/control, and the counter-case. Full frames and native crops were inspected independently by two agents; no new overlap, truncation, cut-off, or blurry text was found.

Capture settings: native 1440 × 1080 JPEG, device scale 1, CSS zoom 0.70, dark theme, still/reduced-motion mode, local fonts ready, direct file rendering in headless Chromium. No resizing or image post-processing was applied. Temporary builds, scripts, and inspection crops stayed outside the repository.

| Screenshot | JPEG quality | Bytes | Verified content |
|---|---:|---:|---|
| `1-board.jpg` | 90 | 322,238 | Three complete ranked rows and one evenly spaced Sankey label column |
| `2-detail.jpg` | 96 | 312,087 | Expanded Odds inputs, complete D2–D9 |
| `3-detail-plan.jpg` | 89 | 329,081 | Complete D8–D14 and all ten plan steps |
| `4-filtered.jpg` | 92 | 326,458 | Eleven complete rows in ascending rank order, including RockawayX |

All four fall within the 300–350 KB target and below the 512 KiB cap. Closing captures were made directly from the final build and inspected again at full size and in native text crops.

Reproducible capture state: `#/board?still=1&state=...` with JSON `{"density":"compact"}` for shot 1; `#/p/steakhouse-financial?still=1&state=...` with the same state for shots 2–3; and `{"density":"compact","sort":[["value",-1]],"filters":{"tier":"watchlist"}}` for shot 4. URL-encode the state JSON. Shot 3 scrolls the detail dialog until D8 begins at approximately y=8.

Two final `main.ts` runs under Node 24.22.1 produced byte-identical output directories, including dashboard, screenshots, and dossier; recursive diff returned no differences. Dashboard text source measures **64,576 / 65,536 bytes**; dossier text measures **65,414 / 65,536 bytes** and includes all ten HTML/CSS/JS files completely. No source was minified. Zero `http(s)` strings occur in `dashboard/index.html` and `dashboard/app.css`; the existing SVG DOM namespace call in `hero.js` is untouched.

All four screenshot routes rendered with **zero console/page errors and zero remote requests**. Final build captures were compared byte-for-byte to their committed images. Filter sort survives reload. The odds disclosure remains interactive and the narrow layout keeps its expanded table within the section width. The single Impeccable detector run flagged only the inherited watchlist left border, retained as the explicit concept encoding; no unrelated redesign was applied.

`main.ts`, all `src/` and `lib/` files, the vendor builder, `board.json`, and `data.js` are unchanged from the starting build. Board SHA-256 remains `f1adb5967b359431e43fe723383fea00ec6886f0964518020e7fe7a5d7927b25`. Checks confirm 198 unique rows, exact ranks 1–198, non-increasing implied values, watchlist coverage 40/40, ten farm strings per row (267–433 characters), and a written lane/reason for all 758 protocols: 198 ranked + 416 token-recorded/priced peers + 144 excluded.

Fix groups were committed and pushed separately: `b66b730` (board), `8b070b3` (odds), and `2c6a3bc` (filtered frame and refreshed plan). Final screenshot encoding and this evidence record are included in the closing commit. No bundle, kit check, or submission was run.

# Round 4 redesign verification

Validated on December 9, 2026, from baseline `18daca1`. This section supersedes the screenshot names, source-byte counts and environment details in the historical feature audit below. All revisions were authored in this session within this repository. Build data, browser captures and inspection crops stayed outside the repository; only the four requested screenshots were written to `screenshots/`. No other project's code was read or copied. No bundle, kit check or submission was run.

The visual direction follows the existing observatory concept: compact instruments, calm surfaces, clear factors and totals, and a complete reading path within each frame. Unslop review guidance is credited to Damir Sokolovsky, [Unslop](https://heydamir.design/unslop), CC BY 4.0. The design-taste, Impeccable and Ask Emil guides were consulted; the explicit project scope governs where their general workflows differ.

## File changes

| File | Revision | Defects |
|---|---|---|
| `dashboard/app.css` | Single-line scenario KPI; compact chart/grid proportions; two rows of five plan steps; balanced exit/peer cards; readable filtered stats; board fits two complete compact rows | 3, 5–10 |
| `dashboard/hero.js` | Compact radar uses a dedicated viewport, omits leader labels and gives small dots a visible minimum size; full radar preserves the baseline label layout | 10; rechecked 1–2 |
| `dashboard/detail.js` | Collapsible odds inputs and provenance; exit rules and similar peers use immutable snapshot metadata; chart titles/descriptions retained | 7–9 |
| `dashboard/index.html` | Authored inline radar favicon restores the local header icon required by the existing renderer | Runtime repair |
| `dashboard/views.js` | Compact radar, visible match count and legend, six labelled stats, median weekly hours per protocol | 10–11 |
| `dashboard/app.js` | Immutable copy and state descriptors moved to existing local UI metadata to fit the complete source in the dossier | Source budget |
| `src/detail-copy.ts` | Bridge caption distinguishes factor steps from total columns | 4 |
| `src/detail-view.ts` | Multipliers on change bars; connectors; separate peer-label column; long-name fit; sensitivity label gutter; exact peer ratios; populated exit rules | 4–6, 8–9 |
| `src/hero-copy.ts` | Carries the unchanged board UI copy and descriptors removed from runtime source | Source budget |
| `src/views-copy.ts` | English compact-radar and per-protocol-time labels | 10–11 |
| `screenshots/*.jpg` | Four fresh native-size dark captures | 1–11 |
| `README.md`, `QA.md` | Current screenshot links and verification evidence | Documentation |

## Screenshot audit

All four JPEGs were captured directly from headless Chromium at 1440 × 1080, device scale 1, CSS zoom 0.70, dark theme, still mode, after `document.fonts.ready`. No resizing or post-capture processing was applied. Full frames and close-up text crops were visually inspected; text and numbers remain crisp. The final semantic-only chart accessibility revision was followed by another capture of all four images, which produced identical JPEG bytes.

| File | JPEG quality | Bytes | View |
|---|---:|---:|---|
| `1-board.jpg` | 91 | 337,066 | Radar, flow, KPIs and two complete compact ranked rows |
| `2-detail.jpg` | 98 | 347,710 | Steakhouse Financial, complete D2–D9 analysis |
| `3-detail-plan.jpg` | 90 | 346,634 | Complete D8–D14 reading path, including all ten plan steps |
| `4-filtered.jpg` | 94 | 332,191 | Forty watchlist protocols sorted by TVL |

| Defect | Result and visible evidence |
|---|---|
| 1 | PASS: baseline radar leaders and top-ten labels remain separated |
| 2 | PASS: flow labels occupy distinct columns and vertical positions |
| 3 | PASS: `0 FARM / 0 WATCH` remains on one line |
| 4 | PASS: factor bars read ×384, ×0.000108, ×1.25, ×1 and ×0.458; totals read $2.75B, $142.57M and $65.28M. The intermediate $1.06T is no longer mislabelled as a base total; exact cumulative values remain in the chart table |
| 5 | PASS: all five D4 peer labels have separate positions outside the plotted field; long labels fit in all 198 details |
| 6 | PASS: the complete `Category: Risk Curators` label clears its sensitivity bar |
| 7 | PASS: D8 cost waterfall and D9 heat grid, captions and controls are fully inside the detail frame |
| 8 | PASS: D11 contains the actual weekly exit gate, exit actions, snapshot flags and missing evidence; D12 contains eight peers, exact ratios and a full caption |
| 9 | PASS: the complete D12 caption and chart-table control fit inside the plan frame |
| 10 | PASS: compact radar contains 40 bright matches and 158 dim contextual protocols with an explicit brightness legend |
| 11 | PASS: summary reads `3.0 median h/week per protocol`, calculated from each row's hours divided by its horizon |

## Determinism, data and runtime

Two runs of `node main.ts --input /home/hatch/workspace/token-radar-01/snapshot.json --output <dir>` under Node 24.22.1 produced byte-identical output directories; recursive diff returned no differences. Outputs stayed under `/tmp/` outside the repository.

The board file SHA-256 remains `f1adb5967b359431e43fe723383fea00ec6886f0964518020e7fe7a5d7927b25`, identical to the baseline build. `main.ts`, the model modules and `vendor/makefun-board.ts` have zero diff from `18daca1`. All 198 rows retain ranks 1–198, non-increasing implied values, all 40 watchlist slugs and valid ten-step farm strings. Every one of the 758 protocols has a lane and written reason: 198 ranked + 416 token-recorded/priced peers + 144 excluded.

Chromium traversed all 198 detail views in rank order: zero D4/D6/D12 SVG label overflows, zero horizontal section overflows, zero console/page errors and zero remote requests. Light/dark switching preserves the open protocol; odds-input and raw-data disclosures work; similar-peer navigation opens the selected protocol. All four final capture routes also recorded zero errors and remote requests.

Dashboard text source is **64,595 / 65,536 bytes**. Dossier text is **65,433 / 65,536 bytes**, including every HTML/CSS/JS source file byte-for-byte, with no truncation markers or omitted lines. No source was minified in this session. The model's existing runtime generation remains unchanged.

# Historical Row 10 feature audit

Validated on December 6, 2026. This continuation started clean at `fc06542b9a4b76e64181efb41f85f35a9f761d56`. Before edits, the repository printed the required anchor `dcd39003b27ecce564590eca1615648775e17358`, round `34558398`; remote HEAD matched. No other repository was copied, no kit was downloaded, no bundle was created, and nothing was submitted. Verification scripts and generated build outputs stayed in temporary directories outside the repository.

## Final numerical checks

- Board: 198 unique slugs, ranks exactly 1-198, positive implied values in non-increasing order, watchlist coverage 40/40.
- Farm plans: exactly 10 structured steps and 10 public farm_steps strings per row; 1,980 strings, 267-433 characters each, within the required 20-600 characters.
- Universe: all 758 protocols have a lane and reason. Lanes: priced-peer 128, token-recorded 288, excluded 144, watchlist 40, early 138, off-list 20. Reconciliation: 198 ranked + 416 token-recorded/priced peers + 144 excluded = 758.
- Excluded branches: Bridge 43, Liquid staking 48, Exchange 42, Versioned/wrapped 11, computed from the snapshot.
- Default retail scenario: $5,000, 3 hours/week, 154 SKIP, 44 WAIT, 0 FARM, 0 WATCH. Screenshots retain these honest assumptions.
- Top implied values: Sentora Curator $67.88M, Steakhouse Financial $65.28M, Gauntlet $47.20M, Veda $26.55M, USDD $24.09M.
- Value fit: 117 peers after 11 cap/TVL exclusions; a=5.9517, b=0.5798; category effects -0.5733 to +0.6862. Typical miss x3.60 LOO / x2.84 walk-forward versus x4.76 / x4.91 flat.
- Odds: ten-fold Brier 0.1472 versus 0.2226 base; walk-forward 0.1203 versus 0.2182 base. Age, growth and category selected; log TVL rejected. Held-out isotonic recalibration is tested and rejected.
- Independent outer five-fold jackknife+ coverage: P50 58/117 = 49.57%; P80 96/117 = 82.05%. Earlier pooled-residual coverage figures are superseded.
- Bootstrap: 200 refits, mean P90-P10 spread 37.62 places, with snapshot token odds fixed.
- The five mockup-only names are absent from board.json, data.js and dashboard source. The unchanged policy file is excluded from entry-source scans.

The snapshot has no token-launch dates. Listing age is a timing proxy throughout odds, interval and rank explanations. Value terms are selected before interval evaluation; coverage is conditional on those fixed terms and odds. D6 varies one coefficient by its marginal bootstrap standard error, ignoring covariance. D12 includes cap/TVL and LOO log(actual/predicted) residuals. Neighbours use standardized Euclidean distance over log TVL, listing age, growth, category and chain indicators, with mean imputation and missingness flags.

## Source budget and complete dossier

The coordinator's starting 61,168 bytes counted committed dashboard text only. The generated shared evaluator added 3,394 bytes, making the verified starting total 64,562 bytes. The final committed dashboard text is 61,216 bytes plus a 3,400-byte evaluator: **64,616 / 65,536 bytes**, with **920 bytes** of raw source headroom.

The unchanged vendor builder produces a canonical **1,738,539-byte** dossier with four images. Dossier text is **65,454 / 65,536 bytes**, leaving **82 bytes** after metadata and fences. All ten dashboard HTML/CSS/JS files appear completely and byte-for-byte, including the end of views.js. There is no cut marker and no omitted source. Source-byte shortfall: **0 bytes**. Both local fonts are listed as binary assets.

## Determinism, runtime and offline use

Two final builds used Node 22.23.4, working directory `/`, CPU 0 only, and a separate network namespace with no external networking. Build A: **11.077 seconds**, peak RSS **207,660 KiB**. Build B: **10.835 seconds**, peak RSS **230,132 KiB**. Recursive diff is empty: **all 19 files are byte-identical**. Files are 0644 and child directories are 0755; the output mount is not chmodded.

An enforced Docker 1 GiB RAM test is **untested**. Docker is absent and no usable memory controller is exposed. Observed RSS below 1 GiB is not an enforced RAM limit. This is an environment verification limitation; byte shortfall is not applicable.

Browser QA passes **78 checks**, opens all 198 details, verifies 14 detail sections plus their headers and ten-step plans, and finds no vertically clipped detail cards. Tests cover default evaluator parity, five KPI charts, restored addendum copy, ten radar sectors, brushing, sorting/aria-sort, density, inline plans, filters/ranges/presets, Back/reload state, CSV/JSON exports, compare state, full Radar, quadrant/calendar, Evidence/Method, shortcuts and detail chart alternatives. The not-ranked preset opens the 758-protocol lookup and leaves no stale filter on return.

Additional offline flows verify the five-step tour and dismissal, glossary, High Contrast, filtered previous/next, calendar Gantt and ICS export. An explicitly optimistic simple-share scenario produces 153 FARM protocols and 1,530 matching calendar events; it is not used in screenshots. These flows record 39 local requests, **0 remote requests** and **0 browser errors**. Direct file:// use requires no fetch or CDN.

The compiled evaluator matches unmodified src/farm.ts for **8 scenarios x 198 protocols = 1,584 evaluations**, comparing **13 fields**, with **zero differences**. Cases include both share modes, both odds modes, zero capital/time, varied horizons and points history. Identifier renaming now preserves quoted literals, fixing horizon mode.

Three cold contexts measured first contentful paint at **664-820 ms**. Full waits including font readiness varied around **0.94-1.22 seconds**. Scenario economics for all 198 rows measured **2.4-3.6 ms**. Frontend assets remain below 3 MB. Data text is at least 13 CSS pixels; rendered chart scales and exact alternatives were inspected at the screenshot viewport. Themes retain labels and verdict symbols; still/reduced-motion modes disable animation.

## Final screenshots

All images were recaptured and visually inspected. The fourth image makes all ten plan steps readable without shrinking the detail charts. The board retains the default retail scenario; the filtered image shows 40 watchlist protocols sorted by TVL.

| File | Dimensions | Bytes | View |
|---|---|---:|---|
| screenshots/1-board.jpg | 1440 x 1080 | 324,221 | Dark board, tooltip, KPIs and Sankey |
| screenshots/2-detail.jpg | 1440 x 1080 | 312,629 | Light detail, complete value charts and odds gauge |
| screenshots/3-filtered.jpg | 1440 x 1080 | 308,842 | Light watchlist filter, live summary, ghosts and table |
| screenshots/4-detail-plan.jpg | 1440 x 1080 | 307,525 | Complete ten-step Gantt/checklist |

All four are JPEG, between 300,000 and 350,000 bytes, below 524,288 bytes and within the four-image cap.

## Inherited gaps and closing evidence

Commit labels identify implementation origins. Claims were checked in current source and output, rather than accepted from commit messages.

| Gap | Implementation and concrete check |
|---|---|
| Ten-step farming and modes | 81f13ed: 198 plans x 10 valid steps; both share/odds modes tested. c4102fb repairs quoted-mode runtime generation. |
| Independent jackknife+ | 7eaba76, 05383ae: outer test rows excluded from nested refits; coverage recomputed as 58/117 and 96/117. |
| Normalized peers and shared farming | df60f95: standardized feature vectors, priced-peer ratios/residuals, similar pre-token peers, shared preview evaluator checked. |
| KPI/radar evidence and identity | ef5ae2a, 48857ff, f3779f7, 415c7ff: five real-data mini-charts/tables, ten sectors, logo, fonts, brushing. |
| Supporting tools | cfbb68f: real filtered CSV/JSON, shortcuts, glossary and five-step tour tested offline. |
| Detail charts | 9b57be1, b513c08, 45893b0: D1-D14, rank counts, fan, bridges, curve, contributions, tornado, heatmap, plans and exact tables checked. eddb16c repairs clipping, gauge and readable labels. |
| Immutable accessible geometry | 663447c, f8de49b, 52e0c61: eight evidence charts/tables, shared scales, candles, avatars, sorting, density and alternatives. |
| Descriptions and scenarios | f408b8d: timing caveats, marginal sensitivity and assumption labels checked. 5bd08de makes filtered summaries follow actual header sorting. |
| Filters | 887a913: metadata/live controls. a10ea28 repairs missing payload wiring; category/chain/range/tier/verdict and URL/Back tested. 32cda40 repairs not-ranked navigation. |
| Runtime and source compaction | fc06542: starting full source 64,562 bytes. c4102fb preserves quoted values; 1,584 runtime/source comparisons pass. |
| Calendar and warnings | e6ccd1e: board and Farm Book share a real Gantt; 1,530 events equal exported ICS count; full assumption/forecast warnings present. |
| Addendums 1-3 | Five KPI charts; excluded counts 43/48/42/11; Infrastructure; full fading legend; single wordmark and DECISION FIELD; proxy note; full Sankey title/caveat; recomputed-here wording; full assumptions; no-filter/live counts; complete KPI sub-lines all asserted. |
| Dossier and About | All ten source files complete, no truncation. Read-only gh api verifies public visibility, bounty homepage and required makefun/ai-agents/bounties/trading topics. |

The seven protected model modules and vendor/makefun-board.ts are unchanged in this continuation. Presentation, payload wiring and runtime generation were repaired. No row-11 authorship work was started.

## Updated concept audit, sections 0-23

PASS means local row-10 feature scope. Deferred release work is not claimed complete. There is no source-capacity gap in any section.

| Section | Status | Evidence or exact remaining reason |
|---|---|---|
| 0 Overview | PASS | Observatory, evidence and capital/time decisions connected. |
| 1 Deliverables | PASS locally; DEFERRED release | Public MIT repo, board/details/plans, four screenshots and canonical dossier pass. Final authorship/run record/bundle/submission await separate orders; byte shortfall not applicable. |
| 2 Competitive targets | PASS | Radar, held-out visual evidence, personal scenarios, visual details and time-weighted farming; no winning-rank claim. |
| 3 Observatory | PASS | See, trust and act workflows render offline. |
| 4 Visual identity | PASS | SVG logo, fonts, avatars, themes, sweep/count-up and still/reduced motion. |
| 5 Navigation | PASS | Full Radar, detail, compare and state restore through URL/Back; filtered previous/next tested. |
| 6 Board | PASS | Five mini-charts, Sankey branches, ten labels, full legend, encodings, sorting/aria-sort, density, expansion and alternatives. |
| 7 Detail | PASS | Every ranked protocol has all modules, normalized peers, cap/TVL, held-out residuals, alternatives and unclipped layout. |
| 8 Filtered views | PASS | Live chips/counts/story/aggregates/ghosts/mini radar; filters, saved-view controls, presets and Farm Book handoff. |
| 9 Farm Book | PASS | Deterministic constrained allocation, reserve, benchmark, allocation visualization and shared Gantt/ICS; assumptions explicit. |
| 10 Supporting features | PASS | Compare, palette, lane lookup, shortcuts, explanations, tour, exports and persistent checklists. |
| 11 Evidence/Method | PASS | Eight charts with descriptions/exact tables, diagnostics, assumptions, formulas, glossary and provenance. |
| 12 Model | PASS | Settled fits preserved; independent jackknife+; hygiene, placebo, Brier, rejected recalibration and bootstrap with timing limitations. |
| 13 Farming | PASS | Shared evaluator, functioning comparison modes, break-even logic and valid ten-step plans; 1,584 parity cases. |
| 14 Integrity | PASS | Live preflight, browser SHA-256, ranks/totals/watchlist/ledger/exclusion checks and compliance strip. |
| 15 Microcopy | PASS | Conditional claims, units, assumptions, comparisons, proxy notes, disclaimer and deduplicated wordmark. |
| 16 Accessibility/performance/offline | PASS | Alternatives, keyboard/focus, aria-sort/live summaries, text sizes, themes, reduced motion and offline resources; first paint 664-820 ms, economics 2.4-3.6 ms. |
| 17 Screenshots | PASS | Four inspected 1440 x 1080 JPEGs, 307,525-324,221 bytes, covering board/detail/filter/full plan. |
| 18 Dossier/README/About | PASS | Every dashboard source byte included; badges/run instructions/screenshots and read-only verified About. |
| 19 Technical sandbox | PARTIAL verification | Node 22, cwd /, one CPU, isolated network, <120 seconds, determinism, permissions and cap pass. Enforced Docker 1 GiB RAM test untested: Docker/memory controller unavailable; byte shortfall not applicable. |
| 20 Comparison | PASS | Listed product features implemented; no current competitor-rank or guaranteed-outcome claim. |
| 21 Roadmap | PASS for row 10 | Remaining feature gaps closed. Row 11/submission intentionally not started. |
| 22 Release checklist | PASS locally; DEFERRED release | Local brief/data/offline/runtime pass. Dedicated 100% authorship verification, final recorded bundle and submission require separate orders. Docker RAM remains untested as in section 19; byte shortfall not applicable. |
| 23 Honest limitations | PASS | No launch dates, listing-age proxy, fixed odds/terms, marginal uncertainty, assumptions and financial risk disclosed. |

No feature was silently dropped for bytes. Source shortfall is zero. The untested environment check and explicitly deferred release gates prevent claiming the complete release/submission process is finished.
