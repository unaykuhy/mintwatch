// Protocol evidence view; all observations come from RADAR and farm.ts.
window.createProtocolDetail = function (row, ui) {
  'use strict';
  var el = ui.el, fmt = ui.fmt, data = ui.data, rows = ui.rows, all = data.universe || [];
  var protocol = all.find(function (p) { return p.slug === row.slug; }) || {};
  var farm = row.farm || {}, range = row.implied_range || {}, age = row.no_token_age_years;
  var hist = farm.rank_histogram || [], fit = data.value_diagnostics.coefficients || {};
  var priced = all.filter(function (p) { return p.lane === 'priced-peer' && p.tvl_usd > 0 && p.mcap_usd > 0; });
  var excluded = new Set((data.value_diagnostics.excludedPeers || []).map(function (p) { return p.slug; }));
  var fitting = priced.filter(function (p) { return !excluded.has(p.slug); });
  var peers = near(fitting, 8), neighbors = near(all.filter(function (p) { return ['watchlist', 'early', 'off-list'].indexOf(p.lane) >= 0 && p.slug !== row.slug; }), 5);
  function sec(title, body, cls) { return el('section', { class: 'dsec ' + (cls || '') }, el('h3', { text: title }), body); }
  function s(tag, attrs, value) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); }); if (value !== undefined) n.textContent = value; return n; }
  function add(parent, tag, attrs, value) { var n = s(tag, attrs, value); parent.appendChild(n); return n; }
  function text(x, y, value, cls, anchor) { return s('text', { x: x, y: y, class: cls || '', 'text-anchor': anchor || 'middle' }, value); }
  function ageAt(p) { if (!p.listed_at || !data.as_of) return null; var n = (Date.parse(data.as_of) - Date.parse(p.listed_at)) / 31557600000; return Number.isFinite(n) && n >= 0 ? n : null; }
  function dist(p) { return Math.abs(Math.log(Math.max(1, p.tvl_usd)) - Math.log(Math.max(1, row.tvl_usd))) + (p.category === row.category ? 0 : 1.5) + ((p.chains || []).some(function (c) { return (row.chains || []).indexOf(c) >= 0; }) ? 0 : .5); }
  function near(set, count) { return set.slice().sort(function (a, b) { return dist(a) - dist(b) || (a.slug < b.slug ? -1 : 1); }).slice(0, count); }
  function histogram() {
    var box = el('div', { class: 'rank-hist-small', title: 'Bootstrap rank counts across 200 refits' });
    var max = hist.reduce(function (m, b) { return Math.max(m, b.count); }, 1);
    hist.forEach(function (b) { box.appendChild(el('i', { title: 'Rank ' + b.rank + ': ' + b.count + ' refits', style: 'height:' + Math.max(2, b.count / max * 28) + 'px' })); });
    return box;
  }
  function fan() {
    var svg = s('svg', { viewBox: '0 0 440 58', role: 'img', 'aria-label': 'Implied value range with 80 percent and 50 percent bands' });
    var lo = Math.max(0, range.p10 || 0), hi = Math.max(lo + 1, range.p90 || row.implied_value_usd || 1), scale = function (v) { return 12 + 416 * (v - lo) / (hi - lo); };
    add(svg, 'rect', { x: 12, y: 15, width: 416, height: 25, rx: 5, fill: '#e6eee9' });
    add(svg, 'rect', { x: scale(range.p25 || lo), y: 15, width: Math.max(1, scale(range.p75 || hi) - scale(range.p25 || lo)), height: 25, rx: 5, fill: '#72bd9e' });
    add(svg, 'line', { x1: scale(row.implied_value_usd), x2: scale(row.implied_value_usd), y1: 8, y2: 47, stroke: '#123d2c', 'stroke-width': 3 });
    svg.appendChild(text(12, 55, fmt(lo), '', 'start')); svg.appendChild(text(428, 55, fmt(hi), '', 'end'));
    return svg;
  }
  function bridgeChart() {
    var svg = s('svg', { viewBox: '0 0 560 156', role: 'img', 'aria-label': 'Value bridge from TVL through fitted multipliers and token odds' });
    var source = row.value_bridge || [], vals = [], cur = row.tvl_usd;
    source.forEach(function (b, i) {
      if (i === 0) cur = b.value || row.tvl_usd;
      else if (b.factor !== undefined) cur *= b.factor;
      else if (b.value !== undefined) cur = b.value;
      vals.push({ label: b.step, value: Math.max(0, cur), factor: b.factor });
    });
    var max = Math.max.apply(null, vals.map(function (v) { return v.value; }).concat([1]));
    var base = 119, step = 560 / Math.max(1, vals.length), prev = null;
    vals.forEach(function (v, i) {
      var x = step * i + 14, h = Math.max(3, Math.log1p(v.value) / Math.log1p(max) * 84), y = base - h;
      if (prev) add(svg, 'line', { x1: prev.x + 30, y1: prev.y, x2: x, y2: y, stroke: '#a8bbb0', 'stroke-dasharray': '3 3' });
      add(svg, 'rect', { x: x, y: y, width: 30, height: h, rx: 3, fill: i === vals.length - 1 ? '#43bce3' : !prev || v.value >= prev.value ? '#39a77c' : '#df7b6b' });
      svg.appendChild(text(x + 15, Math.max(11, y - 4), fmt(v.value), 'chart-value'));
      svg.appendChild(text(x + 15, 137, v.label.replace('category effect', 'category').replace('7-day growth', 'growth').replace('if-launch value', 'if-launch'), 'chart-label'));
      prev = { x: x, y: y };
    });
    return svg;
  }
  function scatter() {
    var svg = s('svg', { viewBox: '0 0 560 188', role: 'img', 'aria-label': 'Log TVL versus log market cap for fitting priced peers, fitted curve, uncertainty band, and this protocol' });
    var xvals = fitting.map(function (p) { return Math.log(p.tvl_usd); }).concat([Math.log(row.tvl_usd)]);
    var x0 = Math.min.apply(null, xvals), x1 = Math.max.apply(null, xvals), a = Number(fit.a) || 0, b = Number(fit.b) || 0;
    var effect = Number((fit.categoryEffects || {})[row.category]) || 0, growth = Number(fit.growth) || 0;
    var gx = function (v) { return 42 + (v - x0) / (x1 - x0 || 1) * 500; };
    var pred = function (x) { return a + b * x + effect + growth * (row.change_7d || 0); };
    var miss = Math.max(1.2, Number((data.value_diagnostics.typicalMiss || {}).loo && data.value_diagnostics.typicalMiss.loo.fitted) || 1.2);
    var ys = fitting.map(function (p) { return Math.log(p.mcap_usd); }).concat([pred(Math.log(row.tvl_usd)) - Math.log(miss), pred(Math.log(row.tvl_usd)) + Math.log(miss)]);
    var y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), gy = function (v) { return 154 - (v - y0) / (y1 - y0 || 1) * 130; };
    add(svg, 'line', { x1: 42, y1: 154, x2: 542, y2: 154, stroke: '#91a49a' });
    add(svg, 'line', { x1: 42, y1: 20, x2: 42, y2: 154, stroke: '#91a49a' });
    var band = [], upper = [], lower = [];
    for (var i = 0; i <= 20; i++) { var x = x0 + (x1 - x0) * i / 20, yy = pred(x); upper.push([gx(x), gy(yy + Math.log(miss))]); lower.unshift([gx(x), gy(yy - Math.log(miss))]); band.push(gx(x) + ',' + gy(yy)); }
    add(svg, 'polygon', { points: upper.concat(lower).map(function (p) { return p.join(','); }).join(' '), fill: '#b8dfcf', opacity: .42 });
    add(svg, 'polyline', { points: band.join(' '), fill: 'none', stroke: '#167a58', 'stroke-width': 2 });
    fitting.forEach(function (p) { add(svg, 'circle', { cx: gx(Math.log(p.tvl_usd)), cy: gy(Math.log(p.mcap_usd)), r: 2.6, fill: '#899d91', opacity: .7 }); });
    var targetX = Math.log(row.tvl_usd), targetY = pred(targetX), closest = near(fitting, 5);
    add(svg, 'text', { x: gx(targetX), y: gy(targetY) + 5, fill: '#bb5d40', 'font-size': 18 }, '★');
    closest.forEach(function (p, i) { var x = gx(Math.log(p.tvl_usd)), y = gy(Math.log(p.mcap_usd)); add(svg, 'line', { x1: x, y1: y, x2: x + 8, y2: y - 7 - i * 2, stroke: '#8a9a90' }); svg.appendChild(text(x + 10, y - 8 - i * 2, p.name.slice(0, 17), 'chart-label', 'start')); });
    svg.appendChild(text(292, 181, 'log TVL', 'chart-label')); svg.appendChild(text(8, 82, 'log value', 'chart-label'));
    return svg;
  }
  function oddsChart() {
    var box = el('div', { class: 'odds-grid' }), pct = Math.max(0, Math.min(100, row.token_odds * 100));
    var gauge = el('div', { class: 'odds-gauge', style: '--odds:' + pct + '%' }, el('b', { text: pct.toFixed(1) + '%' }), el('span', { text: 'conditional odds' }));
    box.appendChild(gauge);
    var terms = farm.odds_contributions || [];
    box.appendChild(el('div', { class: 'odds-terms' }, terms.map(function (t, i) { return el('div', null, el('span', { text: t.term }), el('i', { style: 'width:' + Math.max(8, pct - i * 12) + '%' }), el('small', { text: t.value })); })));
    var bins = Array(10).fill(0), token = all.filter(function (p) { return ['priced-peer', 'token-recorded'].indexOf(p.lane) >= 0; });
    token.forEach(function (p) { var a = ageAt(p); if (a !== null) bins[Math.min(9, Math.floor(a * 2))]++; });
    var max = Math.max.apply(null, bins.concat([1])), chart = el('div', { class: 'age-bars', title: 'Listing-age proxy for protocols with token records' }, bins.map(function (n, i) { return el('i', { title: (i / 2).toFixed(1) + '–' + ((i + 1) / 2).toFixed(1) + ' years: ' + n, style: 'height:' + Math.max(2, n / max * 32) + 'px' }); }));
    box.appendChild(chart);
    var cohort = all.filter(function (p) { var a = ageAt(p); return a !== null && p.tvl_usd > 0 && p.lane !== 'excluded' && Math.abs(Math.log(p.tvl_usd / Math.max(1, row.tvl_usd))) < .75 && Math.abs(a - (age || 0)) < 1.5; }).sort(function (a, b) { return dist(a) - dist(b); }).slice(0, 30);
    var rate = cohort.length ? cohort.filter(function (p) { return p.lane === 'priced-peer' || p.lane === 'token-recorded'; }).length / cohort.length : 0;
    box.appendChild(el('p', { class: 'tiny', text: 'Peers this size and age have a token record in ' + (rate * 100).toFixed(0) + '% of the snapshot (' + cohort.length + ' matched protocols).' }));
    box.appendChild(el('p', { class: 'tiny', text: 'No token-launch dates are in the snapshot; listing age is a timing proxy. Bars summarize the row-level terms supplied with this estimate.' }));
    return box;
  }
  function tornado() {
    var factors = (row.value_bridge || []).filter(function (x) { return x.factor !== undefined && Number(x.factor) > 0; }).map(function (x) { return { name: x.step, value: Number(x.factor) }; });
    factors.push({ name: 'Token odds', value: Math.max(.001, row.token_odds) });
    factors.sort(function (a, b) { return Math.abs(Math.log(b.value)) - Math.abs(Math.log(a.value)); });
    var max = Math.max.apply(null, factors.map(function (x) { return Math.abs(Math.log(x.value)); }).concat([1]));
    return el('div', { class: 'tornado' }, factors.map(function (x) { var pos = x.value >= 1, w = Math.abs(Math.log(x.value)) / max * 48; return el('div', { class: 't-row' }, el('span', { text: x.name }), el('i', { class: pos ? 'up' : 'down', style: 'left:' + (pos ? 50 : 50 - w) + '%;width:' + w + '%' }), el('b', { text: '×' + x.value.toPrecision(2) })); }), el('p', { class: 'tiny', text: 'The fitted model does not publish coefficient standard errors. Bars show the row-specific factor contributions, not ±1 s.e. estimates.' }));
  }
  function costs() {
    var c = farm.costs || {}, parts = [['Expected drop', farm.expected_drop_usd, 'fitted'], ['Gas round trip', (c.gas_in_usd || 0) + (c.gas_out_usd || 0), 'assumption'], ['Bridge', c.bridge_usd || 0, 'assumption'], ['Slippage', c.slippage_usd || 0, 'assumption'], ['T-bill opportunity', farm.opportunity_usd, 'assumption'], ['Risk haircut', farm.risk_haircut_usd, 'assumption'], ['Net', farm.net_usd, 'result']];
    return el('div', { class: 'cost-flow' }, parts.map(function (p, i) { return el('div', { class: i === parts.length - 1 ? 'cost-total' : '' }, el('span', { text: p[0] }), el('b', { class: 'num ' + (i === parts.length - 1 ? '' : i ? 'neg' : 'pos'), text: (i && i < 6 ? '−' : '') + fmt(p[1]) }), el('small', { text: p[2] })); }));
  }
  function heatmap() {
    var caps = [500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 500000], drops = [0, 3, 5, 7, 10, 15, 25, 50, 100], active = ui.scenario(), cells = [];
    drops.forEach(function (d) { caps.forEach(function (c) { var f = ui.preview(row, c, d), hot = f.net_usd > 0, same = Math.abs(c - active.capital_usd) < Math.max(1, c * .08) && Math.abs(d - active.drop_share) < 1; cells.push({ c: c, d: d, f: f, hot: hot, here: same }); }); });
    var body = el('div', { class: 'heat-wrap' }), grid = el('div', { class: 'heat-grid', style: '--cols:' + caps.length });
    grid.appendChild(el('span', { text: 'Drop share ↓ / Capital →', class: 'heat-label' }));
    caps.forEach(function (c) { grid.appendChild(el('b', { class: 'heat-head', text: fmt(c) })); });
    drops.forEach(function (d) { grid.appendChild(el('b', { class: 'heat-head', text: d + '%' })); caps.forEach(function (c) {
      var cell = cells.find(function (x) { return x.c === c && x.d === d; }), before = cells.find(function (x) { return x.c === c && x.d === d - 2; }), edge = before && before.hot !== cell.hot;
      var intensity = Math.min(1, Math.abs(cell.f.net_usd) / Math.max(1, row.tvl_usd * .001)), red = cell.hot ? 232 - intensity * 58 : 226 - intensity * 35, green = cell.hot ? 244 - intensity * 35 : 205 - intensity * 75;
      grid.appendChild(el('button', { type: 'button', class: 'heat-cell' + (cell.here ? ' here' : '') + (edge ? ' contour' : ''), style: 'background:rgb(' + red + ',' + green + ',' + (cell.hot ? 226 : 198) + ')', title: 'Capital ' + fmt(c) + ' · ' + d + '% drop · ' + fmt(cell.f.net_usd) + ' net · ' + cell.f.verdict, 'aria-label': 'Set capital ' + fmt(c) + ' and drop share ' + d + ' percent', text: cell.here ? '●' : edge ? '◇' : '', onclick: function () { ui.setScenario(c, d); } }));
    }); });
    body.appendChild(grid); body.appendChild(el('p', { class: 'tiny', text: '● active scenario · ◇ break-even contour across tested capital cells. Select a cell to recompute the board.' }));
    return body;
  }
  function plan() {
    var steps = row.farm_plan || [], horizon = Math.max(1, Number(farm.scenario && farm.scenario.horizon_weeks) || 12), key = 'radar-plan-' + row.slug, list = el('div', { class: 'gantt' });
    steps.forEach(function (p, i) {
      var done = false; try { done = localStorage.getItem(key + '-' + i) === '1'; } catch (_) {}
      var cb = el('input', { type: 'checkbox', checked: done ? 'checked' : null, 'aria-label': 'Complete ' + p.action });
      cb.addEventListener('change', function () { try { localStorage.setItem(key + '-' + i, cb.checked ? '1' : '0'); } catch (_) {} });
      var x = Math.min(94, Number(p.week) / horizon * 100);
      list.appendChild(el('div', { class: 'g-row' }, cb, el('span', { class: 'week', text: 'W' + p.week }), el('div', { class: 'g-track' }, el('i', { style: 'left:' + x + '%' })), el('div', { class: 'g-copy' }, el('b', { text: p.action }), el('small', { text: fmt(p.cost_usd) + ' · ' + p.minutes + ' min · Safety gate: ' + p.gate })), el('p', { class: 'tiny g-why', text: p.why })));
    });
    var status = el('span', { class: 'tiny', 'aria-live': 'polite' });
    var exportButton = el('button', { class: 'text-button', text: 'Export .ics', onclick: function () { var lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Token Radar//Plan//EN']; steps.forEach(function (p, i) { var day = new Date(Date.parse((data.as_of || '2026-11-14') + 'T00:00:00Z') + p.week * 604800000).toISOString().slice(0, 10).replace(/-/g, ''); lines.push('BEGIN:VEVENT', 'UID:' + row.slug + '-' + i + '@token-radar', 'DTSTART;VALUE=DATE:' + day, 'SUMMARY:' + p.action.replace(/[,;\\]/g, ' '), 'DESCRIPTION:' + p.why.replace(/[,;\\]/g, ' '), 'END:VEVENT'); }); lines.push('END:VCALENDAR'); var a = document.createElement('a'), url = URL.createObjectURL(new Blob([lines.join('\r\n')], { type: 'text/calendar' })); a.href = url; a.download = row.slug + '-plan.ics'; a.click(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); status.textContent = 'Calendar exported.'; } });
    var copy = el('button', { class: 'text-button', text: 'Copy as checklist', onclick: function () { var value = steps.map(function (p, i) { return '- [ ] W' + p.week + ' ' + p.action + ' — ' + p.why + ' ($' + p.cost_usd + ', ' + p.minutes + ' min; gate: ' + p.gate + ')'; }).join('\n'); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(value).then(function () { status.textContent = 'Checklist copied.'; }, function () { status.textContent = value; }); else status.textContent = value; } });
    return el('div', null, list, el('div', { class: 'plan-actions' }, exportButton, copy, status));
  }
  function risk() {
    var flags = row.risk_flags || [], list = flags.map(function (f) { return el('div', { class: 'risk-flag' }, el('b', { text: '◇' }), el('span', { text: f.replace(/_/g, ' ') }), el('i', { text: 'Observed' })); });
    [['Parent token link', 'Unavailable in snapshot fields'], ['Historical TVL volatility', 'Unavailable from this single snapshot']].forEach(function (x) { list.push(el('div', { class: 'risk-flag muted-flag' }, el('b', { text: '◇' }), el('span', { text: x[0] }), el('i', { text: x[1] }))); });
    return el('div', { class: 'risk-list' }, list);
  }
  function peerCards() {
    var max = peers.reduce(function (m, p) { return Math.max(m, p.mcap_usd || 0); }, 1);
    return el('div', { class: 'peer-list' }, peers.map(function (p) { var ratio = p.mcap_usd / p.tvl_usd; return el('div', { class: 'peer-row' }, el('b', { text: p.name }), el('span', { text: (p.category || 'Unknown') + ' · TVL ' + fmt(p.tvl_usd) + ' · mcap ' + fmt(p.mcap_usd) + ' · ' + ratio.toFixed(2) + '×' }), el('i', { style: 'width:' + (p.mcap_usd / max * 100) + '%' })); }));
  }
  function similarCards() { return el('div', { class: 'similar-list' }, neighbors.map(function (p) { var match = rows.find(function (x) { return x.slug === p.slug; }); return el('button', { type: 'button', class: 'similar-card', onclick: function () { if (match) ui.open(p.slug); } }, el('b', { text: p.name }), el('span', { text: (p.category || 'Unknown') + ' · ' + fmt(p.tvl_usd) + ' · ' + (ageAt(p) === null ? 'age n/a' : ageAt(p).toFixed(1) + 'y') })); })); }
  function fingerprint(value) { var h = 2166136261; value.split('').forEach(function (c) { h = Math.imul(h ^ c.charCodeAt(0), 16777619); }); return ('00000000' + (h >>> 0).toString(16)).slice(-8); }
  var raw = { slug: protocol.slug, name: protocol.name, category: protocol.category, chains: protocol.chains, tvl_usd: protocol.tvl_usd, change_7d: protocol.change_7d, mcap_usd: protocol.mcap_usd, listed_at: protocol.listed_at, gecko_id: protocol.gecko_id, symbol: protocol.symbol };
  var prev = rows[row.rank - 2], next = rows[row.rank];
  var nav = el('div', { class: 'detail-nav' }, el('button', { class: 'text-button', text: '← ' + (prev ? prev.name : 'Top'), onclick: function () { if (prev) ui.open(prev.slug); } }), el('button', { class: 'close', type: 'button', text: 'Close', onclick: ui.close }), el('button', { class: 'text-button', text: (next ? next.name : 'End') + ' →', onclick: function () { if (next) ui.open(next.slug); } }));
  var head = el('header', { class: 'detail-head' }, el('div', null, el('p', { class: 'eyebrow', text: 'RANK ' + row.rank + ' / ' + rows.length + ' · ' + row.tier }), el('h2', { id: 'detail-title', text: row.name }), el('p', { class: 'sub', text: (row.category || 'Unknown') + ' · ' + (row.chains || []).join(', ') + ' · Rank range ' + (row.rank_range || []).join('–') + ' across 200 refits' }), histogram()), nav);
  var facts = el('p', { class: 'detail-facts', text: 'TVL ' + fmt(row.tvl_usd) + ' · 7d ' + (row.change_7d === null ? 'n/a' : row.change_7d.toFixed(1) + '%') + ' · listed ' + (protocol.listed_at || 'date unavailable') + ' · no token for ' + (age === null ? 'unknown' : age.toFixed(1) + ' years (listing-age proxy)') });
  var value = sec('D2 · IMPLIED VALUE', el('div', { class: 'value-focus' }, el('b', { text: fmt(row.implied_value_usd) }), fan(), el('p', { text: 'TVL × multiple × odds · P10 ' + fmt(range.p10) + ' · P25 ' + fmt(range.p25) + ' · P75 ' + fmt(range.p75) + ' · P90 ' + fmt(range.p90) })), 'half');
  var bridge = sec('D3 · VALUE BRIDGE', bridgeChart(), 'half');
  var curve = sec('D4 · SIZE CURVE', el('div', null, scatter(), el('p', { class: 'tiny', text: fitting.length + ' fitting priced peers · log TVL / log mcap · shaded band uses typical held-out miss ×' + Number((data.value_diagnostics.typicalMiss || {}).loo.fitted || 0).toFixed(2) + '.' })), 'half');
  var launch = sec('D5 · LAUNCH ODDS', oddsChart(), 'half');
  var sensitivity = sec('D6 · WHAT MOVES THIS NUMBER', tornado());
  var verdict = sec('D7 · FARM VERDICT · ACTIVE SCENARIO', el('div', { class: 'verdict-box' }, el('span', { class: 'verdict ' + (farm.verdict || '').toLowerCase(), text: farm.verdict || 'Unrated' }), el('b', { text: fmt(farm.net_usd) + ' net · ' + fmt(farm.net_per_hour) + '/h' }), el('p', { text: farm.verdict === 'WAIT' ? 'Pause: the snapshot 7-day TVL move crosses the shared exit rule.' : farm.verdict === 'SKIP' ? 'Expected reward does not cover modeled costs and opportunity cost.' : farm.verdict === 'FARM' ? 'The evaluated scenario clears the shared model threshold after estimated costs.' : 'Net is positive, but below the shared hourly value-of-time threshold.' })), 'half');
  var cost = sec('D8 · COST WATERFALL', costs(), 'half');
  var heat = sec('D9 · CAPITAL × DROP SHARE', heatmap());
  var gantt = sec('D10 · FARM PLAN · ' + (row.farm_plan || []).length + ' STEPS / ' + ((farm.scenario || {}).horizon_weeks || 12) + ' WEEKS', plan());
  var flags = sec('D11 · EXIT RULES & RISK FLAGS', risk(), 'half');
  var nearest = sec('D12 · NEAREST PRICED PEERS', el('div', null, peerCards(), el('p', { class: 'tiny' , text: 'Held-out peer residuals are not emitted by the shared fit; no residual is inferred here.' })), 'half');
  var similar = sec('D13 · SIMILAR PRE-TOKEN PROTOCOLS', similarCards(), 'half');
  var provenance = sec('D14 · RAW DATA & PROVENANCE', el('div', { class: 'raw-data' }, el('p', { text: 'Source: ' + data.source + ' · as of ' + data.as_of + ' · model ' + data.model_version }), el('p', { text: 'Row fingerprint · FNV-1a 32-bit: ' + fingerprint(JSON.stringify(raw)) }), el('pre', { text: JSON.stringify(raw, null, 2) })), 'half');
  var counter = sec('WHY IT MIGHT NEVER LAUNCH', el('div', { class: 'counter-case' }, el('b', { text: (Number((data.odds_diagnostics || {}).event_rate || 0) * 100).toFixed(1) + '% snapshot cohort event rate' }), el('span', { text: ' is the overall recorded-token base rate; size/age matched snapshot share: ' + (Number((function () { var c = all.filter(function (p) { var a = ageAt(p); return a !== null && p.lane !== 'excluded' && Math.abs(Math.log(p.tvl_usd / Math.max(1, row.tvl_usd))) < .75 && Math.abs(a - (age || 0)) < 1.5; }); return c.length ? c.filter(function (p) { return p.lane === 'priced-peer' || p.lane === 'token-recorded'; }).length / c.length : 0; }()) * 100).toFixed(0) + '%.' }), el('p', { text: (function () { var old = rows.filter(function (p) { return p.no_token_age_years >= 3; }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd; })[0]; return old ? old.name + ' has remained without a token for ' + old.no_token_age_years.toFixed(1) + ' listing-age years at ' + fmt(old.tvl_usd) + ' TVL.' : 'No long-listed comparison is available.'; }() }), el('b', { class: 'honest-line', text: 'This page never says a token will launch.' })), 'half');
  return el('aside', { class: 'detail-view', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title', 'data-slug': row.slug }, head, facts, value, bridge, curve, launch, sensitivity, verdict, cost, heat, gantt, flags, nearest, similar, provenance, counter);
};
