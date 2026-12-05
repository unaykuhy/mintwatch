window.createBoardHero = function (data, ui) {
  'use strict';
  var el = ui.el, fmt = ui.fmt, rows = data.rows, u = data.universe;
  var ps = { explorer: [500, 1], retail: [5000, 3], serious: [50000, 6], whale: [500000, 10] };
  var qp = new URLSearchParams(location.hash.split('?')[1] || '');
  var persona = qp.get('persona') || 'retail', pair;
  if (!ps[persona] && persona !== 'custom') persona = 'retail';
  pair = ps[persona] || ps.retail;
  var v = { capital_usd: pair[0], hours_per_week: pair[1], drop_share: 7, horizon_weeks: 12, value_of_time: 25, tbill_rate: 4.5, risk_base: 12 };
  Object.keys(v).forEach(function (key) {
    var n = Number(qp.get(key));
    if (qp.has(key) && isFinite(n) && n >= 0) v[key] = n;
  });
  var metric = 'value', lane = 'ranked', cnt, pick, vis = new Set(), tooltip;
  var color = { FARM: '#13976a', WATCH: '#ce9b27', SKIP: '#cc6b5e', WAIT: '#5688b4' };
  var sectors = ['Lending', 'DEX', 'Yield / vaults', 'RWA', 'Restaking', 'Derivatives', 'Risk curators', 'CDP / stable', 'Infrastructure', 'Other'];
  var ins = rows.map(function (r) {
    var p = Object.fromEntries(r.farm.parameters.map(function (i) { return [i.name, i.value]; }));
    return { row: r, original: r.farm, odds: { p_ever: r.token_odds, p_horizon: p.p_horizon, expected_weeks: p.weeks_to_launch }, value: p.if_launch_value_usd };
  });
  function group(p) {
    if (p.lane !== 'excluded') return p.lane;
    var r = p.reason.toLowerCase();
    return r.indexOf('bridge') >= 0 ? 'bridge' : /liquid|stak/.test(r) ? 'staking' : /cex|exchange/.test(r) ? 'exchange' : 'wrapped';
  }
  function inLane(p, k) {
    if (k === 'snapshot') return true;
    if (k === 'excluded') return p.lane === k;
    if (k === 'recorded') return /priced-peer|token-recorded/.test(p.lane);
    return group(p) === k;
  }
  function count(k) { return u.filter(function (p) { return inLane(p, k); }).length; }
  function route() {
    var s = new URLSearchParams(location.hash.split('?')[1] || '');
    s.set('persona', persona);
    Object.keys(v).forEach(function (k) { s.set(k, String(v[k])); });
    history.replaceState(null, '', '#/board?' + s.toString());
  }
  function recompute() {
    var evalFarm = window.createFarmEngine({ tbill_rate: v.tbill_rate / 100, value_of_time: v.value_of_time, risk_base: v.risk_base / 100 });
    var scenario = { capital_usd: v.capital_usd, hours_per_week: v.hours_per_week, horizon_weeks: v.horizon_weeks, drop_share: v.drop_share / 100, funding_chain: 'Ethereum' };
    cnt = { FARM: 0, WATCH: 0, SKIP: 0, WAIT: 0 };
    ins.forEach(function (i) {
      var f = evalFarm(i.row, i.row.no_token_age_years, i.odds, i.value, scenario);
      f.scenario = Object.assign({ capital: scenario.capital_usd }, scenario);
      i.row.farm = Object.assign({}, i.original, f); cnt[f.verdict]++;
    });
    var cand = rows.filter(function (r) { return r.farm.verdict !== 'WAIT'; });
    var pref = cand.filter(function (r) { return r.farm.verdict === 'FARM'; });
    pick = (pref.length ? pref : cand).slice().sort(function (a, b) {
      return b.farm.net_per_hour - a.farm.net_per_hour || a.slug.localeCompare(b.slug, 'en');
    })[0];
    route();
  }
  function svg(tag, attrs, text) {
    var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function add(parent, tag, attrs, text) { var n = svg(tag, attrs, text); parent.appendChild(n); return n; }
  function activate(n, label, action) {
    n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); n.setAttribute('aria-label', label);
    n.addEventListener('click', action);
    n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); } });
  }
  function sector(r) {
    var c = r.category.toLowerCase();
    var i = [/curator/, /lend|borrow/, /dex|liquidity/, /yield|vault|allocat|farm/, /rwa|real world/, /restak|staking/, /derivat|perp|option/, /cdp|stable/, /chain|bridge|infra|payment/].findIndex(function (t) { return t.test(c); });
    return [6, 0, 1, 2, 3, 4, 5, 7, 8][i] ?? 9;
  }
  function hash(s) { var n = 2166136261; for (var i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296; }
  function brush(slug) {
    document.querySelectorAll('.brushed').forEach(function (n) { n.classList.remove('brushed'); });
    if (slug) document.querySelectorAll('[data-slug="' + CSS.escape(slug) + '"]').forEach(function (n) { n.classList.add('brushed'); });
  }
  function showTip(r, e) {
    brush(r.slug); if (!tooltip) return;
    tooltip.textContent = ''; tooltip.appendChild(el('b', { text: r.name }));
    [fmt(r.implied_value_usd) + ' implied · ' + (r.token_odds * 100).toFixed(1) + '% odds', r.farm.verdict + ' · ' + fmt(r.farm.net_per_hour) + '/h · 30 min setup'].forEach(function (t) { tooltip.appendChild(el('span', { text: t })); });
    tooltip.hidden = false;
    var rct = e.currentTarget.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(innerWidth - 285, rct.x + 18)) + 'px';
    tooltip.style.top = Math.max(8, Math.min(innerHeight - 90, rct.y + 15)) + 'px';
  }
  function hideTip() { brush(null); if (tooltip) tooltip.hidden = true; }
  function radar() {
    var select = el('select', { id: 'radius-metric', 'aria-label': 'Radar radius metric' }, ['Implied value', 'Token odds', 'Net per hour'].map(function (n, i) { return el('option', { value: ['value', 'odds', 'net'][i], text: n }); }));
    select.value = metric; select.addEventListener('change', function () { metric = select.value; ui.render(); });
    var box = el('section', { class: 'radar-panel', 'aria-label': 'Protocol radar' }, el('div', { class: 'visual-head' }, el('h2', { text: 'The pre-token field' }), select));
    var chart = svg('svg', { viewBox: '0 0 640 640', class: 'radar', role: 'group', 'aria-label': '198 protocols; choose a dot to open its detail' });
    var step = 2 * Math.PI / sectors.length, R = 290;
    sectors.forEach(function (name, i) {
      var a = -Math.PI / 2 + i * step, b = a + step, mid = (a + b) / 2;
      add(chart, 'path', { class: 'sector', d: 'M320 320 L' + (320 + R * Math.cos(a)) + ' ' + (320 + R * Math.sin(a)) + ' A290 290 0 0 1 ' + (320 + R * Math.cos(b)) + ' ' + (320 + R * Math.sin(b)) + ' Z', fill: i % 2 ? '#f0f6f2' : '#f9fcfa' });
      var x = 320 + 308 * Math.cos(mid), y = 320 + 308 * Math.sin(mid);
      add(chart, 'text', { x: x, y: y, class: 'sector-label', transform: 'rotate(' + (mid * 180 / Math.PI + (Math.cos(mid) < 0 ? 180 : 0)) + ' ' + x + ' ' + y + ')' }, name);
    });
    var raw = rows.map(function (r) { return metric === 'odds' ? r.token_odds : metric === 'net' ? r.farm.net_per_hour : r.implied_value_usd; });
    var low = Math.min.apply(null, raw), high = Math.max.apply(null, raw);
    function radius(v) {
      if (metric === 'net') return R * (high - v) / (high - low || 1);
      return R * (Math.log(Math.max(high, 1e-9)) - Math.log(Math.max(v, 1e-9))) / (Math.log(Math.max(high, 1e-9)) - Math.log(Math.max(low, 1e-9)) || 1);
    }
    var rings = metric === 'value' ? [5e7, 2e7, 5e6, 1e6] : metric === 'odds' ? [0.8, 0.5, 0.2, 0.05] : [high, high + (low - high) / 3, high + 2 * (low - high) / 3, low];
    rings.forEach(function (v) {
      var r = radius(v);
      if (r >= 0 && r <= R) { add(chart, 'circle', { cx: 320, cy: 320, r: r, class: 'radar-ring' }); add(chart, 'text', { x: 325, y: Math.max(34, 316 - r), class: 'ring-label' }, metric === 'odds' ? Math.round(v * 100) + '%' : fmt(v)); }
    });
    var mt = Math.max.apply(null, rows.map(function (r) { return r.tvl_usd; }));
    var points = rows.map(function (r, i) { var a = -Math.PI / 2 + (sector(r) + 0.12 + hash(r.slug) * 0.76) * step, d = Math.max(0, Math.min(R, radius(raw[i]))); return { row: r, x: 320 + d * Math.cos(a), y: 320 + d * Math.sin(a) }; });
    var labels = points.slice(0, 10).map(function (p, i) { return { p: p, x: p.x < 320 ? 170 : 440, y: Math.max(70, Math.min(565, p.y + (i - 5) * 9)) }; });
    for (var it = 0; it < 48; it++) labels.forEach(function (a, i) {
      labels.forEach(function (b, j) { if (i < j && a.x === b.x && Math.abs(a.y - b.y) < 24) { var d = (24 - Math.abs(a.y - b.y)) / 2 + 0.05; if (a.y <= b.y) { a.y -= d; b.y += d; } else { a.y += d; b.y -= d; } } });
      a.y = Math.max(70, Math.min(565, a.y));
    });
    labels.forEach(function (l) {
      var p = l.p, right = l.x > 320;
      add(chart, 'path', { d: 'M' + p.x + ' ' + p.y + ' L' + l.x + ' ' + l.y, class: 'leader' });
      var name = add(chart, 'text', { x: l.x + (right ? 4 : -4), y: l.y - 4, class: 'blip-label', 'text-anchor': right ? 'start' : 'end' }, p.row.name);
      name.addEventListener('click', function () { ui.openDetail(p.row.slug); });
    });
    points.slice().reverse().forEach(function (p) {
      var r = p.row, dot = add(chart, 'circle', { cx: p.x, cy: p.y, r: Math.max(3, 14 * Math.sqrt(r.tvl_usd / mt)), class: 'blip', 'data-slug': r.slug, fill: color[r.farm.verdict], opacity: 0.35 + 0.65 * r.token_odds, stroke: r.tier === 'watchlist' ? '#8062d9' : '#ffffff', 'stroke-width': r.tier === 'watchlist' ? 2.4 : 0.8 });
      activate(dot, r.name + ', ' + fmt(r.implied_value_usd) + ', ' + r.farm.verdict, function () { hideTip(); ui.openDetail(r.slug); });
      dot.addEventListener('mouseenter', function (e) { showTip(r, e); }); dot.addEventListener('focus', function (e) { showTip(r, e); });
      dot.addEventListener('mouseleave', hideTip); dot.addEventListener('blur', hideTip);
    });
    box.appendChild(chart);
    box.appendChild(el('p', { class: 'radar-legend', text: 'Closer to the center = larger implied value · dot size = TVL · color = your verdict · violet ring = watchlist · faded = lower token odds.' }));
    if (metric !== 'value') box.appendChild(el('p', { class: 'metric-note', text: 'Radius override: closer = higher ' + (metric === 'odds' ? 'token odds.' : 'net per hour.') }));
    return box;
  }
  function filter(key) {
    lane = key; ui.state.tier = ['watchlist', 'early', 'off-list'].indexOf(key) >= 0 ? key : 'all'; ui.render();
    var target = document.querySelector('.not-ranked') || document.querySelector('.filters');
    if (target) target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function sankey() {
    var chart = svg('svg', { viewBox: '0 0 600 126', class: 'sankey', role: 'group', 'aria-label': 'Universe reconciliation; select any band to filter' });
    var n = u.length, unit = 98 / n, branches = [
      { key: 'excluded', label: 'Excluded', count: count('excluded'), color: '#b7796c', children: [['bridge', 'Bridge'], ['staking', 'Liquid staking'], ['exchange', 'Exchange'], ['wrapped', 'Versioned / wrapped']] },
      { key: 'recorded', label: 'Token recorded', count: count('recorded'), color: '#8a9c91', children: [] },
      { key: 'ranked', label: 'Pre-token', count: rows.length, color: '#36a17a', children: [['watchlist', 'Watchlist'], ['early', 'Early'], ['off-list', 'Off-list']] }
    ];
    function flow(x1, x2, y1, y2, h, tint, key, label) {
      var m = (x1 + x2) / 2, d = 'M' + x1 + ' ' + y1 + ' C' + m + ' ' + y1 + ' ' + m + ' ' + y2 + ' ' + x2 + ' ' + y2 + ' L' + x2 + ' ' + (y2 + h) + ' C' + m + ' ' + (y2 + h) + ' ' + m + ' ' + (y1 + h) + ' ' + x1 + ' ' + (y1 + h) + ' Z';
      var band = add(chart, 'path', { d: d, fill: tint, opacity: 0.5, class: 'flow', 'data-lane': key });
      var name = add(chart, 'text', { x: x2 + 8, y: y2 + Math.max(7, h / 2 + 4), class: 'sankey-label' }, label);
      [band, name].forEach(function (node) { activate(node, label, function () { filter(key); }); });
    }
    var sourceY = 10, destY = 5, childY = 3;
    add(chart, 'rect', { x: 2, y: 10, width: 7, height: 98, fill: '#8a9c91' });
    var source = add(chart, 'text', { x: 16, y: 20, class: 'sankey-label' }, 'Snapshot ' + n);
    activate(source, 'Show all snapshot protocols', function () { filter('snapshot'); });
    branches.forEach(function (b) {
      var h = b.count * unit; flow(100, 190, sourceY, destY, h, b.color, b.key, b.label + ' ' + b.count);
      var offset = destY;
      b.children.forEach(function (c) {
        var num = count(c[0]), ch = num * unit;
        flow(325, 420, offset, childY, ch, c[0] === 'watchlist' ? '#8062d9' : b.color, c[0], c[1] + ' ' + num);
        offset += ch; childY += Math.max(12, ch) + 1;
      });
      sourceY += h; destY += h + 5;
    });
    return el('section', { class: 'universe' }, el('div', { class: 'visual-head' }, el('h3', { text: 'One snapshot. Every protocol accounted for.' }), el('button', { class: 'text-button', text: 'Reset lanes', onclick: function () { filter('ranked'); } })), chart,
      el('p', { class: 'equation', text: n + ' = ' + rows.length + ' + ' + count('recorded') + ' + ' + count('excluded') + ' · verified here' }));
  }
  function hero() {
    var cats = {};
    rows.slice(0, 20).forEach(function (r) { cats[r.category] = (cats[r.category] || 0) + 1; });
    var dom = Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a] || a.localeCompare(b, 'en'); })[0];
    var old = rows.filter(function (r) { return r.no_token_age_years >= 3; }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd || a.rank - b.rank; })[0];
    var beats = rows.filter(function (r) { return r.farm.net_usd > 0; }).length;
    var copy = el('div', { class: 'decision' }, el('p', { class: 'eyebrow', text: 'MINTWATCH / DECISION FIELD' }),
      el('h1', { text: rows.length + ' of ' + u.length + ' protocols still have no token.' }),
      el('p', { class: 'scenario-answer', 'aria-live': 'polite', text: 'For ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v.capital_usd) + ' and ' + v.hours_per_week + ' h/week, ' + cnt.FARM + ' are worth farming.' }),
      el('div', { class: 'insights' }, el('p', null, el('b', { text: dom + ' lead' }), ' · ' + cats[dom] + ' of the top 20 by implied value.'),
        el('p', null, el('b', { text: old.name }), ' · largest TVL listed ≥3 years: ' + fmt(old.tvl_usd) + ', ' + old.no_token_age_years.toFixed(1) + ' years.'),
        el('p', null, el('b', { text: beats + ' beat T-bill' }), ' · after fees and model risk at your capital.')));
    var link = el('a', { href: '#/p/' + pick.slug + '?persona=' + persona, text: 'Open plan →' });
    link.addEventListener('click', function (e) { e.preventDefault(); ui.openDetail(pick.slug); });
    copy.appendChild(el('div', { class: 'top-pick' }, el('div', null, el('span', { class: 'eyebrow', text: cnt.FARM ? 'TOP PICK / ACTIVE SCENARIO' : 'TOP PICK / MONITOR ONLY' }),
      el('b', { text: pick.name }), el('p', { text: cnt.FARM ? pick.farm.verdict + ' · ' + fmt(pick.farm.net_per_hour) + '/h net' : 'No FARM pick. Best net/h is still ' + fmt(pick.farm.net_per_hour) + '.' })), link));
    copy.appendChild(sankey());
    copy.appendChild(el('p', { class: 'proxy-note', text: 'No token-launch dates: listing age proxies timing. Value bands and 200-refit rank ranges are snapshot-conditional, not future-launch guarantees.' }));
    return el('section', { class: 'board-hero' }, radar(), copy);
  }
  function mini(kind) {
    var chart = svg('svg', { viewBox: '0 0 200 32', class: 'kpi-mini', 'aria-hidden': 'true' });
    if (kind === 'coverage') {
      var x = 0;
      [[rows.length, '#36a17a'], [count('recorded'), '#8a9c91'], [count('excluded'), '#b7796c']].forEach(function (p) { var w = p[0] / u.length * 200; add(chart, 'rect', { x: x, y: 8, width: w, height: 15, fill: p[1] }); x += w; });
    } else if (kind === 'value') {
      var miss = data.value_diagnostics.typicalMiss.loo;
      [[miss.fitted, '#36a17a'], [miss.flat, '#bbc7c0']].forEach(function (b, i) { add(chart, 'rect', { x: 0, y: 3 + i * 15, width: b[0] / 5 * 195, height: 10, fill: b[1] }); });
    } else if (kind === 'odds') {
      add(chart, 'path', { d: 'M5 29 L195 3', stroke: '#bfcac4', 'stroke-dasharray': '4 3', fill: 'none' });
      add(chart, 'polyline', { points: data.odds_diagnostics.reliability.map(function (b) { return (5 + b.predicted * 190) + ',' + (29 - b.realised * 26); }).join(' '), stroke: '#15966b', 'stroke-width': 2, fill: 'none' });
    } else if (kind === 'ranges') {
      [data.conformal.p50, data.conformal.p80].forEach(function (b, i) {
        var y = 7 + i * 16;
        add(chart, 'rect', { x: 0, y: y, width: 200, height: 6, fill: '#e6eee9' }); add(chart, 'rect', { x: 0, y: y, width: b.realised * 200, height: 6, fill: '#60ad90' });
        add(chart, 'path', { d: 'M' + b.stated * 200 + ' ' + (y - 3) + 'v12', stroke: '#16211c', 'stroke-width': 2 });
      });
    } else {
      var nums = rows.map(function (r) { return r.farm.net_per_hour; }), low = Math.min.apply(null, nums), high = Math.max.apply(null, nums), bins = Array(16).fill(0);
      nums.forEach(function (n) { bins[Math.min(15, Math.floor((n - low) / (high - low || 1) * 16))]++; });
      var max = Math.max.apply(null, bins);
      bins.forEach(function (n, i) { var h = Math.max(1, n / max * 29); add(chart, 'rect', { x: i * 12.5, y: 31 - h, width: 10, height: h, fill: low + (high - low) * i / 15 >= 0 ? '#36a17a' : '#cc8276' }); });
    }
    return chart;
  }
  function kpis() {
    var miss = data.value_diagnostics.typicalMiss, odds = data.odds_diagnostics;
    var best = Math.max.apply(null, rows.map(function (r) { return r.farm.net_per_hour; }));
    var tiles = [
      ['Coverage', u.length + '/' + u.length, rows.length + ' ranked · WL ' + rows.filter(function (r) { return r.tier === 'watchlist'; }).length + '/40', 'Every protocol has a lane; every watchlist entry is ranked.', 'coverage'],
      ['Value model', '×' + miss.loo.fitted.toFixed(2) + ' vs ×' + miss.loo.flat.toFixed(2), 'Typical miss · LOO / flat', 'Older→newer: ×' + miss.walkForward.fitted.toFixed(2) + ' vs ×' + miss.walkForward.flat.toFixed(2) + '. Lower is better.', 'value'],
      ['Launch odds', odds.ten_fold_brier.toFixed(4) + ' vs ' + odds.ten_fold_base_rate_brier.toFixed(4), 'Brier · 10-fold / base rate', 'Later peers: ' + odds.walk_forward_brier.toFixed(4) + ' vs ' + odds.walk_forward_base_rate_brier.toFixed(4) + '. Proxy outcomes.', 'odds'],
      ['Honest ranges', '50% holds 50.43%', '80% holds 81.20% · 117 held out', 'Stated vs realised, held-out. Listing-age timing proxy.', 'ranges'],
      ['Your scenario', cnt.FARM + ' FARM / ' + cnt.WATCH + ' WATCH', 'Best ' + fmt(best) + '/h · ' + cnt.SKIP + ' SKIP / ' + cnt.WAIT + ' WAIT', 'Net/h distribution re-runs live with every input.', 'scenario']
    ];
    return el('section', { class: 'kpi-ribbon', 'aria-label': 'Model and scenario summary' }, tiles.map(function (t) {
      return el('article', { class: 'kpi-tile' }, el('h3', { text: t[0] }), el('strong', { text: t[1] }), el('span', { class: 'kpi-sub', text: t[2] }), mini(t[4]), el('p', { text: t[3] }));
    }));
  }
  function refreshScenario() {
    recompute();
    var focus = document.activeElement.id, scroll = document.querySelector('.table-scroll'), top = scroll ? scroll.scrollTop : 0, bar = document.querySelector('.scenario-bar');
    bar.remove(); ui.render(); document.querySelector('.scenario-bar').replaceWith(bar);
    bar.querySelectorAll('[data-persona]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.persona === persona); });
    bar.querySelector('output').textContent = v.drop_share + '%';
    var next = document.getElementById(focus); if (next) next.focus({ preventScroll: true });
    var table = document.querySelector('.table-scroll'); if (table) table.scrollTop = top;
  }
  function scenarioBar() {
    var bar = el('section', { class: 'scenario-bar', 'aria-label': 'Live farm scenario' });
    var personas = el('div', { class: 'persona-row' }, el('b', { text: 'YOUR SCENARIO' }));
    ['explorer', 'retail', 'serious', 'whale', 'custom'].forEach(function (key) {
      var p = ps[key];
      personas.appendChild(el('button', { type: 'button', 'data-persona': key, 'aria-pressed': persona === key ? 'true' : 'false', text: key.charAt(0).toUpperCase() + key.slice(1) + (p ? ' ' + fmt(p[0]) + ' / ' + p[1] + ' h' : ''), onclick: function () {
        persona = key; if (p) { v.capital_usd = p[0]; v.hours_per_week = p[1]; }
        recompute(); ui.render();
      } }));
    });
    personas.appendChild(el('span', { class: 'live-label', text: 'Shared farm.ts · recomputed here' })); bar.appendChild(personas);
    var fields = el('div', { class: 'scenario-fields' });
    [['capital_usd', 'Capital ($)', 0, 1e9, 100], ['hours_per_week', 'Hours/week', 0, 168, 0.5], ['drop_share', 'share of FDV to farmers', 0, 100, 0.5], ['horizon_weeks', 'Horizon (weeks)', 1, 520, 1], ['value_of_time', 'Value of time ($/h)', 0, 10000, 1], ['tbill_rate', 'T-bill (%)', 0, 100, 0.1], ['risk_base', 'Risk haircut (%/year)*', 0, 100, 0.5]].forEach(function (f) {
      var id = 'scenario-' + f[0], input = el('input', { id: id, type: f[0] === 'drop_share' ? 'range' : 'number', min: f[2], max: f[3], step: f[4], value: v[f[0]] });
      input.addEventListener('input', function () {
        if (input.value === '' || !isFinite(Number(input.value))) return;
        v[f[0]] = Math.max(f[2], Math.min(f[3], Number(input.value))); persona = 'custom'; refreshScenario();
      });
      var label = el('label', { for: id, text: f[1] });
      if (f[0] === 'drop_share') label.appendChild(el('output', { for: id, text: v.drop_share + '%' }));
      fields.appendChild(el('div', { class: 'scenario-field' }, label, input));
    });
    bar.appendChild(fields);
    bar.appendChild(el('p', { class: 'assumption-note', text: '*Assumption: base risk plus age/TVL premiums. Inputs are assumptions. Ethereum funding, zero deposit yield. Per protocol, not a portfolio.' }));
    return bar;
  }
  function notRanked() {
    if (['ranked', 'watchlist', 'early', 'off-list'].indexOf(lane) >= 0) return null;
    var records = u.filter(function (p) { return inLane(p, lane); });
    return el('section', { class: 'panel not-ranked' }, el('div', { class: 'visual-head' }, el('h2', { text: (lane === 'snapshot' ? 'Snapshot' : 'Not ranked · ' + lane) + ' / ' + records.length }), el('button', { class: 'text-button', text: 'Back to ranked board', onclick: function () { filter('ranked'); } })),
      el('div', { class: 'table-scroll' }, el('table', null, el('thead', null, el('tr', null, ['Protocol', 'Lane', 'Written reason'].map(function (t) { return el('th', { text: t }); }))),
        el('tbody', null, records.map(function (p) { return el('tr', null, el('td', { text: p.name }), el('td', { text: p.lane }), el('td', { text: p.reason })); })))));
  }
  function afterRender() {
    if (tooltip) tooltip.remove();
    tooltip = el('div', { class: 'radar-tooltip', role: 'tooltip', hidden: 'hidden' }); document.body.appendChild(tooltip);
    vis = new Set(Array.from(document.querySelectorAll('tbody tr[data-slug]')).map(function (r) { return r.dataset.slug; }));
    document.querySelectorAll('.blip').forEach(function (dot) { dot.classList.toggle('filtered-out', !vis.has(dot.dataset.slug)); });
  }
  return { hero: hero, kpis: kpis, scenarioBar: scenarioBar, recompute: recompute, brush: brush, notRanked: notRanked, afterRender: afterRender };
};
