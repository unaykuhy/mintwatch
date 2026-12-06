(() => {
 'use strict';
 const D = window.RADAR, A = document.getElementById('board');
 if (!D || !Array.isArray(D.rows)) {
   A.textContent = 'Board data is unavailable. Run the model to create data.js.';
   return;
 }
 const S = {query: '', category: 'all', tier: 'all', verdict: 'all', selected: location.hash.match(/^#\/p\/([^?]+)/)?.[1]}, R = D.rows;
 const U = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
 function el(tag, attrs, ...children) {
   const n = document.createElement(tag);
   Object.entries(attrs || {}).forEach(([k, v]) => {
     if (k === 'text') n.textContent = v;
     else if (k === 'class') n.className = v;
     else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
     else if (v != null) n.setAttribute(k, v);
   });
   children.flat().forEach(c => { if (c != null) n.append(typeof c === 'string' ? document.createTextNode(c) : c); });
   return n;
 }
 const text = (tag, value, cls) => el(tag, {text: value, class: cls});
 const box = (cls, ...children) => el('div', {class: cls}, ...children);
 function fmt(v) {
   if (v == null || !isFinite(v)) return 'n/a';
   const n = Math.abs(v), sign = v < 0 ? '-$' : '$';
   for (const [scale, unit, digits] of [[1e9, 'B', 2], [1e6, 'M', 2], [1e3, 'K', 1]]) {
     if (n >= scale) return sign + (n / scale).toFixed(digits) + unit;
   }
   return U.format(v);
 }
 const pct = v => v == null || !isFinite(v) ? 'n/a' : (v > 0 ? '+' : '') + v.toFixed(1) + '%';
 const rr = r => '#' + r.rank_range.join('–');
 const vd = r => r.farm.verdict;
 function filtered() {
   const q = S.query.trim().toLowerCase();
   return R.filter(r => (S.category === 'all' || (r.category || 'Unknown') === S.category)
     && (S.tier === 'all' || r.tier === S.tier) && (S.verdict === 'all' || vd(r) === S.verdict)
     && (!q || [r.name, r.slug, r.category, r.chains.join(' ')].join(' ').toLowerCase().includes(q)));
 }
 function head() {
   return el('header', {class: 'top'},
     box('brand', el('span', {class: 'mark', 'aria-hidden': 'true'}), text('span', 'TOKEN RADAR', 'brand-name')),
     box('top-meta', ['Snapshot ' + D.as_of, R.length + ' ranked protocols', 'Listing age is used as a launch-time proxy'].map(t => text('span', t)))
   );
 }
 const H = window.createBoardHero(D, {el, fmt, openDetail: open, render: draw, state: S});
 H.recompute();
 function selectBox(id, label, vals) {
   const options = [el('option', {value: 'all', text: 'All ' + label.toLowerCase()}), ...vals.map(v => el('option', {value: v, text: v}))];
   const select = el('select', {id, 'aria-label': label}, options);
   select.value = S[id];
   select.addEventListener('change', () => { S[id] = select.value; draw(); });
   return box('field', el('label', {for: id, text: label}), select);
 }
 function filters() {
   const q = el('input', {type: 'search', id: 'query', value: S.query, placeholder: 'Search name, slug, category or chain', 'aria-label': 'Search protocols'});
   q.addEventListener('input', () => {
     const pos = q.selectionStart;
     S.query = q.value; draw();
     const next = document.getElementById('query');
     next.focus(); next.setSelectionRange(pos, pos);
   });
   const categories = [...new Set(R.map(r => r.category || 'Unknown'))].sort();
   const controls = el('section', {class: 'filters', 'aria-label': 'Board filters'},
     box('field search-field', el('label', {for: 'query', text: 'Search'}), q),
     selectBox('category', 'Category', categories), selectBox('tier', 'Tier', ['watchlist', 'early', 'off-list']),
     selectBox('verdict', 'Farm verdict', ['FARM', 'WATCH', 'SKIP', 'WAIT'])
   );
   const active = [['query', 'Search'], ['category', 'Category'], ['tier', 'Tier'], ['verdict', 'Verdict']]
     .filter(([key]) => S[key] && S[key] !== 'all').map(([key, label]) => label + ': ' + S[key]);
   controls.appendChild(el('div', {class: 'filter-state', 'aria-live': 'polite'},
     text('span', active.length ? 'Active filters' : 'No filters applied', 'sub'), active.map(t => text('span', t, 'filter-chip')),
     text('span', filtered().length + ' of ' + R.length + ' protocols', 'count')));
   return controls;
 }
 function hist(r) {
   const bins = r.farm.rank_histogram;
   const max = Math.max(1, ...bins.map(x => x.count));
   return el('span', {class: 'rank-strip', title: 'Bootstrap rank distribution'}, bins.map(x => el('i', {style: 'height:' + Math.max(8, Math.round(x.count / max * 100)) + '%'})));
 }
 function candle(r) {
   const x = r.implied_range;
   return el('span', {class: 'range-candle', title: 'P10 to P90 range'}, el('i', {class: 'range-wide'}), el('i', {class: 'range-core'}), text('span', fmt(x.p10) + ' – ' + fmt(x.p90), 'sub'));
 }
 function be(r) {
   const f = r.farm;
   if (f.break_even_capital_usd > 0 && f.break_even_capital_usd <= (f.scenario?.capital || 0)) return 'Pays above ' + fmt(f.break_even_capital_usd);
   return f.break_even_drop_share > 0 ? 'Needs ≥' + (f.break_even_drop_share * 100).toFixed(1) + '% drop' : 'No break-even found';
 }
 function table(list) {
   const max = R[0].implied_value_usd, body = el('tbody');
   list.forEach(r => {
     body.appendChild(el('tr', {tabindex: '0', 'data-tier': r.tier, 'data-slug': r.slug,
       onmouseenter: () => H.brush(r.slug), onmouseleave: () => H.brush(null), onfocus: () => H.brush(r.slug), onblur: () => H.brush(null),
       onclick: () => open(r.slug), onkeydown: e => { if (e.key === 'Enter') open(r.slug); }
     },
       el('td', {class: 'rank-cell'}, text('b', String(r.rank)), text('span', rr(r), 'sub'), hist(r)),
       el('td', null, text('div', r.name, 'protocol-name'), box('protocol-meta', text('span', r.tier, 'tier-chip ' + r.tier), text('span', (r.category || 'Unknown') + ' · ' + (r.chains?.[0] || 'Chain unavailable')))),
       el('td', {class: 'num', text: fmt(r.tvl_usd)}, text('span', pct(r.change_7d) + ' 7d', 'sub ' + ((r.change_7d || 0) < 0 ? 'neg' : 'pos'))),
       text('td', r.no_token_age_years == null ? 'Unknown' : r.no_token_age_years.toFixed(1) + ' years', 'num'),
       el('td', null, box('odds-track', el('i', {style: 'width:' + Math.max(0, Math.min(100, r.token_odds * 100)) + '%'})), text('span', Math.round(r.token_odds * 100) + '%', 'num sub')),
       text('td', fmt(r.if_launch_value_usd), 'num'),
       el('td', {class: 'num value-cell'}, text('b', fmt(r.implied_value_usd)), candle(r), el('span', {class: 'value-bar'}, el('i', {style: 'width:' + Math.max(2, r.implied_value_usd / max * 100) + '%'}))),
       el('td', null, text('span', vd(r), 'verdict ' + vd(r).toLowerCase()), text('span', fmt(r.farm?.net_per_hour) + '/h', 'sub num')),
       text('td', be(r), 'break-even')
     ));
   });
   const tvl = list.reduce((n, r) => n + r.tvl_usd, 0), implied = list.reduce((n, r) => n + r.implied_value_usd, 0);
   return el('section', {class: 'panel table-panel'}, box('table-scroll', el('table', null,
     text('caption', 'Select any row to inspect its model evidence and farm plan.', 'sub'),
     el('thead', null, el('tr', null, ['Rank', 'Protocol', 'TVL · 7d', 'No-token age', 'Token odds', 'If launch', 'Implied value · P10–P90', 'Your farm', 'Break-even'].map(t => el('th', {scope: 'col', text: t})))), body
   )), text('footer', 'Showing ' + list.length + ' of ' + R.length + ' · TVL ' + fmt(tvl) + ' · implied value ' + fmt(implied), 'table-footer'));
 }
 const route = path => history.replaceState(null, '', location.hash.replace(/^#\/[^?]*/, '#/' + path));
 function close() { S.selected = null; route('board'); draw(); }
 function open(slug) {
   const row = R.find(r => r.slug === slug);
   if (!row) return;
   S.selected = slug; route('p/' + slug);
   const previous = A.querySelector('.detail-view'), scroll = previous?.scrollTop || 0;
   const detail = window.createProtocolDetail(row, {el, fmt, data: D, rows: R, open, close, scenario: H.scenario, preview: H.preview, setScenario: H.setScenario, svg: H.svg, add: H.add});
   previous?.remove(); A.appendChild(detail); detail.scrollTop = scroll;
   detail.querySelector('.close').focus({preventScroll: true});
 }
 function draw() {
   const selected = S.selected, scroll = A.querySelector('.detail-view')?.scrollTop || 0;
   A.textContent = '';
   A.appendChild(box('shell', head(), H.hero(), H.kpis(), H.scenarioBar(), filters(), H.notRanked() || table(filtered())));
   A.setAttribute('aria-busy', 'false'); H.afterRender();
   if (selected) { open(selected); A.querySelector('.detail-view').scrollTop = scroll; }
 }
 draw();
 document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.selected) close(); });
})();
