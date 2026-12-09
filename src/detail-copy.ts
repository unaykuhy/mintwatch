/** Immutable English labels and chart alternatives carried with the local UI data. */
export default {
  titles: ['IMPLIED VALUE', 'VALUE BRIDGE', 'SIZE CURVE', 'LAUNCH ODDS', 'SENSITIVITY · ±1 S.E.', 'FARM VERDICT · SCENARIO', 'COST WATERFALL', 'CAPITAL × DROP SHARE', 'FARM PLAN', 'EXIT RULES & RISK FLAGS', 'NEAREST PRICED PEERS', 'SIMILAR PRE-TOKEN PEERS', 'RAW DATA & PROVENANCE'],
  classes: ['value', 'bridge', 'curve', 'launch', 'sensitivity', 'verdict', 'cost', 'heat', 'gantt', 'flags', 'nearest', 'similar', 'provenance'],
  captions: {
    range: 'Outer P10–P90; inner P25–P75. Marker = TVL × fitted multiple × token odds.',
    bridge: 'Log USD: totals start at zero; × labels show factors connecting consecutive totals. Listing-age odds.',
    curve: 'Priced peers, fitted curve and typical LOO error band; not a confidence interval. Log TVL → / log market cap ↑. Star marks this protocol.',
    ages: 'Token-recorded listing-age histogram; listing age is not launch timing.',
    tornado: 'Coefficient ±1 bootstrap s.e.; largest first; odds fixed, covariance ignored.',
    costs: 'Expected drop less assumed fees, opportunity cost and risk; linear USD.',
    heat: '● active · ◇ break-even boundary · select a cell to recompute.',
    effects: 'Signed fitted logistic components in log-odds units. Cohort odds also use the listing-age CDF; these components do not sum to the displayed conditional probability.',
  },
  heads: {
    range: ['Quantile', 'USD'], bridge: ['Step', 'USD'], curve: ['Peer', 'TVL', 'Cap'],
    ages: ['Listing-age years', 'Count'], tornado: ['Term', 'Minus s.e.', 'Plus s.e.'],
    odds: ['Input', 'Value', 'Meaning'], peers: ['Peer / category', 'TVL', 'Cap', 'Cap/TVL', 'LOO log residual'],
    heat: ['Capital ($)', 'Drop (%)', 'Net ($)', 'Verdict'], ranks: ['Rank', 'Refits'], effects: ['Term', 'Log-odds component'],
  },
  verdict: { WAIT: 'TVL crossed the exit rule.', SKIP: 'Reward is below costs.', FARM: 'Net clears your hourly threshold.', WATCH: 'Positive net, below hourly threshold.' },
  absent: ['Parent token', 'Historical TVL volatility'],
  bridgeSteps: ['TVL', 'base', 'size', 'category', 'growth', 'if-launch', 'odds', 'implied'],
  costSteps: ['Drop', 'Gas', 'Bridge', 'Slip', 'T-bill', 'Risk', 'Net'],
  chartTable: 'Chart data table', counterTitle: 'WHY IT MIGHT NEVER LAUNCH',
};
