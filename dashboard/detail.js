window.createProtocolDetail = function (r, ui) {
  'use strict';
  const {el, fmt, data, rows, svg, add} = ui, all = data.universe;
  const p = all.find(p => p.slug === r.slug), f = r.farm, range = r.implied_range;
  const fit = data.value_diagnostics, coef = fit.coefficients, age = r.no_token_age_years;
  const excluded = new Set(fit.excludedPeers.map(p => p.slug));
  const peers = all.filter(p => p.lane === 'priced-peer' && !excluded.has(p.slug));
  const token = p => /^(priced-peer|token-recorded)$/.test(p.lane);
  const ageAt = p => p.listed_at ? (Date.parse(data.as_of) - Date.parse(p.listed_at)) / 31557600000 : null;
  const dist = p => Math.abs(log(p.tvl_usd / r.tvl_usd)) + (p.category === r.category ? 0 : 1.5) + (p.chains.some(c => r.chains.includes(c)) ? 0 : .5);
  const near = (set, n) => set.slice().sort((a, b) => dist(a) - dist(b) || a.slug.localeCompare(b.slug, 'en')).slice(0, n);
  const txt = (tag, text, cls) => el(tag, {text, class: cls || ''});
  const para = text => txt('p', text, 'tiny');
  const box = (cls, ...children) => el('div', {class: cls}, ...children);
  const sec = (title, body, cls) => el('section', {class: 'dsec d-' + cls}, txt('h3', title), body);
  const chart = (w, h, label) => svg('svg', {viewBox: `0 0 ${w} ${h}`, role: 'img', 'aria-label': label});
  const label = (n, x, y, text, anchor = 'middle') => add(n, 'text', {x, y, 'text-anchor': anchor}, text);
  const rect = (n, x, y, width, height, fill) => add(n, 'rect', {x, y, width, height, fill, rx: 2});
  const line = (n, x1, y1, x2, y2) => add(n, 'line', {x1, y1, x2, y2, stroke: '#a8bbb0'});
  const log = Math.log;
  const mint = '#39a77c', coral = '#df7b6b', cyan = '#43bce3';
  const hist = f.rank_histogram, maxCount = Math.max(...hist.map(b => b.count), 1);
  const histogram = box('rank-hist-small', hist.map(b => el('i', {
    title: `Rank ${b.rank}: ${b.count} refits`, style: `height:${Math.max(2, b.count / maxCount * 28)}px`
 })));
  function fan() {
    const n = chart(440, 58, 'Implied value: 80% outer band, 50% inner band');
    const lo = range.p10, hi = Math.max(lo + 1, range.p90), x = v => 12 + 416 * (v - lo) / (hi - lo);
    rect(n, 12, 15, 416, 25, '#e6eee9');
    rect(n, x(range.p25), 15, Math.max(1, x(range.p75) - x(range.p25)), 25, '#72bd9e');
    add(n, 'line', {x1: x(r.implied_value_usd), x2: x(r.implied_value_usd), y1: 8, y2: 47, stroke: '#123d2c', 'stroke-width': 3});
    label(n, 12, 55, fmt(lo), 'start'); label(n, 428, 55, fmt(hi), 'end');
    return n;
 }
  function waterfall(parts, logarithmic, width, caption) {
    const n = chart(width, 156, caption), values = parts.flatMap(p => [p.start, p.end]);
    const lo = Math.min(0, ...values), hi = Math.max(1, ...values);
    const y = v => 119 - (logarithmic ? Math.log1p(v) / Math.log1p(hi) : (v - lo) / (hi - lo)) * 90;
    const step = width / parts.length;
    line(n, 4, y(0), width - 4, y(0));
    parts.forEach((p, i) => {
      const x = i * step + 12, top = Math.min(y(p.start), y(p.end));
      if (i) line(n, x - step + 30, y(parts[i - 1].end), x, y(parts[i - 1].end));
      rect(n, x, top, 30, Math.max(2, Math.abs(y(p.start) - y(p.end))), i === parts.length - 1 ? cyan : p.end >= p.start ? mint : coral);
      label(n, x + 15, Math.max(11, top - 4), fmt(p.value)); label(n, x + 15, 137, p.name);
   });
    return box('', n, para(caption));
 }
  function bridge() {
    let total = r.tvl_usd;
    const names = ['TVL', 'base', 'size', 'category', 'growth', 'if-launch', 'odds', 'implied'];
    const parts = r.value_bridge.map((b, i) => {
      const start = b.factor === undefined ? 0 : total;
      total = b.factor === undefined ? b.value : total * b.factor;
      return {start, end: total, value: total, name: names[i]};
   });
    return waterfall(parts, true, 560, 'Fitted multiplicative bridge · log scale · USD totals.');
 }
  function scatter() {
    const n = chart(560, 188, 'Log TVL / mcap: peers, fitted curve, miss band and target');
    const xs = peers.map(p => log(p.tvl_usd)).concat(log(r.tvl_usd));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), x = v => 42 + (v - x0) / (x1 - x0 || 1) * 500;
    const pred = v => coef.a + coef.b * v + (coef.categoryEffects[r.category] || 0) + (coef.growth || 0) * (r.change_7d || 0);
    const miss = log(fit.typicalMiss.loo.fitted), ys = peers.map(p => log(p.mcap_usd));
    ys.push(pred(x0) - miss, pred(x1) + miss);
    const y0 = Math.min(...ys), y1 = Math.max(...ys), y = v => 154 - (v - y0) / (y1 - y0 || 1) * 130;
    line(n, 42, 154, 542, 154); line(n, 42, 20, 42, 154);
    const point = (v, offset) => `${x(v)},${y(pred(v) + offset)}`;
    add(n, 'polygon', {points: [point(x0, -miss), point(x1, -miss), point(x1, miss), point(x0, miss)].join(' '), fill: '#b8dfcf', opacity: .42});
    add(n, 'polyline', {points: [point(x0, 0), point(x1, 0)].join(' '), fill: 'none', stroke: '#167a58', 'stroke-width': 2});
    peers.forEach(p => add(n, 'circle', {cx: x(log(p.tvl_usd)), cy: y(log(p.mcap_usd)), r: 2.6, fill: '#899d91', opacity: .7}));
    near(peers, 5).forEach((p, i) => {
      const xx = x(log(p.tvl_usd)), yy = y(log(p.mcap_usd));
      label(n, xx + 10, yy - 8 - i * 2, p.name.slice(0, 17), 'start');
   });
    add(n, 'text', {x: x(log(r.tvl_usd)), y: y(pred(log(r.tvl_usd))) + 5, style: 'fill:#bb5d40;font-size:18px'}, '★');
    label(n, 292, 181, 'log TVL'); label(n, 8, 82, 'log value');
    return box('', n, para(`${peers.length} fitting peers · category curve · miss ×${fit.typicalMiss.loo.fitted.toFixed(2)}. Band is not a confidence interval.`));
 }
  const matched = all.filter(p => {
    const a = ageAt(p);
    return a !== null && p.lane !== 'excluded' && Math.abs(log(p.tvl_usd / r.tvl_usd)) < .75 && Math.abs(a - (age || 0)) < 1.5;
 });
  const matchedRate = matched.length ? matched.filter(token).length / matched.length : 0;
  function odds() {
    const pct = r.token_odds * 100, bins = Array(10).fill(0);
    all.filter(token).forEach(p => {const a = ageAt(p); if (a !== null) bins[Math.min(9, Math.floor(a * 2))]++;});
    const max = Math.max(...bins, 1);
    const bars = bins.map((count, i) => el('i', {title: `${i === 9 ? '≥4.5' : i / 2 + '–' + (i + 1) / 2} listing-age years: ${count}`, style: `height:${Math.max(2, count / max * 24)}px`}));
    const gauge = el('div', {class: 'odds-gauge', style: '--odds:' + pct + '%'}, txt('b', pct.toFixed(1) + '%'), txt('span', 'conditional odds'));
    return box('odds-grid', gauge,
      box('odds-terms', f.odds_contributions.map(t => box('', txt('b', t.term), txt('small', t.value)))),
      box('age-bars', bars), para(`${(matchedRate * 100).toFixed(0)}% of ${matched.length} size/age peers have token records.`),
      para('Bars: listing age of token-recorded peers; launch dates unavailable.'));
 }
  function tornado() {
    const terms = r.value_bridge.filter(b => b.factor !== undefined && b.factor > 0).map(b => ({name: b.step, value: b.factor}));
    terms.sort((a, b) => Math.abs(log(b.value)) - Math.abs(log(a.value)));
    const max = Math.max(...terms.map(t => Math.abs(log(t.value))), 1);
    return box('tornado', terms.map(t => {
      const up = t.value >= 1, width = Math.abs(log(t.value)) / max * 48;
      return box('t-row', txt('span', t.name), el('i', {class: up ? 'up' : 'down', style: `left:${up ? 50 : 50 - width}%;width:${width}%`}), txt('b', '×' + t.value.toPrecision(2)));
   }), para('Factor contributions, not ±1 s.e. sensitivity: coefficient standard errors unavailable.'));
 }
  function costs() {
    const c = f.costs, parts = [['Drop', f.expected_drop_usd], ['Gas', -c.gas_in_usd - c.gas_out_usd], ['Bridge', -c.bridge_usd], ['Slip', -c.slippage_usd], ['T-bill', -f.opportunity_usd], ['Risk', -f.risk_haircut_usd], ['Net', f.net_usd]];
    let total = 0;
    const bars = parts.map(([name, value], i) => {
      const start = i === 6 ? 0 : total;
      total = i === 6 ? value : total + value;
      return {name, value, start, end: total};
   });
    return waterfall(bars, false, 470, 'Drop: fit + assumed share. Fees, T-bill, risk: assumptions.');
 }
  function heatmap() {
    const active = ui.scenario();
    const caps = [...new Set([500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 500000, active.capital_usd])].sort((a, b) => a - b);
    const drops = [...new Set([0, 3, 5, 7, 10, 15, 25, 50, 100, active.drop_share])].sort((a, b) => a - b);
    const cells = drops.map(d => caps.map(c => ui.preview(r, c, d)));
    const grid = el('div', {class: 'heat-grid', style: '--cols:' + caps.length}, txt('span', 'Drop ↓ / Capital →', 'heat-label'), caps.map(c => txt('b', fmt(c), 'heat-head')));
    drops.forEach((d, j) => {
      grid.appendChild(txt('b', d + '%', 'heat-head'));
      caps.forEach((c, i) => {
        const f = cells[j][i], hot = f.net_usd > 0, here = c === active.capital_usd && d === active.drop_share;
        const edge = (j > 0 && (cells[j - 1][i].net_usd > 0) !== hot) || (i > 0 && (cells[j][i - 1].net_usd > 0) !== hot);
        grid.appendChild(el('button', {
          type: 'button', class: 'heat-cell ' + (hot ? 'positive' : 'negative') + (here ? ' here' : '') + (edge ? ' contour' : ''),
          'data-capital': c, 'data-drop': d, title: `${fmt(c)} capital · ${d}% drop · ${fmt(f.net_usd)} net · ${f.verdict}`,
          'aria-label': `Set capital ${fmt(c)} and drop share ${d} percent`, text: here ? '●' : edge ? '◇' : '', onclick: () => ui.setScenario(c, d)
       }));
     });
   });
    const be = f.break_even_drop_share_found ? `Break-even drop ${(f.break_even_drop_share * 100).toFixed(1)}% at ${fmt(active.capital_usd)}.` : 'No break-even drop up to 100% at this capital.';
    return box('heat-wrap', grid, para('● you are here · ◇ net break-even contour · click to recompute. ' + be));
 }
  function plan() {
    const steps = r.farm_plan, horizon = f.scenario.horizon_weeks, key = 'radar-plan-' + r.slug;
    const list = box('gantt', steps.map((p, i) => {
      let done = false;
      try {done = localStorage.getItem(key + '-' + i) === '1';} catch (_) {}
      const cb = el('input', {type: 'checkbox', checked: done ? 'checked' : null, 'aria-label': 'Complete ' + p.action});
      cb.addEventListener('change', () => {try {localStorage.setItem(key + '-' + i, cb.checked ? '1' : '0');} catch (_) {}});
      return box('g-row', cb, txt('span', 'W' + p.week, 'week'), box('g-track', el('i', {style: `left:${Math.min(94, p.week / horizon * 100)}%`})),
        box('g-copy', txt('b', p.action), txt('small', `${fmt(p.cost_usd)} · ${p.minutes} min · Safety gate: ${p.gate}`)), txt('p', p.why, 'tiny g-why'));
   }));
    const status = el('span', {class: 'tiny', 'aria-live': 'polite'});
    const button = (text, onclick) => el('button', {class: 'text-button', text, onclick});
    const exportButton = button('Export .ics', () => {
      const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Token Radar//Plan//EN'];
      steps.forEach((p, i) => {
        const day = new Date(Date.parse(data.as_of + 'T00:00:00Z') + p.week * 604800000).toISOString().slice(0, 10).replace(/-/g, '');
        lines.push('BEGIN:VEVENT', `UID:${r.slug}-${i}@token-radar`, 'DTSTART;VALUE=DATE:' + day, 'SUMMARY:' + p.action.replace(/[,;\\]/g, ' '), 'DESCRIPTION:' + p.why.replace(/[,;\\]/g, ' '), 'END:VEVENT');
     });
      lines.push('END:VCALENDAR');
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([lines.join('\r\n')], {type: 'text/calendar'}));
      a.href = url; a.download = r.slug + '-plan.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      status.textContent = 'Calendar exported.';
   });
    const copy = button('Copy as checklist', () => {
      const value = steps.map(p => `- [ ] W${p.week} ${p.action} — ${p.why} ($${p.cost_usd}, ${p.minutes} min; gate: ${p.gate})`).join('\n');
      if (navigator.clipboard?.writeText) navigator.clipboard.writeText(value).then(() => status.textContent = 'Checklist copied.', () => status.textContent = value);
      else status.textContent = value;
   });
    return box('', list, box('plan-actions', exportButton, copy, status));
 }
  const flags = r.risk_flags.map(flag => box('risk-flag', txt('b', '◇'), txt('span', flag.replace(/_/g, ' ')), txt('i', 'Observed')));
  ['Parent token link', 'Historical TVL volatility'].forEach(name => flags.push(box('risk-flag muted-flag', txt('b', '◇'), txt('span', name), txt('i', 'Unavailable in snapshot'))));
  const closest = near(peers, 8), maxCap = Math.max(...closest.map(p => p.mcap_usd));
  const peerCards = box('peer-list', closest.map(p => box('peer-row', txt('b', p.name), txt('span', `${p.category} · TVL ${fmt(p.tvl_usd)} · mcap ${fmt(p.mcap_usd)} · ${(p.mcap_usd / p.tvl_usd).toFixed(2)}×`), el('i', {style: `width:${p.mcap_usd / maxCap * 100}%`}))), para('Held-out residuals are not emitted by the shared fit.'));
  const similar = near(all.filter(p => /^(watchlist|early|off-list)$/.test(p.lane) && p.slug !== r.slug), 5);
  const similarCards = box('similar-list', similar.map(p => el('button', {type: 'button', class: 'similar-card', onclick: () => ui.open(p.slug)}, txt('b', p.name), txt('span', `${p.category} · ${fmt(p.tvl_usd)} · ${ageAt(p) === null ? 'age n/a' : ageAt(p).toFixed(1) + 'y'}`))));
  const {lane: _lane, reason: _reason, ...raw} = p;
  let hash = 2166136261;
  for (const c of JSON.stringify(raw)) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  const provenance = box('raw-data', para(`Source: ${data.source} · as of ${data.as_of} · model ${data.model_version}`), para('Row fingerprint · FNV-1a 32-bit: ' + (hash >>> 0).toString(16).padStart(8, '0')), txt('pre', JSON.stringify(raw, null, 2)));
  const prev = rows[r.rank - 2], next = rows[r.rank];
  const navButton = (target, text) => el('button', {class: 'text-button', text, onclick: () => {if (target) ui.open(target.slug);}});
  const nav = box('detail-nav', navButton(prev, '← ' + (prev?.name || 'Top')), el('button', {class: 'close', type: 'button', text: 'Close', onclick: ui.close}), navButton(next, (next?.name || 'End') + ' →'));
  const head = el('header', {class: 'detail-head'}, box('', txt('p', `RANK ${r.rank} / ${rows.length} · ${r.tier}`, 'eyebrow'), el('h2', {id: 'detail-title', text: r.name}), txt('p', `${r.category} · ${r.chains.join(', ')} · Rank range ${r.rank_range.join('–')} across ${data.bootstrap.replicates} refits`, 'sub'), histogram), nav);
  const facts = txt('p', `TVL ${fmt(r.tvl_usd)} · 7d ${r.change_7d === null ? 'n/a' : r.change_7d.toFixed(1) + '%'} · listed ${p.listed_at || 'date unavailable'} · no token for ${age === null ? 'unknown' : age.toFixed(1) + ' years (listing-age proxy)'}. No launch dates; bands and ranks are snapshot-conditional.`, 'detail-facts');
  const value = box('value-focus', txt('b', fmt(r.implied_value_usd)), fan(), para(`TVL × multiple × odds · P25 ${fmt(range.p25)} · P75 ${fmt(range.p75)}`));
  const reason = f.verdict === 'WAIT' ? 'Pause: 7-day TVL crosses the shared exit rule.' : f.verdict === 'SKIP' ? 'Reward does not cover costs and opportunity cost.' : f.verdict === 'FARM' ? 'Clears the shared threshold after estimated costs.' : 'Positive net, below hourly value-of-time threshold.';
  const verdict = box('verdict-box', txt('span', f.verdict, 'verdict ' + f.verdict.toLowerCase()), txt('b', `${fmt(f.net_usd)} net · ${fmt(f.net_per_hour)}/h`), para(reason), para(`${fmt(f.scenario.capital_usd)} capital · ${f.scenario.horizon_weeks} weeks · ${(f.scenario.drop_share * 100).toFixed(1)}% drop`));
  const baseRate = txt('b', (data.odds_diagnostics.event_rate * 100).toFixed(1) + '% snapshot cohort event rate');
  const matchedShare = txt('span', ' is the overall recorded-token base rate; size/age matched snapshot share: ' + (matchedRate * 100).toFixed(0) + '%.');
  const old = rows.filter(p => p.no_token_age_years >= 3).sort((a, b) => b.tvl_usd - a.tvl_usd)[0];
  const example = txt('p', old ? `${old.name} has remained without a token for ${old.no_token_age_years.toFixed(1)} listing-age years at ${fmt(old.tvl_usd)} TVL.` : 'No long-listed comparison is available.');
  const honest = txt('b', 'This page never says a token will launch.', 'honest-line');
  const counterBody = box('counter-case', baseRate, matchedShare, example, honest);
  const counter = sec('WHY IT MIGHT NEVER LAUNCH', counterBody, 'counter');
  const sections = [
    ['IMPLIED VALUE', value, 'value'], ['VALUE BRIDGE', bridge(), 'bridge'],
    ['SIZE CURVE', scatter(), 'curve'], ['LAUNCH ODDS', odds(), 'launch'], ['WHAT MOVES THIS NUMBER', tornado(), 'sensitivity'],
    ['FARM VERDICT · ACTIVE SCENARIO', verdict, 'verdict'], ['COST WATERFALL', costs(), 'cost'], ['CAPITAL × DROP SHARE', heatmap(), 'heat'],
    [`FARM PLAN · ${r.farm_plan.length} STEPS / ${f.scenario.horizon_weeks} WEEKS`, plan(), 'gantt'],
    ['EXIT RULES & RISK FLAGS', box('risk-list', flags), 'flags'], ['NEAREST PRICED PEERS', peerCards, 'nearest'],
    ['SIMILAR PRE-TOKEN PROTOCOLS', similarCards, 'similar'], ['RAW DATA & PROVENANCE', provenance, 'provenance']
  ];
  return el('aside', {class: 'detail-view', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title', 'data-slug': r.slug}, head, facts,
    sections.map(([title, body, cls], i) => sec(`D${i + 2} · ${title}`, body, cls)), counter);
};
