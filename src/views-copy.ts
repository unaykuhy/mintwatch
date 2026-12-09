/** Immutable filter labels and presets derived from the ranked board. */
export default function buildViewsCopy(board: any[]) {
  const median = (values: number[]) => {
    values.sort((a, b) => a - b);
    return values.length ? (values[(values.length - 1) >> 1] + values[values.length >> 1]) / 2 : 0;
  };
  const maxTvl = Math.max(...board.map(row => row.tvl_usd));
  const minGrowth = Math.min(...board.map(row => row.change_7d).filter(value => value !== null));
  return {
    fields: [['TVL', 'tvl_usd'], ['Odds', 'token_odds'], ['Implied', 'implied_value_usd'], ['Net/h', 'farm.net_per_hour'], ['Setup hours', 'setup'], ['Age years', 'no_token_age_years'], ['7d change %', 'change_7d']],
    setup: Object.fromEntries(board.map(row => [row.slug, row.farm_plan.filter((step: any) => !step.week).reduce((sum: number, step: any) => sum + step.minutes / 60, 0)])),
    presets: [
      ['Best per hour', { Sort: true }],
      ['Prime targets (big & likely)', { TVL: [median(board.map(row => row.tvl_usd)), maxTvl], Odds: [median(board.map(row => row.token_odds)), 1] }],
      ['Watchlist only', { tier: 'watchlist' }],
      ['Low-capital farms (< $1k)', { Capital: true }],
      ['Fresh (< 6 months, no token)', { 'Age years': [0, .5] }],
      ['Giants ($1B+ TVL)', { TVL: [1e9, maxTvl] }],
      ['Cooling off (7d TVL < −10% → WAIT)', { verdict: 'WAIT', '7d change %': [Math.min(minGrowth, -10), -10 - 1e-12] }],
      ['Not ranked — why?', { Excluded: true }],
    ],
    chips: { Sort: 'Net per hour', Capital: 'Break-even below $1k', Excluded: 'Not ranked' },
    tiers: ['watchlist', 'early', 'off-list'], verdicts: ['FARM', 'WATCH', 'SKIP', 'WAIT'], groups: ['Category', 'Chain'],
    sorts: { rank: 'rank', name: 'protocol name', tvl: 'TVL', age: 'listing age', odds: 'token odds', launch: 'if-launch value', value: 'implied value', net: 'net per hour' },
    ranges: 'Ranges · TVL / odds / value / time', search: 'Search name, slug, category, chain', searchAria: 'Search protocols',
    clear: 'Clear filters', save: 'Save view', send: 'Send to Farm Book', title: 'Your filtered field',
    hoursLabel: 'median h/week per protocol',
    radarLegend: 'Bright = matches · dim = outside filter',
  };
}
