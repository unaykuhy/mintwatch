// Immutable interface metadata and snapshot geometry; farming remains live in the browser.
export default function buildHeroCopy(U: any[], R: any[]) {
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
  const flow = (x1: number, x2: number, y1: number, y2: number, h: number, color: string, key: string, label: string) => {
    const m = (x1 + x2) / 2;
    flows.push({ path: `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2} v${h} C${m} ${y2 + h} ${m} ${y1 + h} ${x1} ${y1 + h}Z`, label, x: x2 + 5, y: y2 + Math.max(7, h / 2 + 4), key, color });
  };
  let from = 20, to = 4, sub = 3;
  const scale = 154 / U.length;
  branches.forEach(([key, label, kids], i) => {
    const h = counts[key]! * scale, color = [ink.SKIP, '#8a9c91', ink.FARM][i]!;
    flow(85, 155, from, to, h, color, key, label + ' ' + counts[key]);
    let y = to;
    kids.forEach(k => { const h = counts[k]! * scale; flow(285, 400, y, sub, h, k === 'watchlist' ? '#8062d9' : color, k, k + ' ' + counts[k]); y += h; sub += Math.max(21, h) + 1; });
    from += h; to += h + 7;
  });
  return {
    tiers, ink, cats, lanes, counts, sectors, positions, flows,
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
    kpiNotes: ['Every protocol has a lane; every watchlist entry is ranked.', 'Lower is better.', 'Proxy outcomes.', 'Stated vs realised, held-out. Listing-age timing proxy.', 'Net/h distribution re-runs live with every input.'],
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
