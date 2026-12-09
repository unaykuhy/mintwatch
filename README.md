# MINTWATCH

[![make.fun bounty](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![Live rank](https://make.fun/badge/token-radar-01/unaykuhy/mintwatch/rank.svg)](https://make.fun/c/token-radar-01)
[![Live reward](https://make.fun/badge/token-radar-01/unaykuhy/mintwatch/reward.svg)](https://make.fun/c/token-radar-01)

MINTWATCH is a pre-token observatory for make.fun bounty `token-radar-01`. It ranks protocols by modelled implied value, shows the evidence, and costs farming plans against your capital and time. Every name and figure comes from the sealed November 14, 2026 snapshot or deterministic calculations from it.

## Run locally

Use Node 22 with TypeScript stripping enabled, or a newer compatible Node release. Supply the sealed snapshot; it is intentionally not committed.

```sh
node --experimental-strip-types main.ts --input /path/to/snapshot.json --output /tmp/mintwatch-output
```

The output directory can also be set with `MAKEFUN_OUTPUT_DIR`. Open `/tmp/mintwatch-output/dashboard/index.html` directly in a browser. Local scripts, compressed embedded data and local fonts support offline use. Build outputs must stay outside this repository.

`main.ts` writes `board.json`, `data.js`, the static dashboard with its shared farm evaluator, four screenshots, and the canonical kit-built `dossier.json`. Dashboard source is capped at 65,536 bytes. All ten dashboard source files fit completely in the dossier.

## What the snapshot supports

The 758 protocols reconcile into 198 ranked candidates, 416 token-recorded/priced peers, and 144 exclusions. Every protocol has a lane and written reason. All 40 watchlist protocols are ranked. Each ranked row has implied value and a ten-step, protocol-specific farm plan. The default $5,000 and 3 hours/week scenario produces 0 FARM, 44 WAIT and 154 SKIP verdicts.

The value model fits 117 cleaned peers. Typical miss is x3.60 versus x4.76 flat in leave-one-out testing, and x2.84 versus x4.91 in listing-cohort walk-forward testing. Odds Brier scores are 0.1472 versus 0.2226 base rate in ten-fold testing, and 0.1203 versus 0.2182 in walk-forward testing. Held-out isotonic recalibration is tested and rejected.

Jackknife+ intervals are tested independently in outer five-fold evaluation: P50 holds 49.57% and P80 holds 82.05% across 117 held-out peers. These are measured snapshot coverage rates, not future-coverage guarantees. Rank ranges use 200 value-model refits with snapshot token odds fixed; their mean P90-P10 spread is 37.62 places. Size and category are jointly fitted.

The snapshot has no token-launch dates. Listing age is a timing proxy. Fees, drop share, risk, points history, deposit yield and the value of time are labelled assumptions. Expected values are not forecasts. No recorded token does not prove that a protocol has no token. Nothing here promises a launch. Not financial advice.

## Explore

Board and full-screen Radar support linked brushing, three radius metrics, exact chart tables, sortable headers, density controls, interval candles, inline plans, quadrant and calendar views. Five live KPI charts lead to eight Evidence charts. Every protocol detail includes value and cost bridges, a peer curve, an odds gauge and contributions, coefficient sensitivity, a capital/drop-share heatmap, a ten-step Gantt/checklist, normalized neighbours and raw provenance.

Filters, sorts, scenarios, comparisons and Farm Book state travel in the URL and restore with Back. Farm Book shares the evaluator and calendar with the board. Compare, command search, keyboard shortcuts, plain-language explanations, a five-step tour, filtered CSV/JSON exports and ICS/checklist exports support exploration. Dark, light and High Contrast modes use local fonts; reduced motion and `still=1` disable animation.

## Screenshots

All four committed JPEGs are 1440 x 1080, between 300,000 and 350,000 bytes, and below 512 KiB.

- [Board](screenshots/1-board.jpg)
- [Protocol detail](screenshots/2-detail.jpg)
- [Complete ten-step plan](screenshots/3-detail-plan.jpg)
- [Filtered board](screenshots/4-filtered.jpg)

## Validation and release status

See [QA.md](QA.md) for the Round 4 defect audit and earlier feature validation. The Round 4 builds use Node 24.22.1 and produce byte-identical output directories. All 198 detail layouts pass label-boundary and horizontal-overflow checks. The browser reports zero errors and zero remote requests. The earlier evaluator audit compares src/farm.ts across 1,584 evaluations and 13 result fields.

Dashboard source is 64,595 bytes; dossier text is 65,433 bytes with no omitted source. The board is byte-identical to the redesign baseline; main.ts, the model and the vendor builder are unchanged. Earlier row-10 work introduced independent jackknife+ testing and ten-step plans. The project is MIT licensed; see [LICENSE](LICENSE). Font licensing is in [FONT-LICENSE](FONT-LICENSE).

GitHub About, homepage and required topics were verified with a read-only API call. The three live badges use official repository templates; they do not claim a submitted rank.

An enforced Docker 1 GiB RAM test remains untested because Docker and a usable memory controller are unavailable. The dedicated 100% authorship session, final run record/bundle and submission remain separate, explicitly deferred work. No kit was downloaded, no bundle was created, and nothing was submitted in this continuation.
