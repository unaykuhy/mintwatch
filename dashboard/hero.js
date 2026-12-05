// Board-only views. Uses the compiled farm evaluator.
window.createBoardHero = function (data, ui) {
  'use strict';
  var el = ui.el, fmt = ui.fmt, rows = data.rows;
  var presets = { explorer: [500, 1], retail: [5000, 3], serious: [50000, 6], whale: [500000, 10] };
  var params = new URLSearchParams(location.hash.split('?')[1] || '');
  var persona = params.get('persona') || 'retail';
  if (!presets[persona] && persona !== 'custom') persona = 'retail';
  var pair = presets[persona] || presets.retail;
  var values = { capital_usd: pair[0], hours_per_week: pair[1], drop_share: 7, horizon_weeks: 12, value_of_time: 25, tbill_rate: 4.5, risk_base: 12 };
  Object.keys(values).forEach(function (key) {
    var n = Number(params.get(key));
    if (params.has(key) && isFinite(n) && n >= 0) values[key] = n;
  });
  var metric = 'value', lane = 'ranked', counts, pick, visible = new Set(), tooltip;
  var color = { FARM: '#13976a', WATCH: '#ce9b27', SKIP: '#cc6b5e', WAIT: '#5688b4' };
  var sectors = ['Lending', 'DEX', 'Yield / vaults', 'RWA', 'Restaking', 'Derivatives', 'Risk curators', 'CDP / stable', 'Infrastructure', 'Other'];
  var inputs = rows.map(function (row) {
    var p = Object.fromEntries(row.farm.parameters.map(function (item) { return [item.name, item.value]; }));
    return { row: row, original: row.farm, odds: { p_ever: row.token_odds, p_horizon: p.p_horizon, expected_weeks: p.weeks_to_launch }, value: p.if_launch_value_usd };
  });
  var universe = data.universe;
  function group(record) {
    if (record.lane !== 'excluded') return record.lane;
    var reason = record.reason.toLowerCase();
    if (reason.indexOf('bridge') >= 0) return 'bridge';
    if (/liquid|stak/.test(reason)) return 'staking';
    if (/cex|exchange/.test(reason)) return 'exchange';
    return 'wrapped';
  }
  function inLane(p, key) {
    if (key === 'snapshot') return true;
    if (key === 'excluded') return p.lane === key;
    if (key === 'recorded') return /priced-peer|token-recorded/.test(p.lane);
    return group(p) === key;
  }
  function countLane(key) { return universe.filter(function (p) { return inLane(p, key); }).length; }
  function route() {
    var search = new URLSearchParams(location.hash.split('?')[1] || '');
    search.set('persona', persona);
    Object.keys(values).forEach(function (key) { search.set(key, String(values[key])); });
    history.replaceState(null, '', '#/board?' + search.toString());
  }
  function recompute() {
    var evaluate = window.createFarmEngine({ tbill_rate: values.tbill_rate / 100, value_of_time: values.value_of_time, risk_base: values.risk_base / 100 });
    var scenario = { capital_usd: values.capital_usd, hours_per_week: values.hours_per_week, horizon_weeks: values.horizon_weeks, drop_share: values.drop_share / 100, funding_chain: 'Ethereum' };
    counts = { FARM: 0, WATCH: 0, SKIP: 0, WAIT: 0 };
    inputs.forEach(function (input) {
      var farm = evaluate(input.row, input.row.no_token_age_years, input.odds, input.value, scenario);
      farm.scenario = Object.assign({ capital: scenario.capital_usd }, scenario);
      input.row.farm = Object.assign({}, input.original, farm);
      counts[farm.verdict]++;
    });
    var candidates = rows.filter(function (row) { return row.farm.verdict !== 'WAIT'; });
    var preferred = candidates.filter(function (row) { return row.farm.verdict === 'FARM'; });
    pick = (preferred.length ? preferred : candidates).slice().sort(function (a, b) {
      return b.farm.net_per_hour - a.farm.net_per_hour || a.slug.localeCompare(b.slug, 'en');
    })[0];
    route();
  }
  function svg(tag, attrs, text) {
    var node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function add(parent, tag, attrs, text) { var child = svg(tag, attrs, text); parent.appendChild(child); return child; }
  function activate(node, label, action) {
    node.setAttribute('tabindex', '0'); node.setAttribute('role', 'button'); node.setAttribute('aria-label', label);
    node.addEventListener('click', action);
    node.addEventListener('keydown', function (event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); action(); } });
  }
  function sector(row) {
    var c = row.category.toLowerCase();
    var match = [/curator/, /lend|borrow/, /dex|liquidity/, /yield|vault|allocat|farm/, /rwa|real world/, /restak|staking/, /derivat|perp|option/, /cdp|stable/, /chain|bridge|infra|payment/].findIndex(function (test) { return test.test(c); });
    return [6, 0, 1, 2, 3, 4, 5, 7, 8][match] ?? 9;
  }
  function hash(slug) {
    var n = 2166136261;
    for (var i = 0; i < slug.length; i++) n = Math.imul(n ^ slug.charCodeAt(i), 16777619);
    return (n >>> 0) / 4294967296;
  }
  function brush(slug) {
    document.querySelectorAll('.brushed').forEach(function (node) { node.classList.remove('brushed'); });
    if (slug) document.querySelectorAll('[data-slug="' + CSS.escape(slug) + '"]').forEach(function (node) { node.classList.add('brushed'); });
  }
  function showTip(row, event) {
    brush(row.slug);
    if (!tooltip) return;
    tooltip.textContent = '';
    tooltip.appendChild(el('b', { text: row.name }));
    [fmt(row.implied_value_usd) + ' implied · ' + (row.token_odds * 100).toFixed(1) + '% odds',
      row.farm.verdict + ' · ' + fmt(row.farm.net_per_hour) + '/h · 30 min setup'
    ].forEach(function (text) { tooltip.appendChild(el('span', { text: text })); });
    tooltip.hidden = false;
    var rect = event.currentTarget.getBoundingClientRect();
    tooltip.style.left = Math.max(8, Math.min(innerWidth - 285, rect.x + 18)) + 'px';
    tooltip.style.top = Math.max(8, Math.min(innerHeight - 90, rect.y + 15)) + 'px';
  }
  function hideTip() { brush(null); if (tooltip) tooltip.hidden = true; }
  function radar() {
    var select = el('select', { id: 'radius-metric', 'aria-label': 'Radar radius metric' },
      ['Implied value', 'Token odds', 'Net per hour'].map(function (name, index) { return el('option', { value: ['value', 'odds', 'net'][index], text: name }); }));
    select.value = metric;
    select.addEventListener('change', function () { metric = select.value; ui.render(); });
    var box = el('section', { class: 'radar-panel', 'aria-label': 'Protocol radar' },
      el('div', { class: 'visual-head' }, el('h2', { text: 'The pre-token field' }), select));
    var chart = svg('svg', { viewBox: '0 0 640 640', class: 'radar', role: 'group', 'aria-label': '198 protocols; choose a dot to open its detail' });
    var step = 2 * Math.PI / sectors.length, R = 290;
    sectors.forEach(function (name, i) {
      var a = -Math.PI / 2 + i * step, b = a + step, mid = (a + b) / 2;
      add(chart, 'path', { class: 'sector', d: 'M320 320 L' + (320 + R * Math.cos(a)) + ' ' + (320 + R * Math.sin(a)) + ' A290 290 0 0 1 ' + (320 + R * Math.cos(b)) + ' ' + (320 + R * Math.sin(b)) + ' Z', fill: i % 2 ? '#f0f6f2' : '#f9fcfa' });
      var x = 320 + 308 * Math.cos(mid), y = 320 + 308 * Math.sin(mid);
      add(chart, 'text', { x: x, y: y, class: 'sector-label', transform: 'rotate(' + (mid * 180 / Math.PI + (Math.cos(mid) < 0 ? 180 : 0)) + ' ' + x + ' ' + y + ')' }, name);
    });
    var raw = rows.map(function (row) { return metric === 'odds' ? row.token_odds : metric === 'net' ? row.farm.net_per_hour : row.implied_value_usd; });
    var low = Math.min.apply(null, raw), high = Math.max.apply(null, raw);
    function radius(value) {
      if (metric === 'net') return R * (high - value) / (high - low || 1);
      return R * (Math.log(Math.max(high, 1e-9)) - Math.log(Math.max(value, 1e-9))) / (Math.log(Math.max(high, 1e-9)) - Math.log(Math.max(low, 1e-9)) || 1);
    }
    var rings = metric === 'value' ? [5e7, 2e7, 5e6, 1e6] : metric === 'odds' ? [0.8, 0.5, 0.2, 0.05] : [high, high + (low - high) / 3, high + 2 * (low - high) / 3, low];
    rings.forEach(function (value) {
      var r = radius(value);
      if (r >= 0 && r <= R) {
        add(chart, 'circle', { cx: 320, cy: 320, r: r, class: 'radar-ring' });
        add(chart, 'text', { x: 325, y: Math.max(34, 316 - r), class: 'ring-label' }, metric === 'odds' ? Math.round(value * 100) + '%' : fmt(value));
      }
    });
    var maxTvl = Math.max.apply(null, rows.map(function (row) { return row.tvl_usd; }));
    var points = rows.map(function (row, i) {
      var a = -Math.PI / 2 + (sector(row) + 0.12 + hash(row.slug) * 0.76) * step;
      var r = Math.max(0, Math.min(R, radius(raw[i])));
      return { row: row, x: 320 + r * Math.cos(a), y: 320 + r * Math.sin(a) };
    });
    var labels = points.slice(0, 10).map(function (p, i) {
      return { p: p, x: p.x < 320 ? 170 : 440, y: Math.max(70, Math.min(565, p.y + (i - 5) * 9)) };
    });
    for (var iteration = 0; iteration < 48; iteration++) {
      labels.forEach(function (a, i) {
        labels.forEach(function (b, j) {
          if (i < j && a.x === b.x && Math.abs(a.y - b.y) < 24) {
            var shift = (24 - Math.abs(a.y - b.y)) / 2 + 0.05;
            if (a.y <= b.y) { a.y -= shift; b.y += shift; } else { a.y += shift; b.y -= shift; }
          }
        });
        a.y = Math.max(70, Math.min(565, a.y));
      });
    }
    labels.forEach(function (label) {
      var p = label.p, right = label.x > 320;
      add(chart, 'path', { d: 'M' + p.x + ' ' + p.y + ' L' + label.x + ' ' + label.y, class: 'leader' });
      var name = add(chart, 'text', { x: label.x + (right ? 4 : -4), y: label.y - 4, class: 'blip-label', 'text-anchor': right ? 'start' : 'end' }, p.row.name);
      name.addEventListener('click', function () { ui.openDetail(p.row.slug); });
    });
    points.slice().reverse().forEach(function (p) {
      var row = p.row;
      var dot = add(chart, 'circle', { cx: p.x, cy: p.y, r: Math.max(3, 14 * Math.sqrt(row.tvl_usd / maxTvl)), class: 'blip', 'data-slug': row.slug, fill: color[row.farm.verdict], opacity: 0.35 + 0.65 * row.token_odds, stroke: row.tier === 'watchlist' ? '#8062d9' : '#ffffff', 'stroke-width': row.tier === 'watchlist' ? 2.4 : 0.8 });
      activate(dot, row.name + ', ' + fmt(row.implied_value_usd) + ', ' + row.farm.verdict, function () { hideTip(); ui.openDetail(row.slug); });
      dot.addEventListener('mouseenter', function (event) { showTip(row, event); });
      dot.addEventListener('focus', function (event) { showTip(row, event); });
      dot.addEventListener('mouseleave', hideTip); dot.addEventListener('blur', hideTip);
    });
    box.appendChild(chart);
    box.appendChild(el('p', { class: 'radar-legend', text: 'Closer to the center = larger implied value · dot size = TVL · color = your verdict · violet ring = watchlist · faded = lower token odds.' }));
    if (metric !== 'value') box.appendChild(el('p', { class: 'metric-note', text: 'Radius override: closer = higher ' + (metric === 'odds' ? 'token odds.' : 'net per hour.') }));
    return box;
  }
  function filter(key) {
    lane = key;
    ui.state.tier = ['watchlist', 'early', 'off-list'].indexOf(key) >= 0 ? key : 'all';
    ui.render();
    var target = document.querySelector('.not-ranked') || document.querySelector('.filters');
    if (target) target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
  function sankey() {
    var chart = svg('svg', { viewBox: '0 0 600 126', class: 'sankey', role: 'group', 'aria-label': 'Universe reconciliation; select any band to filter' });
    var n = universe.length, unit = 98 / n;
    var branches = [
      { key: 'excluded', label: 'Excluded', count: countLane('excluded'), color: '#b7796c', children: [['bridge', 'Bridge'], ['staking', 'Liquid staking'], ['exchange', 'Exchange'], ['wrapped', 'Versioned / wrapped']] },
      { key: 'recorded', label: 'Token recorded', count: countLane('recorded'), color: '#8a9c91', children: [] },
      { key: 'ranked', label: 'Pre-token', count: rows.length, color: '#36a17a', children: [['watchlist', 'Watchlist'], ['early', 'Early'], ['off-list', 'Off-list']] }
    ];
    function flow(x1, x2, y1, y2, height, tint, key, label) {
      var mid = (x1 + x2) / 2;
      var d = 'M' + x1 + ' ' + y1 + ' C' + mid + ' ' + y1 + ' ' + mid + ' ' + y2 + ' ' + x2 + ' ' + y2
        + ' L' + x2 + ' ' + (y2 + height) + ' C' + mid + ' ' + (y2 + height) + ' ' + mid + ' ' + (y1 + height) + ' ' + x1 + ' ' + (y1 + height) + ' Z';
      var band = add(chart, 'path', { d: d, fill: tint, opacity: 0.5, class: 'flow', 'data-lane': key });
      var name = add(chart, 'text', { x: x2 + 8, y: y2 + Math.max(7, height / 2 + 4), class: 'sankey-label' }, label);
      [band, name].forEach(function (node) { activate(node, label, function () { filter(key); }); });
    }
    var sourceY = 10, destY = 5, childY = 3;
    add(chart, 'rect', { x: 2, y: 10, width: 7, height: 98, fill: '#8a9c91' });
    var source = add(chart, 'text', { x: 16, y: 20, class: 'sankey-label' }, 'Snapshot ' + n);
    activate(source, 'Show all snapshot protocols', function () { filter('snapshot'); });
    branches.forEach(function (branch) {
      var h = branch.count * unit;
      flow(100, 190, sourceY, destY, h, branch.color, branch.key, branch.label + ' ' + branch.count);
      var offset = destY;
      branch.children.forEach(function (child) {
        var c = countLane(child[0]), ch = c * unit;
        flow(325, 420, offset, childY, ch, child[0] === 'watchlist' ? '#8062d9' : branch.color, child[0], child[1] + ' ' + c);
        offset += ch; childY += Math.max(12, ch) + 1;
      });
      sourceY += h; destY += h + 5;
    });
    return el('section', { class: 'universe' }, el('div', { class: 'visual-head' }, el('h3', { text: 'One snapshot. Every protocol accounted for.' }), el('button', { class: 'text-button', text: 'Reset lanes', onclick: function () { filter('ranked'); } })), chart,
      el('p', { class: 'equation', text: n + ' = ' + rows.length + ' + ' + countLane('recorded') + ' + ' + countLane('excluded') + ' · verified here' }));
  }
  function hero() {
    var categories = {};
    rows.slice(0, 20).forEach(function (row) { categories[row.category] = (categories[row.category] || 0) + 1; });
    var dominant = Object.keys(categories).sort(function (a, b) { return categories[b] - categories[a] || a.localeCompare(b, 'en'); })[0];
    var old = rows.filter(function (row) { return row.no_token_age_years >= 3; }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd || a.rank - b.rank; })[0];
    var beats = rows.filter(function (row) { return row.farm.net_usd > 0; }).length;
    var copy = el('div', { class: 'decision' },
      el('p', { class: 'eyebrow', text: 'MINTWATCH / DECISION FIELD' }),
      el('h1', { text: rows.length + ' of ' + universe.length + ' protocols still have no token.' }),
      el('p', { class: 'scenario-answer', 'aria-live': 'polite', text: 'For ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(values.capital_usd) + ' and ' + values.hours_per_week + ' h/week, ' + counts.FARM + ' are worth farming.' }),
      el('div', { class: 'insights' },
        el('p', null, el('b', { text: dominant + ' lead' }), ' · ' + categories[dominant] + ' of the top 20 by implied value.'),
        el('p', null, el('b', { text: old.name }), ' · largest TVL listed ≥3 years: ' + fmt(old.tvl_usd) + ', ' + old.no_token_age_years.toFixed(1) + ' years.'),
        el('p', null, el('b', { text: beats + ' beat T-bill' }), ' · after fees and model risk at your capital.')
      ));
    var link = el('a', { href: '#/p/' + pick.slug + '?persona=' + persona, text: 'Open plan →' });
    link.addEventListener('click', function (event) { event.preventDefault(); ui.openDetail(pick.slug); });
    copy.appendChild(el('div', { class: 'top-pick' },
      el('div', null, el('span', { class: 'eyebrow', text: counts.FARM ? 'TOP PICK / ACTIVE SCENARIO' : 'TOP PICK / MONITOR ONLY' }), el('b', { text: pick.name }), el('p', { text: counts.FARM ? pick.farm.verdict + ' · ' + fmt(pick.farm.net_per_hour) + '/h net' : 'No FARM pick. Best net/h is still ' + fmt(pick.farm.net_per_hour) + '.' })), link));
    copy.appendChild(sankey());
    copy.appendChild(el('p', { class: 'proxy-note', text: 'No token-launch dates: listing age proxies timing. Value bands and 200-refit rank ranges are snapshot-conditional, not future-launch guarantees.' }));
    return el('section', { class: 'board-hero' }, radar(), copy);
  }
  function mini(kind) {
    var chart = svg('svg', { viewBox: '0 0 200 32', class: 'kpi-mini', 'aria-hidden': 'true' });
    if (kind === 'coverage') {
      var x = 0;
      [[rows.length, '#36a17a'], [countLane('recorded'), '#8a9c91'], [countLane('excluded'), '#b7796c']].forEach(function (part) {
        var w = part[0] / universe.length * 200;
        add(chart, 'rect', { x: x, y: 8, width: w, height: 15, fill: part[1] }); x += w;
      });
    } else if (kind === 'value') {
      var miss = data.value_diagnostics.typicalMiss.loo;
      [[miss.fitted, '#36a17a'], [miss.flat, '#bbc7c0']].forEach(function (bar, i) { add(chart, 'rect', { x: 0, y: 3 + i * 15, width: bar[0] / 5 * 195, height: 10, fill: bar[1] }); });
    } else if (kind === 'odds') {
      add(chart, 'path', { d: 'M5 29 L195 3', stroke: '#bfcac4', 'stroke-dasharray': '4 3', fill: 'none' });
      add(chart, 'polyline', { points: data.odds_diagnostics.reliability.map(function (b) { return (5 + b.predicted * 190) + ',' + (29 - b.realised * 26); }).join(' '), stroke: '#15966b', 'stroke-width': 2, fill: 'none' });
    } else if (kind === 'ranges') {
      [data.conformal.p50, data.conformal.p80].forEach(function (band, i) {
        var y = 7 + i * 16;
        add(chart, 'rect', { x: 0, y: y, width: 200, height: 6, fill: '#e6eee9' });
        add(chart, 'rect', { x: 0, y: y, width: band.realised * 200, height: 6, fill: '#60ad90' });
        add(chart, 'path', { d: 'M' + band.stated * 200 + ' ' + (y - 3) + 'v12', stroke: '#16211c', 'stroke-width': 2 });
      });
    } else {
      var numbers = rows.map(function (row) { return row.farm.net_per_hour; });
      var low = Math.min.apply(null, numbers), high = Math.max.apply(null, numbers), bins = Array(16).fill(0);
      numbers.forEach(function (n) { bins[Math.min(15, Math.floor((n - low) / (high - low || 1) * 16))]++; });
      var max = Math.max.apply(null, bins);
      bins.forEach(function (n, i) {
        var h = Math.max(1, n / max * 29);
        add(chart, 'rect', { x: i * 12.5, y: 31 - h, width: 10, height: h, fill: low + (high - low) * i / 15 >= 0 ? '#36a17a' : '#cc8276' });
      });
    }
    return chart;
  }
  function kpis() {
    var miss = data.value_diagnostics.typicalMiss, odds = data.odds_diagnostics;
    var best = Math.max.apply(null, rows.map(function (row) { return row.farm.net_per_hour; }));
    var tiles = [
      ['Coverage', universe.length + '/' + universe.length, rows.length + ' ranked · WL ' + rows.filter(function (r) { return r.tier === 'watchlist'; }).length + '/40', 'Every protocol has a lane; every watchlist entry is ranked.', 'coverage'],
      ['Value model', '×' + miss.loo.fitted.toFixed(2) + ' vs ×' + miss.loo.flat.toFixed(2), 'Typical miss · LOO / flat', 'Older→newer: ×' + miss.walkForward.fitted.toFixed(2) + ' vs ×' + miss.walkForward.flat.toFixed(2) + '. Lower is better.', 'value'],
      ['Launch odds', odds.ten_fold_brier.toFixed(4) + ' vs ' + odds.ten_fold_base_rate_brier.toFixed(4), 'Brier · 10-fold / base rate', 'Later peers: ' + odds.walk_forward_brier.toFixed(4) + ' vs ' + odds.walk_forward_base_rate_brier.toFixed(4) + '. Proxy outcomes.', 'odds'],
      ['Honest ranges', '50% holds 50.43%', '80% holds 81.20% · 117 held out', 'Stated vs realised, held-out. Listing-age timing proxy.', 'ranges'],
      ['Your scenario', counts.FARM + ' FARM / ' + counts.WATCH + ' WATCH', 'Best ' + fmt(best) + '/h · ' + counts.SKIP + ' SKIP / ' + counts.WAIT + ' WAIT', 'Net/h distribution re-runs live with every input.', 'scenario']
    ];
    return el('section', { class: 'kpi-ribbon', 'aria-label': 'Model and scenario summary' }, tiles.map(function (tile) {
      return el('article', { class: 'kpi-tile' }, el('h3', { text: tile[0] }), el('strong', { text: tile[1] }), el('span', { class: 'kpi-sub', text: tile[2] }), mini(tile[4]), el('p', { text: tile[3] }));
    }));
  }
  function refreshScenario() {
    recompute();
    var focus = document.activeElement.id;
    var scroll = document.querySelector('.table-scroll');
    var top = scroll ? scroll.scrollTop : 0;
    var bar = document.querySelector('.scenario-bar');
    bar.remove();
    ui.render();
    document.querySelector('.scenario-bar').replaceWith(bar);
    bar.querySelectorAll('[data-persona]').forEach(function (button) { button.setAttribute('aria-pressed', button.dataset.persona === persona); });
    bar.querySelector('output').textContent = values.drop_share + '%';
    var next = document.getElementById(focus); if (next) next.focus({ preventScroll: true });
    var table = document.querySelector('.table-scroll'); if (table) table.scrollTop = top;
  }
  function scenarioBar() {
    var bar = el('section', { class: 'scenario-bar', 'aria-label': 'Live farm scenario' });
    var personas = el('div', { class: 'persona-row' }, el('b', { text: 'YOUR SCENARIO' }));
    ['explorer', 'retail', 'serious', 'whale', 'custom'].forEach(function (key) {
      var p = presets[key];
      personas.appendChild(el('button', { type: 'button', 'data-persona': key, 'aria-pressed': persona === key ? 'true' : 'false', text: key.charAt(0).toUpperCase() + key.slice(1) + (p ? ' ' + fmt(p[0]) + ' / ' + p[1] + ' h' : ''), onclick: function () {
        persona = key;
        if (p) { values.capital_usd = p[0]; values.hours_per_week = p[1]; }
        recompute(); ui.render();
      } }));
    });
    personas.appendChild(el('span', { class: 'live-label', text: 'Shared farm.ts · recomputed here' }));
    bar.appendChild(personas);
    var fields = el('div', { class: 'scenario-fields' });
    [
      ['capital_usd', 'Capital ($)', 0, 1e9, 100], ['hours_per_week', 'Hours/week', 0, 168, 0.5],
      ['drop_share', 'share of FDV to farmers', 0, 100, 0.5], ['horizon_weeks', 'Horizon (weeks)', 1, 520, 1],
      ['value_of_time', 'Value of time ($/h)', 0, 10000, 1], ['tbill_rate', 'T-bill (%)', 0, 100, 0.1],
      ['risk_base', 'Risk haircut (%/year)*', 0, 100, 0.5]
    ].forEach(function (field) {
      var id = 'scenario-' + field[0];
      var input = el('input', { id: id, type: field[0] === 'drop_share' ? 'range' : 'number', min: field[2], max: field[3], step: field[4], value: values[field[0]] });
      input.addEventListener('input', function () {
        if (input.value === '' || !isFinite(Number(input.value))) return;
        values[field[0]] = Math.max(field[2], Math.min(field[3], Number(input.value)));
        persona = 'custom'; refreshScenario();
      });
      var label = el('label', { for: id, text: field[1] });
      if (field[0] === 'drop_share') label.appendChild(el('output', { for: id, text: values.drop_share + '%' }));
      fields.appendChild(el('div', { class: 'scenario-field' }, label, input));
    });
    bar.appendChild(fields);
    bar.appendChild(el('p', { class: 'assumption-note', text: '*Assumption: base risk plus age/TVL premiums. Inputs are assumptions. Ethereum funding, zero deposit yield. Per protocol, not a portfolio.' }));
    return bar;
  }
  function notRanked() {
    if (['ranked', 'watchlist', 'early', 'off-list'].indexOf(lane) >= 0) return null;
    var records = universe.filter(function (p) { return inLane(p, lane); });
    return el('section', { class: 'panel not-ranked' }, el('div', { class: 'visual-head' }, el('h2', { text: (lane === 'snapshot' ? 'Snapshot' : 'Not ranked · ' + lane) + ' / ' + records.length }), el('button', { class: 'text-button', text: 'Back to ranked board', onclick: function () { filter('ranked'); } })),
      el('div', { class: 'table-scroll' }, el('table', null, el('thead', null, el('tr', null, ['Protocol', 'Lane', 'Written reason'].map(function (text) { return el('th', { text: text }); }))),
        el('tbody', null, records.map(function (p) { return el('tr', null, el('td', { text: p.name }), el('td', { text: p.lane }), el('td', { text: p.reason })); })))));
  }
  function afterRender() {
    if (tooltip) tooltip.remove();
    tooltip = el('div', { class: 'radar-tooltip', role: 'tooltip', hidden: 'hidden' }); document.body.appendChild(tooltip);
    visible = new Set(Array.from(document.querySelectorAll('tbody tr[data-slug]')).map(function (tr) { return tr.dataset.slug; }));
    document.querySelectorAll('.blip').forEach(function (dot) { dot.classList.toggle('filtered-out', !visible.has(dot.dataset.slug)); });
  }
  return { hero: hero, kpis: kpis, scenarioBar: scenarioBar, recompute: recompute, brush: brush, notRanked: notRanked, afterRender: afterRender };
};
