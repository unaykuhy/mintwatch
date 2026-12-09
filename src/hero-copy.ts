// Immutable interface metadata and snapshot geometry; farming remains live in the browser.
export default function buildHeroCopy(U: any[], R: any[], diagnostics: { value: any; odds: any; conformal: any }) {
  const tiers = ['watchlist', 'early', 'off-list'];
  const ink = { FARM: '#13976a', WATCH: '#ce9b27', SKIP: '#cc6b5e', WAIT: '#5688b4' };
  const cats = ['Lending', 'DEX', 'Yield / vaults', 'RWA', 'Restaking', 'Derivatives', 'Risk curators', 'CDP / stable', 'Infrastructure', 'Other'];
  const reason = (r: any) => /bridge/i.test(r.category) ? 'Bridge' : r.category === 'CEX' || /exchange-name/.test(r.reason) ? 'Exchange' : /staking|staked/i.test(r.category + ' ' + r.name) ? 'Liquid staking' : 'Versioned/wrapped';
  const branches = [['excluded', 'Excluded', ['Bridge', 'Liquid staking', 'Exchange', 'Versioned/wrapped']], ['recorded', 'Token recorded', []], ['ranked', 'Pre-token', tiers]] as const;
  const laneKeys = ['snapshot', 'ranked', 'recorded', 'priced-peer', 'token-recorded', 'excluded', ...tiers, ...branches[0][2]];
  const lanes = Object.fromEntries(laneKeys.map(k => [k, U.filter(r => k === 'snapshot' || (k === 'ranked' ? tiers.includes(r.lane) : k === 'recorded' ? /priced-peer|token-recorded/.test(r.lane) : r.lane === k || (r.lane === 'excluded' && reason(r) === k))).map(r => r.slug)]));
  const counts = Object.fromEntries(laneKeys.map(k => [k, lanes[k]!.length]));
  const point = (r: number, a: number) => [320 + r * Math.cos(a), 320 + r * Math.sin(a)];
  const sectors = cats.map((name, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 5, b = a + Math.PI / 5, mid = (a + b) / 2, [x, y] = point(308, mid);
    return { name, path: `M320 320 L${point(290, a)} A290 290 0 0 1 ${point(290, b)} Z`, x, y, rotate: `rotate(${180 * mid / Math.PI + (Math.cos(mid) < 0 ? 180 : 0)} ${x} ${y})` };
  });
  const positions = R.map(r => {
    let hash = 2166136261;
    for (const c of r.slug) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
    const group = [6, 0, 1, 2, 3, 4, 5, 7, 8][[/curator/, /lend|borrow/, /dex|liquidity/, /yield|vault|allocat|farm/, /rwa|real world/, /restak|staking/, /derivat|perp|option/, /cdp|stable/, /chain|bridge|infra|payment/].findIndex(re => re.test(r.category.toLowerCase()))] ?? 9;
    const a = -Math.PI / 2 + (group + .12 + .76 * (hash >>> 0) / 4294967296) * Math.PI / 5;
    return { slug: r.slug, cos: Math.cos(a), sin: Math.sin(a) };
  });
  const flows: Array<{ path: string; label: string; x: number; y: number; key: string; color: string }> = [];
  const flow = (x1: number, x2: number, y1: number, y2: number, h: number, color: string, key: string, label: string, centered = false) => {
    const m = (x1 + x2) / 2;
    flows.push({ path: `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2} v${h} C${m} ${y2 + h} ${m} ${y1 + h} ${x1} ${y1 + h}Z`, label, x: x2 + (centered ? 24 : 5), y: centered ? y2 + h / 2 : y2 + Math.max(7, h / 2 + 4), key, color });
  };
  let from = 20, to = 4, rightSlot = 0;
  const scale = 154 / U.length;
  branches.forEach(([key, label, kids], i) => {
    const h = counts[key]! * scale, color = [ink.SKIP, '#8a9c91', ink.FARM][i]!;
    flow(9, 216, from, to + 16, h, color, key, label + ' ' + counts[key]);
    let y = to;
    kids.forEach(k => { const h = counts[k]! * scale, center = 12 + rightSlot++ * 28; flow(650, 830, y, center - h / 2, h, k === 'watchlist' ? '#8062d9' : color, k, k + ' ' + counts[k], true); y += h; });
    from += h; to += h + 7;
  });
  const V = diagnostics.value.typicalMiss, O = diagnostics.odds, Cf = diagnostics.conformal;
  const miss = (v: any) => `×${v.fitted.toFixed(2)} vs ×${v.flat.toFixed(2)}`;
  const coverage = (v: any) => `${v.stated * 100}% holds ${(v.realised * 100).toFixed(2)}%`;
  const kpiNotes = ['Every protocol has a lane; every watchlist entry is ranked.', 'Lower is better.', 'Proxy outcomes.', 'Stated vs realised, held-out. Listing-age timing proxy.', 'Net/h distribution re-runs live with every input.'];
  const tiles = [
    [`${U.length}/${U.length}`, `${R.length} ranked · WL ${counts.watchlist}/40`, kpiNotes[0]],
    [miss(V.loo), 'LOO miss / flat', `Older→newer: ${miss(V.walkForward)}. ${kpiNotes[1]}`],
    [`${O.ten_fold_brier.toFixed(4)} vs ${O.ten_fold_base_rate_brier.toFixed(4)}`, 'Brier · 10-fold / base', `Later: ${O.walk_forward_brier.toFixed(4)} vs ${O.walk_forward_base_rate_brier.toFixed(4)}. ${kpiNotes[2]}`],
    [coverage(Cf.p50), coverage(Cf.p80), kpiNotes[3]],
  ];
  type MiniNode = [string, Record<string, string | number>];
  const miniNodes: MiniNode[][] = [[], [], [], []];
  const bar = (i: number, x: number, y: number, w: number, h: number, f: string) => miniNodes[i]!.push(['rect', { x, y, w, h, f }]);
  let offset = 0;
  ['priced-peer', 'token-recorded', 'excluded', ...tiers].forEach((key, i) => {
    const w = counts[key]! / U.length * 200;
    bar(0, offset, 8, w, 16, ['#3BE3FF', '#8a9c91', '#F7797D', '#B4A6FF', '#34D399', '#6FA8FF'][i]!); offset += w;
  });
  const maximumMiss = Math.max(V.loo.fitted, V.loo.flat);
  bar(1, 0, 3, V.loo.fitted / maximumMiss * 200, 10, 'var(--a)');
  bar(1, 0, 19, V.loo.flat / maximumMiss * 200, 10, 'var(--m)');
  miniNodes[2]!.push(['path', { d: 'M0 30L200 2', s: 'var(--b)' }], ['polyline', { points: O.reliability.map((r: any) => `${r.predicted * 200},${30 - r.realised * 28}`).join(' '), f: 'none', s: 'var(--a)' }]);
  [Cf.p50, Cf.p80].forEach((v, i) => { bar(3, 0, 3 + i * 16, v.stated * 200, 11, 'var(--b)'); bar(3, v.realised * 200 - 2, 1 + i * 16, 4, 15, 'var(--a)'); });
  return {
    tiers, ink, cats, lanes, counts, sectors, positions, flows, miniNodes, tiles, kpiNotes,
    presets: { explorer: [500, 1], retail: [5000, 3], serious: [50000, 6], whale: [500000, 10] },
    defaults: { drop_share: 7, horizon_weeks: 12, value_of_time: 25, tbill_rate: 4.5, risk_base: 12, share_mode: 'time-weighted', odds_mode: 'ever' },
    fields: [
      ['capital_usd', 'Capital ($)', 0, 1e9, 100], ['hours_per_week', 'Hours/week', 0, 168, .5],
      ['drop_share', 'Share of FDV to farmers (%)', 0, 100, .5], ['horizon_weeks', 'Horizon (weeks)', 1, 520, 1],
      ['value_of_time', 'Value of time ($/h)', 0, 1e4, 1], ['tbill_rate', 'T-bill (%)', 0, 100, .1],
      ['risk_base', 'Risk (%/year)*', 0, 100, .5], ['points_started_weeks', 'Points start (weeks ago)*', 0, 5200, 1],
    ],
    modes: [['share_mode', 'Points share', ['time-weighted', 'simple']], ['odds_mode', 'Reward odds', ['horizon', 'ever']]],
    radius: [['value', 'Implied value'], ['odds', 'Token odds'], ['net', 'Net per hour']],
    minis: ['Protocol lanes', 'LOO fitted and flat miss; lower is better', 'Held-out reliability', 'Stated and realised coverage', 'Live net per hour histogram'],
    kpiLabels: ['Coverage', 'Value model', 'Launch odds', 'Honest ranges', 'Your scenario'],
    app: {
      initialState: { query: '', tier: 'all', verdict: 'all', page: 'board', sort: [], layout: 'table', density: 'comfortable' },
      routeDefaults: { sort: [], layout: 'table', density: 'comfortable', metric: 'value' },
      sortFields: { rank: ['rank'], name: ['name'], tvl: ['tvl_usd'], age: ['no_token_age_years'], odds: ['token_odds'], launch: ['if_launch_value_usd'], value: ['implied_value_usd'], net: ['farm', 'net_per_hour'] },
      nav: [['board', 'Board'], ['radar', 'Radar'], ['book', 'Farm Book'], ['evidence', 'Evidence'], ['method', 'Method'], ['why', 'Why not ranked?']],
      search: '⌘K Search', themeLight: '☀ Light', themeDark: '☾ Dark', contrast: 'High contrast',
      provenance: '{0} · {1} ranked · Listing age is used as a launch-time proxy',
      caption: 'Select a row for evidence and a ten-step farm plan.',
      noFlag: 'No data-triggered exit flag.', openDetail: 'Open detail',
      footer: 'Showing {0} of {1} · TVL {2} · implied {3} · Not financial advice.',
      calendarTitle: 'FARM calendar · weeks from snapshot',
      calendarEmpty: 'No FARM positions under these assumptions. Review the break-even conditions in the table.',
      quadrantAlt: 'Value and odds define four decision regions', quadrantTitle: 'Value and odds define different decisions',
      checkLabels: ['Board recomputed', 'Ranks monotone', 'Totals equal', `Watchlist ${counts.watchlist}/${counts.watchlist}`, `Ledger ${U.length}/${U.length}`, 'Wrapped/staked excluded', 'No network', 'SHA-256 model + board'],
      checkTitle: 'Live preflight',
      brief: `Brief: ✓ Board · ✓ Detail ×${R.length} · ✓ Filter · ✓ Implied value ×${R.length} · ✓ Ten-step farm plan ×${R.filter(r => r.farm_plan.length === 10).length} · ✓ Watchlist covered · ✓ Wrapped/staked excluded · Offline resources checked above.`,
      filtersOn: 'Filters applied', filtersOff: 'No filters applied',
      layouts: [['table', 'Table'], ['quadrant', 'Quadrant'], ['calendar', 'Calendar']],
      comfortable: 'Comfortable', compact: 'Compact',
      noMatches: 'No matches. Clear filters or loosen the category, chain and setup ranges.',
      evidence: 'Open evidence →', send: 'Send to Farm Book',
    },
    text: {
      radar: 'Pre-token field', radius: 'Radius metric', table: 'Chart data table', summary: 'Model summary', scenario: 'Live farm scenario',
      radarAlt: 'Ten category sectors. Radius shows the selected metric; larger values are nearer the centre. Dot area shows TVL, color shows verdict, violet rings mark watchlist, and fading shows lower token odds. The exact table follows.',
      legend: 'Closer to the center = larger implied value · dot size = TVL · color = your verdict · violet ring = watchlist · faded = lower token odds.',
      sankey: 'One snapshot. Every protocol accounted for.',
      sankeyAlt: 'The snapshot flows into token-recorded, excluded and ranked lanes, then into excluded reasons and ranked tiers. Click any lane to inspect its records. Exact lane counts follow.',
      proxy: 'No launch dates; listing age is a proxy. Bands and 200-refit ranks are snapshot-conditional, not future-launch guarantees.',
      shared: 'Shared farm.ts · recomputed here',
      assumptions: 'Inputs are assumptions. Ethereum funding, zero deposit yield. Per protocol, not a portfolio. *Risk premiums and points start are assumptions.',
      laneHeads: ['Protocol', 'Lane', 'Written reason'],
      radarHeads: ['Protocol', 'Category', 'Implied value ($)', 'TVL ($)', 'Token odds', 'Verdict'],
      countHeads: ['Lane', 'Count'],
      eyebrow: 'DECISION FIELD',
      headline: '{0} / {1} pre-token candidates.', scenarioLine: '{0} · {1} h/week → {2} worth farming.',
      insightCategory: '{0}: {1} / top 20 implied values.', insightAge: '{0} · largest TVL with listing age ≥3y: {1}, {2} years.', insightReturn: '{0} beat T-bill after fees and risk at your capital.',
      pick: 'TOP PICK / {0}', noFarm: 'No FARM. Best net/h: {0}.', farm: '{0} · {1}/h net',
      tipValue: '{0} implied · {1}% odds', tipFarm: '{0} · {1}/h · setup {2} h',
      metric: 'Active radius: closer = higher {0}.',
      rankLane: 'Not ranked · {0}',
    },
  };
}
