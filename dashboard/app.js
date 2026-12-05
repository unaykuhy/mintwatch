(function () {
 'use strict';
 var D = window.RADAR;
 var A = document.getElementById('board');
 if (!D || !Array.isArray(D.rows)) {
   A.textContent = 'Board data is unavailable. Run the model to create data.js.';
   return;
 }
 var S = { query: '', category: 'all', tier: 'all', verdict: 'all', selected: null };
 var U = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
 var R = D.rows;
 function el(tag, a) {
   var n = document.createElement(tag);
   if (a) Object.keys(a).forEach(function (k) {
     var v = a[k];
     if (k === 'text') n.textContent = v;
     else if (k === 'class') n.className = v;
     else if (k === 'style') n.setAttribute('style', v);
     else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
     else if (v != null) n.setAttribute(k, v);
   });
   for (var i = 2; i < arguments.length; i++) {
     var c = arguments[i];
     if (c == null) continue;
     if (Array.isArray(c)) c.forEach(function (p) { if (p) n.appendChild(p); });
     else n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
   }
   return n;
 }
 function fmt(v) {
   if (v == null || !isFinite(v)) return 'n/a';
   var n = Math.abs(v);
   if (n >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
   if (n >= 1e6) return '$' + (v / 1e6).toFixed(2) + 'M';
   if (n >= 1e3) return '$' + (v / 1e3).toFixed(1) + 'K';
   return U.format(v);
 }
 function pct(v) {
   if (v == null || !isFinite(v)) return 'n/a';
   return (v > 0 ? '+' : '') + v.toFixed(1) + '%';
 }
 function age(v) { return v == null ? 'Unknown' : v.toFixed(1) + ' years'; }
 function uniq(k) {
   return Array.from(new Set(R.map(function (r) { return r[k] || 'Unknown'; }))).sort();
 }
 function rr(r) {
   var value = r.rank_range || [r.rank, r.rank];
   return '#' + value.join('–');
 }
 function vd(r) { return r.farm && r.farm.verdict ? r.farm.verdict : 'Unrated'; }
 function filtered() {
   var q = S.query.trim().toLowerCase();
   return R.filter(function (r) {
     if (S.category !== 'all' && (r.category || 'Unknown') !== S.category) return false;
     if (S.tier !== 'all' && r.tier !== S.tier) return false;
     if (S.verdict !== 'all' && vd(r) !== S.verdict) return false;
     if (!q) return true;
     return [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0;
   });
 }
 function head() {
   return el('header', { class: 'top' },
     el('div', { class: 'brand' }, el('span', { class: 'mark', 'aria-hidden': 'true' }), el('span', { class: 'brand-name', text: 'TOKEN RADAR' })),
     el('div', { class: 'top-meta' },
       el('span', { text: 'Snapshot ' + (D.as_of || '2026-11-14') }),
       el('span', { text: (D.board_size || R.length) + ' ranked protocols' }),
       el('span', { text: 'Listing age is used as a launch-time proxy' })
     )
   );
 }
 var H = window.createBoardHero(D, { el: el, fmt: fmt, openDetail: open, render: draw, state: S });
 H.recompute();
 function selectBox(i, l, vals, sel) {
   var o = [el('option', { value: 'all', text: 'All ' + l.toLowerCase() })];
   vals.forEach(function (v) { o.push(el('option', { value: v, text: v, selected: sel === v ? 'selected' : null })); });
   var select = el('select', { id: i, 'aria-label': l }, o);
   select.value = sel;
   select.addEventListener('change', function () { S[i] = select.value; draw(); });
   return el('div', { class: 'field' }, el('label', { for: i, text: l }), select);
 }
 function filters() {
   var q = el('input', { type: 'search', id: 'query', value: S.query, placeholder: 'Search name, slug, category or chain', 'aria-label': 'Search protocols' });
   q.addEventListener('input', function () {
     var p = q.selectionStart;
     S.query = q.value;
     draw();
     var n = document.getElementById('query');
     n.focus();
     n.setSelectionRange(p, p);
   });
   var tiers = ['watchlist', 'early', 'off-list'];
   var verdicts = ['FARM', 'WATCH', 'SKIP', 'WAIT'];
   var filters = el('section', { class: 'filters', 'aria-label': 'Board filters' },
     el('div', { class: 'field search-field' }, el('label', { for: 'query', text: 'Search' }), q),
     selectBox('category', 'Category', uniq('category'), S.category),
     selectBox('tier', 'Tier', tiers, S.tier),
     selectBox('verdict', 'Farm verdict', verdicts, S.verdict)
   );
   var a = [];
   if (S.query) a.push('Search: ' + S.query);
   if (S.category !== 'all') a.push('Category: ' + S.category);
   if (S.tier !== 'all') a.push('Tier: ' + S.tier);
   if (S.verdict !== 'all') a.push('Verdict: ' + S.verdict);
   filters.appendChild(el('div', { class: 'filter-state', 'aria-live': 'polite' },
     el('span', { class: 'sub', text: a.length ? 'Active filters' : 'No filters applied' }),
     a.map(function (l) { return el('span', { class: 'filter-chip', text: l }); }),
     el('span', { class: 'count', text: filtered().length + ' of ' + R.length + ' protocols' })
   ));
   return filters;
 }
 function hist(r) {
   var b = r.rank_histogram || (r.farm && r.farm.rank_histogram) || (r.bootstrap && r.bootstrap.histogram) || [];
   if (!Array.isArray(b)) b = [];
   var m = b.reduce(function (t, x) { return Math.max(t, x.count || 0); }, 1);
   return el('span', { class: 'rank-strip', title: 'Bootstrap rank distribution' }, b.map(function (x) {
     return el('i', { style: 'height:' + Math.max(8, Math.round((x.count / m) * 100)) + '%' });
   }));
 }
 function candle(r) {
   var x = r.implied_range || {};
   return el('span', { class: 'range-candle', title: 'P10 to P90 range' },
     el('i', { class: 'range-wide' }), el('i', { class: 'range-core' }),
     el('span', { class: 'sub', text: fmt(x.p10) + ' – ' + fmt(x.p90) })
   );
 }
 function pill(r) { return el('span', { class: 'verdict ' + vd(r).toLowerCase(), text: vd(r) }); }
 function be(r) {
   var f = r.farm || {};
   if (f.break_even_capital_usd > 0 && f.break_even_capital_usd <= ((f.scenario || {}).capital || 0)) return 'Pays above ' + fmt(f.break_even_capital_usd);
   if (f.break_even_drop_share > 0) return 'Needs ≥' + (f.break_even_drop_share * 100).toFixed(1) + '% drop';
   return 'No break-even found';
 }
 function table(L) {
   var m = R.reduce(function (value, r) { return Math.max(value, r.implied_value_usd || 0); }, 1);
   var body = el('tbody');
   L.forEach(function (r) {
     body.appendChild(el('tr', { tabindex: '0', 'data-tier': r.tier, 'data-slug': r.slug, onmouseenter: function () { H.brush(r.slug); }, onmouseleave: function () { H.brush(null); }, onfocus: function () { H.brush(r.slug); }, onblur: function () { H.brush(null); }, onclick: function () { open(r.slug); }, onkeydown: function (e) { if (e.key === 'Enter') open(r.slug); } },
       el('td', { class: 'rank-cell' }, el('b', { text: String(r.rank) }), el('span', { class: 'sub', text: rr(r) }), hist(r)),
       el('td', null,
         el('div', { class: 'protocol-name', text: r.name }),
         el('div', { class: 'protocol-meta' }, el('span', { class: 'tier-chip ' + r.tier, text: r.tier }), el('span', { text: (r.category || 'Unknown') + ' · ' + ((r.chains || [])[0] || 'Chain unavailable') }))
       ),
       el('td', { class: 'num', text: fmt(r.tvl_usd) }, el('span', { class: 'sub ' + ((r.change_7d || 0) < 0 ? 'neg' : 'pos'), text: pct(r.change_7d) + ' 7d' })),
       el('td', { class: 'num', text: age(r.no_token_age_years) }),
       el('td', null, el('div', { class: 'odds-track' }, el('i', { style: 'width:' + Math.max(0, Math.min(100, r.token_odds * 100)) + '%' })), el('span', { class: 'num sub', text: Math.round(r.token_odds * 100) + '%' })),
       el('td', { class: 'num', text: fmt(r.if_launch_value_usd) }),
       el('td', { class: 'num value-cell' }, el('b', { text: fmt(r.implied_value_usd) }), candle(r), el('span', { class: 'value-bar' }, el('i', { style: 'width:' + Math.max(2, (r.implied_value_usd / m) * 100) + '%' }))),
       el('td', null, pill(r), el('span', { class: 'sub num', text: fmt((r.farm || {}).net_per_hour) + '/h' })),
       el('td', { class: 'break-even', text: be(r) })
     ));
   });
   var tv = L.reduce(function (sum, r) { return sum + r.tvl_usd; }, 0);
   var iv = L.reduce(function (sum, r) { return sum + r.implied_value_usd; }, 0);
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
     el('footer', { class: 'table-footer', text: 'Showing ' + L.length + ' of ' + R.length + ' · TVL ' + fmt(tv) + ' · implied value ' + fmt(iv) })
   );
 }
 function sec(title, content) { return el('section', { class: 'detail-section' }, el('h3', { text: title }), content); }
 function bv(r) {
   return el('div', { class: 'bridge' }, (r.value_bridge || []).map(function (x) {
     return el('div', { class: 'bridge-row' }, el('span', { text: x.step }), el('b', { class: 'num', text: x.value !== undefined ? fmt(x.value) : '×' + Number(x.factor || 0).toPrecision(3) }));
   }));
 }
 function pv(r) {
   return el('ol', { class: 'plan-list' }, (r.farm_plan || []).map(function (s) {
     return el('li', null,
       el('span', { class: 'week', text: 'W' + s.week }),
       el('div', { class: 'plan-copy' }, el('b', { text: s.action }), el('p', { class: 'sub', text: s.why }), el('span', { class: 'cost', text: fmt(s.cost_usd) + ' · ' + s.minutes + ' min · Safety: ' + s.gate }))
     );
   }));
 }
 function open(slug) {
   var r = R.find(function (c) { return c.slug === slug; });
   if (!r) return;
   S.selected = slug;
   var f = r.farm || {};
   var i = r.implied_range || {};
   var h = r.rank_histogram || (f && f.rank_histogram) || (r.bootstrap && r.bootstrap.histogram) || [];
   var d = el('aside', { class: 'detail-view', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'detail-title' },
     el('div', { class: 'detail-head' },
       el('div', null, el('p', { class: 'eyebrow', text: r.tier + ' · ' + (r.category || 'Unknown') }), el('h2', { id: 'detail-title', text: r.name }), el('p', { class: 'sub', text: 'Rank ' + r.rank + ' of ' + R.length + ' · bootstrap range ' + rr(r) + ' · ' + (r.chains || []).join(', ') })),
       el('button', { class: 'close', type: 'button', text: 'Close', onclick: function () { S.selected = null; draw(); } })
     ),
     el('div', { class: 'detail-kpis' }, el('b', { text: fmt(r.tvl_usd) }), el('span', { text: 'TVL · ' + pct(r.change_7d) + ' 7d' }), el('b', { text: fmt(r.implied_value_usd) }), el('span', { text: 'implied value' })),
     sec('Rank distribution · 200 refits', el('div', { class: 'histogram' },h.map(function (bin) { return el('span', { title: 'Rank ' + bin.rank + ': ' + bin.count + ' refits', style: '--bar:' + Math.max(4, bin.count * 4) + 'px' }, el('i')); }))),
     sec('Implied value range', el('div', { class: 'fan' }, el('b', { text: fmt(r.implied_value_usd) }), el('span', { text: 'P10 ' + fmt(i.p10) + ' · P25 ' + fmt(i.p25) + ' · P75 ' + fmt(i.p75) + ' · P90 ' + fmt(i.p90) }))),
     sec('Value bridge', bv(r)),
     sec('Launch odds', el('div', null, el('div', { class: 'odds-large' }, el('span', { class: 'odds-track' }, el('i', { style: 'width:' + (r.token_odds * 100) + '%' })), el('b', { text: (r.token_odds * 100).toFixed(1) + '%' })), el('p', { class: 'sub', text: 'Snapshot cohort estimate. No token-launch dates are available, so protocol listing age is the timing proxy.' }), ((f && f.odds_contributions) || []).map(function (x) { return el('div', { class: 'bridge-row' }, el('span', { text: x.term }), el('b', { text: x.direction || x.value || '' })); }))),
     sec('Farm verdict · active scenario', el('div', null, pill(r), el('div', { class: 'bridge' },
       el('div', { class: 'bridge-row' }, el('span', { text: 'Expected drop' }), el('b', { text: fmt(f.expected_drop_usd) })),
       el('div', { class: 'bridge-row' }, el('span', { text: 'Gas in and out' }), el('b', { text: '−' + fmt((f.costs || {}).gas_in_usd + (f.costs || {}).gas_out_usd) })),
       el('div', { class: 'bridge-row' }, el('span', { text: 'Bridge' }), el('b', { text: '−' + fmt((f.costs || {}).bridge_usd) })),
       el('div', { class: 'bridge-row' }, el('span', { text: 'Slippage' }), el('b', { text: '−' + fmt((f.costs || {}).slippage_usd) })),
       el('div', { class: 'bridge-row' }, el('span', { text: 'Opportunity cost' }), el('b', { text: '−' + fmt(f.opportunity_usd) })),
       el('div', { class: 'bridge-row' }, el('span', { text: 'Risk haircut' }), el('b', { text: '−' + fmt(f.risk_haircut_usd) })),
       el('div', { class: 'bridge-row total' }, el('span', { text: 'Net · ' + fmt(f.net_per_hour) + ' per hour' }), el('b', { text: fmt(f.net_usd) }))
     ), el('p', { class: 'sub', text: 'Farm inputs are labelled fitted or assumption in the scenario output. Break-even capital: ' + fmt(f.break_even_capital_usd) + '; break-even drop share: ' + ((f.break_even_drop_share || 0) * 100).toFixed(2) + '%.' }))),
     sec('Reference plan · $5,000, 3 h/week, 12 weeks', pv(r)),
     sec('Risk flags and evidence', el('div', null, el('p', { class: 'sub', text: (r.risk_flags || []).join(' · ') || 'No risk flags recorded.' }), el('p', { class: 'sub', text: 'Peers: ' + ((r.peers || []).join(', ') || 'No peer list available.') })))
   );
   A.querySelectorAll('.detail-view').forEach(function (n) { n.remove(); });
   A.appendChild(d);
   d.querySelector('.close').focus();
 }
 function draw() {
   var sel = S.selected;
   A.textContent = '';
   var sh = el('div', { class: 'shell' });
   sh.appendChild(head());
   sh.appendChild(H.hero());
   sh.appendChild(H.kpis());
   sh.appendChild(H.scenarioBar());
   sh.appendChild(filters());
   sh.appendChild(H.notRanked() || table(filtered()));
   A.appendChild(shell);
   A.setAttribute('aria-busy', 'false');
   H.afterRender();
   if (sel) open(sel);
 }
 draw();
 document.addEventListener('keydown', function (e) {
   if (e.key === 'Escape' && S.selected) { S.selected = null; draw(); }
 });
})();
