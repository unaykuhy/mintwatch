import copy from './detail-copy.ts';

type Node = [string, Record<string, number | string>, string?];
interface Figure { width: number; height: number; nodes: number[]; table: number; key: string }

/** Immutable, interned geometry and exact tables; scenario charts remain in the browser. */
export default function detailView(universe: any[], board: any[], value: any, evidence: any, asOf: string, eventRate: number) {
  const nodes: Node[] = [], tables: any[][][] = [], rows: Record<string, any> = {};
  const nodeIds = new Map<string, number>(), tableIds = new Map<string, number>();
  const intern = <T>(items: T[], ids: Map<string, number>, item: T) => {
    const key = JSON.stringify(item), known = ids.get(key);
    if (known !== undefined) return known;
    const id = items.length; items.push(item); ids.set(key, id); return id;
  };
  const money = (v: number) => {
    const x = Math.abs(v), sign = v < 0 ? '-$' : '$';
    for (const [scale, suffix] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) if (x >= scale) return sign + (x / scale).toFixed(2) + suffix;
    return sign + x.toFixed(0);
  };
  const log = Math.log, peers = universe.filter(p => p.lane === 'priced-peer' && !value.excludedPeers.some((x: any) => x.slug === p.slug));
  const peerTable = peers.map(p => [p.name, p.tvl_usd, p.mcap_usd]);
  const age = (p: any) => p.listed_at ? (Date.parse(asOf) - Date.parse(p.listed_at)) / 315576e5 : null;
  const older = board.filter(p => p.no_token_age_years >= 3).sort((a, b) => b.tvl_usd - a.tvl_usd)[0];
  const bins = new Array<number>(10).fill(0);
  universe.filter(p => /^(priced-peer|token-recorded)$/.test(p.lane)).forEach(p => { const a = age(p); if (a !== null) bins[Math.min(9, a * 2 | 0)]++; });
  for (const row of board) {
    const figures: Record<string, any> = {}; rows[row.slug] = figures;
    const raw = universe.find(p => p.slug === row.slug);
    const similar = universe.filter(p => p.lane !== 'excluded' && age(p) !== null && Math.abs(log(p.tvl_usd / row.tvl_usd)) < .75 && Math.abs(age(p)! - (row.no_token_age_years || 0)) < 1.5);
    const rate = similar.filter(p => /^(priced-peer|token-recorded)$/.test(p.lane)).length / (similar.length || 1);
    const node = (tag: string, attrs: any, ...children: any[]): any => [tag, attrs, children];
    const rankDescription = 'Bootstrap rank counts; value refits with fixed odds and listing-age proxy.';
    let hue = 0; for (const c of row.name) hue = (hue * 31 + c.charCodeAt(0)) | 0;
    const counts = row.farm.rank_histogram, refits = counts.reduce((sum: number, p: any) => sum + p.count, 0), peak = Math.max(...counts.map((p: any) => p.count), 1);
    const rankBars = counts.map((p: any) => node('i', { title: `Rank ${p.rank}: ${p.count} refits`, style: `height:${Math.max(2, 28 * p.count / peak)}px` }));
    const rankTable = node('table', {}, node('thead', {}, node('tr', {}, node('th', {}, 'Rank'), node('th', {}, 'Refits'))), node('tbody', {}, ...counts.map((p: any) => node('tr', {}, node('td', {}, String(p.rank)), node('td', {}, String(p.count))))));
    const rankFigure = node('figure', {}, node('div', { class: 'rh', role: 'group', 'aria-label': rankDescription }, ...rankBars), node('figcaption', {}, node('p', { class: 'tiny' }, rankDescription)), node('details', {}, node('summary', {}, copy.chartTable), rankTable));
    figures.meta = {
      gauge: node('span', { role: 'img', 'aria-label': `${(100 * row.token_odds).toFixed(1)}% conditional snapshot token odds; listing-age proxy`, style: `display:inline-grid;place-items:center;width:96px;height:96px;border-radius:50%;background:conic-gradient(var(--a) ${100 * row.token_odds}%,var(--b) 0)` }, node('b', { style: 'display:grid;place-items:center;width:76px;height:76px;border-radius:50%;background:var(--s)' }, (100 * row.token_odds).toFixed(1) + '%')),
      header: [
        node('button', { class: 'tb crumb' }, `Board / ${row.tier} / ${row.category}`),
        node('p', { class: 'eyebrow' }, `RANK ${row.rank} / ${board.length}`),
        node('div', { class: 'pn' }, node('span', { class: 'avatar', 'aria-hidden': 'true', style: '--hue:' + Math.abs(hue % 360) }, row.name.split(/\s+/).map((s: string) => s[0]).slice(0, 2).join('')), node('h2', {}, row.name)),
        node('p', { class: 'sub' }, `${row.category} · ${row.chains.join(', ')} · rank ${row.rank_range.join('–')} / ${refits} refits`), rankFigure,
      ],
      facts: `TVL ${money(row.tvl_usd)} · 7d ${row.change_7d ?? 'n/a'}% · no token for ${row.no_token_age_years?.toFixed(1) ?? 'unknown'} yr · listed ${raw.listed_at || 'unknown'}. Listing-age proxy; conditional bands/ranks.`,
      agePeerNote: `${(rate * 100).toFixed(0)}% of ${similar.length} size/age peers record a token; listing-age proxy.`,
      rules: node('div', { class: 'risk-list' },
        node('div', { class: 'rf' }, node('b', {}, 'Weekly exit gate'), node('span', {}, row.farm_plan.find((step: any) => step.week === 2).gate)),
        node('div', { class: 'rf' }, node('b', {}, 'Exit actions'), node('span', {}, row.farm_plan.find((step: any) => step.week === 3).action)),
        node('div', { class: 'rf' }, node('b', {}, 'Snapshot flags'), node('span', {}, row.risk_flags.length ? row.risk_flags.map((flag: string) => flag.replaceAll('_', ' ')).join(' · ') : 'No data-triggered exit flag')),
        node('div', { class: 'rf' }, node('b', {}, 'Missing evidence'), node('span', {}, copy.absent.join(' · ') + ': not in snapshot'))),
      similar: node('div', { class: 'si' }, ...row.farm.similar_pre_token.map(({ slug, distance }: any) => {
        const p = universe.find(peer => peer.slug === slug);
        return node('button', { class: 'sc', 'data-slug': slug }, node('b', {}, p.name), node('span', {}, `${p.category} · ${money(p.tvl_usd)} · distance ${distance.toFixed(2)}`));
      }), node('p', { class: 'tiny' }, evidence.peer_distance)),
      counter: [
        ...(older ? [`${older.name}: no token recorded after ${older.no_token_age_years.toFixed(1)} listing-age years; ${money(older.tvl_usd)} TVL.`] : []),
        `${(100 * eventRate).toFixed(1)}% cohort token rate; ${(100 * rate).toFixed(0)}% among size/age peers. This page never says a token will launch.`,
      ],
    };
    let drawing: number[] = [];
    const add = (tag: string, attr: Node[1], text?: string) => drawing.push(intern(nodes, nodeIds, [tag, attr, text]));
    const line = (x: number, y: number, X: number, Y: number) => add('line', { x1: x, y1: y, x2: X, y2: Y, stroke: '#899d92' });
    const rect = (x: number, y: number, width: number, height: number, fill: string) => add('rect', { x, y, width, height, fill });
    const text = (x: number, y: number, v: any, anchor = 'middle') => add('text', { x, y, 'text-anchor': anchor }, String(v));
    const finish = (key: string, width: number, height: number, values: any[][]) => {
      figures[key] = { width, height, nodes: drawing, table: intern(tables, tableIds, values), key }; drawing = [];
    };
    const p = row.implied_range, iv = row.implied_value_usd, tv = row.tvl_usd;
    const scale = (v: number) => 12 + 416 * (v - p.p10) / (p.p90 - p.p10 || 1);
    rect(12, 15, 416, 25, '#d6e5dd'); rect(scale(p.p25), 15, scale(p.p75) - scale(p.p25), 25, '#72bd9e');
    line(scale(iv), 8, scale(iv), 48); text(12, 61, money(p.p10), 'start'); text(428, 61, money(p.p90), 'end');
    finish('range', 440, 66, Object.entries(p).filter(([key]) => key !== 'coverage'));
    let running = tv;
    const bridge = row.value_bridge.map((part: any, index: number) => {
      const start = part.factor === undefined ? 0 : running;
      running = part.factor === undefined ? part.value : running * part.factor;
      const label = part.factor === undefined ? money(running) : '×' + Number(part.factor.toPrecision(3));
      return { name: copy.bridgeSteps[index], start, end: running, value: running, label };
    });
    const top = Math.max(1, ...bridge.flatMap((part: any) => [part.start, part.end]));
    const bridgeY = (v: number) => 130 - 105 * Math.log1p(v) / Math.log1p(top);
    bridge.forEach((part: any, index: number) => {
      const x = 12 + index * 536 / bridge.length, y = Math.min(bridgeY(part.start), bridgeY(part.end));
      line(x, bridgeY(0), x + 30, bridgeY(0));
      rect(x, y, 30, Math.max(2, Math.abs(bridgeY(part.start) - bridgeY(part.end))), index === bridge.length - 1 ? '#43bce3' : part.end >= part.start ? '#39a77c' : '#df7b6b');
      if (index && part.start) line(x - 536 / bridge.length + 30, bridgeY(part.start), x, bridgeY(part.start));
      text(x + 15, Math.max(12, y - 6), part.label); text(x + 15, 155, part.name);
    });
    finish('bridge', 560, 174, bridge.map((part: any) => [part.name, part.value]));
    const nearest = row.farm.nearest_priced.map((p: any) => universe.find(q => q.slug === p.slug));
    const c = value.coefficients, fitted = (x: number) => c.a + c.b * x + (c.categoryEffects[row.category] || 0) + (c.growth || 0) * (row.change_7d || 0);
    const xs = peers.map(p => log(p.tvl_usd)).concat(log(tv)), lo = Math.min(...xs), hi = Math.max(...xs), band = log(value.typicalMiss.loo.fitted);
    const ys = peers.map(p => log(p.mcap_usd)).concat(fitted(lo) - band, fitted(hi) + band), min = Math.min(...ys), max = Math.max(...ys);
    const curveX = (v: number) => 34 + 304 * (v - lo) / (hi - lo || 1), curveY = (v: number) => 160 - 136 * (v - min) / (max - min || 1);
    line(34, 160, 338, 160); line(34, 24, 34, 160);
    add('polygon', { points: [[lo, -band], [hi, -band], [hi, band], [lo, band]].map(([a, b]) => [curveX(a), curveY(fitted(a) + b)].join(',')).join(' '), fill: '#b8dfcf', opacity: .5 });
    line(curveX(lo), curveY(fitted(lo)), curveX(hi), curveY(fitted(hi)));
    peers.forEach(p => add('circle', { cx: curveX(log(p.tvl_usd)), cy: curveY(log(p.mcap_usd)), r: 2.6, fill: '#899d91' }));
    nearest.slice(0, 5).forEach((p: any, index: number) => { const y = 28 + 28 * index; line(curveX(log(p.tvl_usd)), curveY(log(p.mcap_usd)), 356, y - 5); add('text', { x: 364, y, style: p.name.length > 18 ? 'font-size:16px' : '' }, p.name); });
    text(curveX(log(tv)), curveY(fitted(log(tv))) + 5, '★'); text(280, 188, 'log TVL → / log market cap ↑');
    finish('curve', 560, 194, peerTable);
    const inputs: Record<string, number> = { Intercept: 1, 'Log TVL': log(tv), ['Category: ' + row.category]: 1, '7-day growth': row.change_7d || 0 };
    const sensitivity = evidence.coefficients.filter((c: any) => c.term in inputs).map((c: any) => ({ name: c.term, delta: Math.abs(c.se * inputs[c.term]) })).sort((a: any, b: any) => b.delta - a.delta).map((c: any) => ({ ...c, low: iv * Math.exp(-c.delta), high: iv * Math.exp(c.delta) }));
    const sensitivityMax = Math.max(...sensitivity.map((part: any) => part.high), 1), sensitivityX = (v: number) => 292 + 248 * v / sensitivityMax;
    sensitivity.forEach((part: any, index: number) => { const y = 20 + index * 32; text(4, y + 4, part.name, 'start'); rect(sensitivityX(part.low), y - 7, Math.max(2, sensitivityX(part.high) - sensitivityX(part.low)), 14, '#72bd9e'); line(sensitivityX(iv), y - 10, sensitivityX(iv), y + 10); });
    finish('tornado', 560, 42 + sensitivity.length * 32, sensitivity.map((part: any) => [part.name, part.low, part.high]));
    const ratioMax = Math.max(...nearest.map((p: any) => p.mcap_usd / p.tvl_usd), 1);
    nearest.forEach((p: any, index: number) => { const y = 20 + index * 26, ratio = p.mcap_usd / p.tvl_usd; text(4, y, p.name, 'start'); rect(220, y - 12, ratio / ratioMax * 230, 15, '#72bd9e'); text(548, y, '×' + ratio.toFixed(3), 'end'); });
    finish('peers', 560, nearest.length * 26 + 18, nearest.map((p: any) => [p.name + ' / ' + p.category, p.tvl_usd, p.mcap_usd, p.mcap_usd / p.tvl_usd, log(p.mcap_usd / evidence.predictions.find((v: any) => v.slug === p.slug).predicted)]));
    bins.forEach((v, index) => rect(8 + index * 53, 46 - v / Math.max(...bins, 1) * 40, 47, v / Math.max(...bins, 1) * 40, '#72bd9e'));
    finish('ages', 560, 54, bins.map((v, index) => [index === 9 ? '≥4.5' : `${index / 2}–${(index + 1) / 2}`, v]));
    const effects = row.farm.odds_effects || [], effectMax = Math.max(...effects.map((p: any) => Math.abs(p.value)), .01);
    line(310, 6, 310, effects.length * 26 + 10);
    effects.forEach((p: any, index: number) => { const y = 24 + index * 26, w = Math.abs(p.value) / effectMax * 210; text(4, y, p.term, 'start'); rect(p.value < 0 ? 310 - w : 310, y - 12, w, 15, p.value < 0 ? '#df7b6b' : '#39a77c'); });
    finish('effects', 560, 32 + effects.length * 26, effects.map((p: any) => [p.term, p.value]));
  }
  return { nodes, tables, rows };
}
