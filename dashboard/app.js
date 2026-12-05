// The board and detail views use the single dataset written by main.ts.
(function () {
  'use strict';
  var DATA = window.RADAR;
  var app = document.getElementById('board');
  if (!DATA || !Array.isArray(DATA.rows)) {
    app.textContent = 'Board data is unavailable. Run the model to create data.js.';
    return;
  }

  var state = { query: '', category: 'all', tier: 'all', verdict: 'all', selected: null };
  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var rows = DATA.rows;
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (key) {
      var value = attrs[key];
      if (key === 'text') node.textContent = value;
      else if (key === 'class') node.className = value;
      else if (key === 'style') node.setAttribute('style', value);
      else if (key.slice(0, 2) === 'on') node.addEventListener(key.slice(2), value);
      else if (value !== null && value !== undefined) node.setAttribute(key, value);
    });
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (part) { if (part) node.appendChild(part); });
      else node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
    return node;
  }
  function fmt(value) {
    if (value === null || value === undefined || !isFinite(value)) return 'n/a';
    var n = Math.abs(value);
    if (n >= 1e9) return '$' + (value / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (value / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (value / 1e3).toFixed(1) + 'K';
    return usd.format(value);
  }
  function pct(value) {
    if (value === null || value === undefined || !isFinite(value)) return 'n/a';
    return (value > 0 ? '+' : '') + value.toFixed(1) + '%';
  }
  function age(value) { return value === null || value === undefined ? 'Unknown' : value.toFixed(1) + ' years'; }
  function unique(key) {
    return Array.from(new Set(rows.map(function (row) { return row[key] || 'Unknown'; }))).sort();
  }
  function rankRange(row) {
    var value = row.rank_range || [row.rank, row.rank];
    return '#' + value[0] + '–' + value[1];
  }
  function verdict(row) { return row.farm && row.farm.verdict ? row.farm.verdict : 'Unrated'; }
  function currentRows() {
    var query = state.query.trim().toLowerCase();
    return rows.filter(function (row) {
      if (state.category !== 'all' && (row.category || 'Unknown') !== state.category) return false;
      if (state.tier !== 'all' && row.tier !== state.tier) return false;
      if (state.verdict !== 'all' && verdict(row) !== state.verdict) return false;
      if (!query) return true;
      return [row.name, row.slug, row.category, (row.chains || []).join(' ')].join(' ').toLowerCase().indexOf(query) >= 0;
    });
  }
  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark', 'aria-hidden': 'true' }), el('span', { class: 'brand-name', text: 'TOKEN RADAR' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + (DATA.as_of || '2026-11-14') }),
        el('span', { text: (DATA.board_size || rows.length) + ' ranked protocols' }),
        el('span', { text: 'Listing age is used as a launch-time proxy' })
      )
    );
  }
  function hero() {
    return el('section', { class: 'lede' },
      el('div', null,
        el('p', { class: 'eyebrow', text: 'PROTOCOL LAUNCH RADAR' }),
        el('h1', { text: 'A ranked view of token launch potential' }),
        el('p', { class: 'lede-copy', text: 'Implied value combines a fitted if-launch value with cohort token odds. Ranges show uncertainty, and farm estimates use the default $5,000 scenario.' })
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Protocols ranked' }), el('b', { text: String(rows.length) })),
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: String(DATA.watchlist_size || '40 / 40') })),
        el('div', { class: 'fact' }, el('span', { text: 'Model outlook' }), el('b', { text: 'Snapshot only' }))
      )
    );
  }
  function selectField(id, label, values, selected) {
    var options = [el('option', { value: 'all', text: 'All ' + label.toLowerCase() })];
    values.forEach(function (value) { options.push(el('option', { value: value, text: value, selected: selected === value ? 'selected' : null })); });
    var select = el('select', { id: id, 'aria-label': label }, options);
    select.value = selected;
    select.addEventListener('change', function () { state[id] = select.value; render(); });
    return el('div', { class: 'field' }, el('label', { for: id, text: label }), select);
  }
  function controls() {
    var search = el('input', { type: 'search', id: 'query', value: state.query, placeholder: 'Search name, slug, category or chain', 'aria-label': 'Search protocols' });
    search.addEventListener('input', function () {
      var position = search.selectionStart;
      state.query = search.value;
      render();
      var replacement = document.getElementById('query');
      replacement.focus();
      replacement.setSelectionRange(position, position);
    });
    var tierValues = ['watchlist', 'early', 'off-list'];
    var verdictValues = ['FARM', 'WATCH', 'SKIP', 'WAIT'];
    var filters = el('section', { class: 'filters', 'aria-label': 'Board filters' },
      el('div', { class: 'field search-field' }, el('label', { for: 'query', text: 'Search' }), search),
      selectField('category', 'Category', unique('category'), state.category),
      selectField('tier', 'Tier', tierValues, state.tier),
      selectField('verdict', 'Farm verdict', verdictValues, state.verdict)
    );
    var active = [];
    if (state.query) active.push('Search: ' + state.query);
    if (state.category !== 'all') active.push('Category: ' + state.category);
    if (state.tier !== 'all') active.push('Tier: ' + state.tier);
    if (state.verdict !== 'all') active.push('Verdict: ' + state.verdict);
    filters.appendChild(el('div', { class: 'filter-state', 'aria-live': 'polite' },
      el('span', { class: 'sub', text: active.length ? 'Active filters' : 'No filters applied' }),
      active.map(function (label) { return el('span', { class: 'filter-chip', text: label }); }),
      el('span', { class: 'count', text: currentRows().length + ' of ' + rows.length + ' protocols' })
    ));
    return filters;
  }
  function histogram(row) {
    var bins = row.rank_histogram || (row.farm && row.farm.rank_histogram) || (row.bootstrap && row.bootstrap.histogram) || [];
    if (!Array.isArray(bins)) bins = [];
    var max = bins.reduce(function (top, bin) { return Math.max(top, bin.count || 0); }, 1);
    return el('span', { class: 'rank-strip', title: 'Bootstrap rank distribution' }, bins.map(function (bin) {
      return el('i', { style: 'height:' + Math.max(8, Math.round((bin.count / max) * 100)) + '%' });
    }));
  }
  function rangeCandle(row) {
    var range = row.implied_range || {};
    return el('span', { class: 'range-candle', title: 'P10 to P90 range' },
      el('i', { class: 'range-wide' }), el('i', { class: 'range-core' }),
      el('span', { class: 'sub', text: fmt(range.p10) + ' – ' + fmt(range.p90) })
    );
  }
  function farmPill(row) { return el('span', { class: 'verdict ' + verdict(row).toLowerCase(), text: verdict(row) }); }
  function breakEven(row) {
    var farm = row.farm || {};
    if (farm.break_even_capital_usd > 0 && farm.break_even_capital_usd <= ((farm.scenario || {}).capital || 0)) return 'Pays above ' + fmt(farm.break_even_capital_usd);
    if (farm.break_even_drop_share > 0) return 'Needs ≥' + (farm.break_even_drop_share * 100).toFixed(1) + '% drop';
    return 'No break-even found';
  }
  function boardTable(list) {
    var max = rows.reduce(function (value, row) { return Math.max(value, row.implied_value_usd || 0); }, 1);
    var body = el('tbody');
    list.forEach(function (row) {
      body.appendChild(el('tr', { tabindex: '0', 'data-tier': row.tier, onclick: function () { openDetail(row.slug); }, onkeydown: function (event) { if (event.key === 'Enter') openDetail(row.slug); } },
        el('td', { class: 'rank-cell' }, el('b', { text: String(row.rank) }), el('span', { class: 'sub', text: rankRange(row) }), histogram(row)),
        el('td', null,
          el('div', { class: 'protocol-name', text: row.name }),
          el('div', { class: 'protocol-meta' }, el('span', { class: 'tier-chip ' + row.tier, text: row.tier }), el('span', { text: (row.category || 'Unknown') + ' · ' + ((row.chains || [])[0] || 'Chain unavailable') }))
        ),
        el('td', { class: 'num', text: fmt(row.tvl_usd) }, el('span', { class: 'sub ' + ((row.change_7d || 0) < 0 ? 'neg' : 'pos'), text: pct(row.change_7d) + ' 7d' })),
        el('td', { class: 'num', text: age(row.no_token_age_years) }),
        el('td', null, el('div', { class: 'odds-track' }, el('i', { style: 'width:' + Math.max(0, Math.min(100, row.token_odds * 100)) + '%' })), el('span', { class: 'num sub', text: Math.round(row.token_odds * 100) + '%' })),
        el('td', { class: 'num', text: fmt(row.if_launch_value_usd) }),
        el('td', { class: 'num value-cell' }, el('b', { text: fmt(row.implied_value_usd) }), rangeCandle(row), el('span', { class: 'value-bar' }, el('i', { style: 'width:' + Math.max(2, (row.implied_value_usd / max) * 100) + '%' }))),
        el('td', null, farmPill(row), el('span', { class: 'sub num', text: fmt((row.farm || {}).net_per_hour) + '/h' })),
        el('td', { class: 'break-even', text: breakEven(row) })
      ));
    });
    var totalTvl = list.reduce(function (sum, row) { return sum + row.tvl_usd; }, 0);
    var totalValue = list.reduce(function (sum, row) { return sum + row.implied_value_usd; }, 0);
    return el('section', { class: 'panel table-panel' },
      el('div', { class: 'table-scroll' }, el('table', null,
        el('caption', { class: 'sub', text: 'Select any row to inspect its model evidence and farm plan.' }),
        el('thead', null, el('tr', null,
          el('th', { scope: 'col', text: 'Rank' }), el('th', { scope: 'col', text: 'Protocol' }),
          el('th', { scope: 'col', text: 'TVL · 7d' }), el('th', { scope: 'col', text: 'No-token age' }),
          el('th', { scope: 'col', text: 'Token odds' }), el('th', { scope: 'col', text: 'If launch' }),
          el('th', { scope: 'col', text: 'Implied value · P10–P90' }), el('th', { scope: 'col', text: 'Your farm' }),
          el('th', { scope: 'col', text: 'Break-even' })
        )), body
      )),
      el('footer', { class: 'table-footer', text: 'Showing ' + list.length + ' of ' + rows.length + ' · TVL ' + fmt(totalTvl) + ' · implied value ' + fmt(totalValue) })
    );
  }
  function section(title, content) { return el('section', { class: 'detail-section' }, el('h3', { text: title }), content); }
  function bridge(row) {
    return el('div', { class: 'bridge' }, (row.value_bridge || []).map(function (item) {
      return el('div', { class: 'bridge-row' }, el('span', { text: item.step }), el('b', { class: 'num', text: item.value !== undefined ? fmt(item.value) : '×' + Number(item.factor || 0).toPrecision(3) }));
    }));
  }
  function plan(row) {
    return el('ol', { class: 'plan-list' }, (row.farm_plan || []).map(function (step) {
      return el('li', null,
        el('span', { class: 'week', text: 'W' + step.week }),
        el('div', { class: 'plan-copy' }, el('b', { text: step.action }), el('p', { class: 'sub', text: step.why }), el('span', { class: 'cost', text: fmt(step.cost_usd) + ' · ' + step.minutes + ' min · Safety: ' + step.gate }))
      );
    }));
  }
  function openDetail(slug) {
    var row = rows.find(function (candidate) { return candidate.slug === slug; });
    if (!row) return;
    state.selected = slug;
    var farm = row.farm || {};
    var interval = row.implied_range || {};
    var hist = row.rank_histogram || (farm && farm.rank_histogram) || (row.bootstrap && row.bootstrap.histogram) || [];
    var detail = el('aside', { class: 'detail-view', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title' },
      el('div', { class: 'detail-head' },
        el('div', null, el('p', { class: 'eyebrow', text: row.tier + ' · ' + (row.category || 'Unknown') }), el('h2', { id: 'detail-title', text: row.name }), el('p', { class: 'sub', text: 'Rank ' + row.rank + ' of ' + rows.length + ' · bootstrap range ' + rankRange(row) + ' · ' + (row.chains || []).join(', ') })),
        el('button', { class: 'close', type: 'button', text: 'Close', onclick: function () { state.selected = null; render(); } })
      ),
      el('div', { class: 'detail-kpis' }, el('b', { text: fmt(row.tvl_usd) }), el('span', { text: 'TVL · ' + pct(row.change_7d) + ' 7d' }), el('b', { text: fmt(row.implied_value_usd) }), el('span', { text: 'implied value' })),
      section('Rank distribution · 200 refits', el('div', { class: 'histogram' }, hist.map(function (bin) { return el('span', { title: 'Rank ' + bin.rank + ': ' + bin.count + ' refits', style: '--bar:' + Math.max(4, bin.count * 4) + 'px' }, el('i')); }))),
      section('Implied value range', el('div', { class: 'fan' }, el('b', { text: fmt(row.implied_value_usd) }), el('span', { text: 'P10 ' + fmt(interval.p10) + ' · P25 ' + fmt(interval.p25) + ' · P75 ' + fmt(interval.p75) + ' · P90 ' + fmt(interval.p90) }))),
      section('Value bridge', bridge(row)),
      section('Launch odds', el('div', null, el('div', { class: 'odds-large' }, el('span', { class: 'odds-track' }, el('i', { style: 'width:' + (row.token_odds * 100) + '%' })), el('b', { text: (row.token_odds * 100).toFixed(1) + '%' })), el('p', { class: 'sub', text: 'Snapshot cohort estimate. No token-launch dates are available, so protocol listing age is the timing proxy.' }), ((farm && farm.odds_contributions) || []).map(function (item) { return el('div', { class: 'bridge-row' }, el('span', { text: item.term }), el('b', { text: item.direction || item.value || '' })); }))),
      section('Farm verdict · default scenario', el('div', null, farmPill(row), el('div', { class: 'bridge' },
        el('div', { class: 'bridge-row' }, el('span', { text: 'Expected drop' }), el('b', { text: fmt(farm.expected_drop_usd) })),
        el('div', { class: 'bridge-row' }, el('span', { text: 'Gas in and out' }), el('b', { text: '−' + fmt((farm.costs || {}).gas_in_usd + (farm.costs || {}).gas_out_usd) })),
        el('div', { class: 'bridge-row' }, el('span', { text: 'Bridge' }), el('b', { text: '−' + fmt((farm.costs || {}).bridge_usd) })),
        el('div', { class: 'bridge-row' }, el('span', { text: 'Slippage' }), el('b', { text: '−' + fmt((farm.costs || {}).slippage_usd) })),
        el('div', { class: 'bridge-row' }, el('span', { text: 'Opportunity cost' }), el('b', { text: '−' + fmt(farm.opportunity_usd) })),
        el('div', { class: 'bridge-row' }, el('span', { text: 'Risk haircut' }), el('b', { text: '−' + fmt(farm.risk_haircut_usd) })),
        el('div', { class: 'bridge-row total' }, el('span', { text: 'Net · ' + fmt(farm.net_per_hour) + ' per hour' }), el('b', { text: fmt(farm.net_usd) }))
      ), el('p', { class: 'sub', text: 'Farm inputs are labelled fitted or assumption in the scenario output. Break-even capital: ' + fmt(farm.break_even_capital_usd) + '; break-even drop share: ' + ((farm.break_even_drop_share || 0) * 100).toFixed(2) + '%.' }))),
      section('Farm plan · week-by-week checklist', plan(row)),
      section('Risk flags and evidence', el('div', null, el('p', { class: 'sub', text: (row.risk_flags || []).join(' · ') || 'No risk flags recorded.' }), el('p', { class: 'sub', text: 'Peers: ' + ((row.peers || []).join(', ') || 'No peer list available.') })))
    );
    app.querySelectorAll('.detail-view').forEach(function (node) { node.remove(); });
    app.appendChild(detail);
    detail.querySelector('.close').focus();
  }
  function render() {
    var selected = state.selected;
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(hero());
    shell.appendChild(controls());
    shell.appendChild(boardTable(currentRows()));
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (selected) openDetail(selected);
  }
  render();
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && state.selected) { state.selected = null; render(); }
  });
})();
