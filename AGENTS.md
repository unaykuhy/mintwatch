# MINTWATCH Project Brief

Project: MINTWATCH, an entry for make.fun bounty `token-radar-01` ("Build the best token launch radar", $1,325; deadline 2026-12-14 10:00 UTC).

## English Only

The dashboard must be in English only. Every UI string, label, headline, insight, tooltip, error message, screenshot text, dossier, and README must be in English. All text written for this project must be in English. Do not write Indonesian words in any file.

## Data Authority

The mockup is illustrative, not data. These five names from the mockup do not exist in the snapshot and must NEVER appear in any board, data, code, or dashboard text: Northgate Vaults, Halcyon Lend, Meridian Perps, Quill RWA, Tessera Stable.

Names and numbers must come ONLY from the 2026-11-14 snapshot and the model computed from it. The snapshot contains 758 protocols, has a $50M floor, and includes a watchlist of 40 slugs. Real top names include Sentora Curator, Steakhouse Financial, Gauntlet, Veda, and USDD.

## Screenshots

Deliver 3-4 screenshot files covering the board, detail, and filtered views. Each screenshot must be 1440x1080 and at most 512 KiB. Target 300-350 KB per file.

## Dashboard Source Budget

The dossier shows at most 65,536 bytes of dashboard source, so the judge reads only that much. Keep dashboard source under 65,536 bytes, measure its byte count continuously during development, and NEVER minify it.

## Board and Protocol Reconciliation

- The board must contain 100-4000 rows and cover all 40 watchlist slugs.
- Ranks must be exactly 1 through N, with no gaps or duplicates.
- Implied value must never increase as rank numbers ascend.
- Each row must have `farm_steps` containing 3-12 strings, each 20-600 characters long.
- Reconcile all 758 protocols into lanes: ranked + token-recorded + excluded = 758.
- Every protocol must have a lane and a written reason.

## Clean-Room Rules

Every entry file must be written by an agent session. NEVER copy files from any other repository. No script may write files into this repository. Do not keep generated log or data files in this repository.
