# MINTWATCH

[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![Live rank](https://make.fun/badge/token-radar-01/unaykuhy/mintwatch/rank.svg)](https://make.fun/c/token-radar-01)
[![Live reward](https://make.fun/badge/token-radar-01/unaykuhy/mintwatch/reward.svg)](https://make.fun/c/token-radar-01)

MINTWATCH is a pre-token observatory for make.fun bounty `token-radar-01`. It ranks protocols by modelled implied value, explains the evidence, and costs farming plans against the reader's capital and time. All figures come from the sealed November 14, 2026 snapshot or deterministic calculations from it.

## Run locally

Use Node 22 with TypeScript stripping enabled, or a newer compatible Node release. Supply the sealed snapshot; it is intentionally not committed.

```sh
node --experimental-strip-types main.ts --input /path/to/snapshot.json --output /tmp/mintwatch-output
```

The output directory can also be set with `MAKEFUN_OUTPUT_DIR`. Open `/tmp/mintwatch-output/dashboard/index.html` directly in a browser. The dashboard uses local scripts and embedded data, with no CDN or remote data requests. Build outputs must stay outside this repository.

`main.ts` writes `board.json`, `data.js`, the static dashboard including the shared farm evaluator, three screenshots, and the kit-built `dossier.json`. The dashboard source is capped at 65,536 bytes.

## What the snapshot supports

The universe contains 758 protocols: 198 ranked, 416 with token records, and 144 excluded. All 40 watchlist slugs are ranked. Each ranked protocol has implied value, uncertainty ranges, and a nine-step costed farm plan. The default $5,000 and 3 hours/week scenario produces 0 FARM, 44 WAIT, and 154 SKIP verdicts.

The value model fits 117 cleaned peers. Typical miss is x3.60 versus x4.76 flat in leave-one-out testing, and x2.84 versus x4.91 in listing-cohort walk-forward testing. Odds Brier scores are 0.1472 versus 0.2226 base rate in ten-fold testing, and 0.1203 versus 0.2182 in walk-forward testing. Isotonic recalibration is not applied.

There are no token-launch dates in this snapshot. Listing age is a timing proxy, not an observed launch clock. Empirical P50/P80 bands cover 50.43%/81.20% of the 117 pooled held-out residuals used to construct their cutoffs. Those percentages are not an independent future-coverage guarantee. Rank ranges use 200 value-model refits while holding snapshot token odds fixed; their mean P90-P10 spread is 37.62 places. Size and category are jointly fitted rather than separately selected.

Farming fees, drop share, risk, points history, deposit yield and the value of time are labelled assumptions. Expected values are not forecasts. No recorded token does not prove that a protocol has no token, and nothing here promises a launch. Not financial advice.

## Dashboard

The header theme button switches between the default dark Observatory and light Daylight Paper themes and remembers the choice when browser storage is available. The board includes a radar, universe reconciliation, scenario presets and filters. Detail views expose value and cost bridges, peers, a capital/drop-share heatmap, and a locally saved plan checklist. Evidence and Method explain validation and assumptions. Farm Book, compare, command search, protocol-lane lookup and calendar export support exploration.

## Screenshots

All three committed screenshots are JPEG images at 1440 x 1080 pixels, each no larger than 512 KiB.

- [Board](screenshots/1-board.jpg)
- [Protocol detail](screenshots/2-detail.jpg)
- [Filtered view](screenshots/3-filtered.jpg)

## Scope and provenance

The classification, value, odds, conformal, bootstrap, farm and plan modules are the existing deterministic models. Dashboard presentation does not change their results. `vendor/makefun-board.ts` is the supplied dossier builder. The project is MIT licensed; see [LICENSE](LICENSE).

Row 9 QA is complete for the current local kit. This is not a submission. The three live badge URLs are the official kit templates for this repository; an HTTP HEAD check returned 200 and SVG content types on December 6, 2026. Badge values come from make.fun and do not assert that this entry has been submitted or ranked.

## Validation and release status

See [QA.md](QA.md) for the final validation results, the full concept audit, and remaining release work. Two clean builds are byte-identical. The official board contract now checks the emitted top-level `farm_steps` directly. Output files are 0644 and child directories are 0755; the output mount itself is not chmodded.

Node 22.23.4 runs successfully from `/`, with one CPU and networking disabled. A Docker run with an enforced 1 GiB ceiling remains untested because Docker and the cgroup memory controller are unavailable. Browser QA covers direct disk use, offline routes, both themes, all 198 protocol details, filtered navigation, compare and keyboard behavior.

The dashboard adds a session-level High Contrast toggle, an embedded SVG favicon, one-coefficient sensitivity using bootstrap standard errors, and priced-peer LOO log residuals. Marginal sensitivity holds other coefficients and odds fixed and ignores their correlation; it is not a joint interval. Peer similarity remains a labelled heuristic. Previous/next follows the current filtered order when the open protocol is in that list.

The generated dossier remains canonical and below 4 MiB. Its source text budget includes metadata and code fences, so the builder explicitly cuts the last five lines (867 bytes) of `views.js`; no extra raw diagnostics or duplicated snapshot are embedded in the dossier. All validation diagnostics are rendered by the dashboard from local `data.js`.

The installed kit is level 44. A fresh level-127 kit download requires the user's approval before bundling or submitting. Native harness sessions pass the local provenance checks, but the final bundle and run record remain pending. Do not replace native recorded sessions with reconstructed transcripts. GitHub About description, homepage and topics must be set by the user in GitHub settings.
