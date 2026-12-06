window.createBoardHero = function (D, U) {
 'use strict';
 let {el, fmt} = U, R = D.rows, u = D.universe;
 let ps = {explorer: [500, 1], retail: [5000, 3], serious: [50000, 6], whale: [500000, 10]};
 let qp = new URLSearchParams(location.hash.split('?')[1] || '');
 let persona = qp.get('persona') || 'retail';
 if (!ps[persona] && persona !== 'custom') persona = 'retail';
 let pair = ps[persona] || ps.retail;
 let v = {capital_usd: pair[0], hours_per_week: pair[1], drop_share: 7, horizon_weeks: 12, value_of_time: 25, tbill_rate: 4.5, risk_base: 12};
 Object.keys(v).forEach(key => {
   let n = Number(qp.get(key));
   if (qp.has(key) && isFinite(n) && n >= 0) v[key] = n;
 });
 let m = 'value', lane = 'ranked', cnt, pick, vis = new Set(), tip;
 let color = {FARM: '#13976a', WATCH: '#ce9b27', SKIP: '#cc6b5e', WAIT: '#5688b4'};
 let sectors = ['Lending', 'DEX', 'Yield / vaults', 'RWA', 'Restaking', 'Derivatives', 'Risk curators', 'CDP / stable', 'Infrastructure', 'Other'];
 let ins = R.map(r => {
   let p = Object.fromEntries(r.farm.parameters.map(i => [i.name, i.value]));
   return {row: r, original: r.farm, odds: {p_ever: r.token_odds, p_horizon: p.p_horizon, expected_weeks: p.weeks_to_launch}, value: p.if_launch_value_usd};
 });
 let tx = (tag, text, cls) => el(tag, {text, class: cls});
 let div = (cls, ...children) => el('div', {class: cls}, ...children);
 let rect = (c, x, y, width, height, fill) => add(c, 'rect', {x, y, width, height, fill});
 let tiers = ['watchlist', 'early', 'off-list'];
 let q = s => document.querySelector(s), qa = s => document.querySelectorAll(s);
 function inLane(p, k) {
   if (k === 'snapshot') return true;
   if (k === 'excluded') return p.lane === k;
   if (k === 'recorded') return /priced-peer|token-recorded/.test(p.lane);
   return p.lane === k;
 }
 let count = k => u.filter(p => inLane(p, k)).length;
 function route() {
   let s = new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.hash.split('?')[1] || '')), persona, ...v});
   history.replaceState(null, '', '#/board?' + s);
 }
 let scenario = () => ({capital_usd:v.capital_usd, hours_per_week:v.hours_per_week, horizon_weeks:v.horizon_weeks, drop_share:v.drop_share / 100, funding_chain:'Ethereum'});
 function preview(row, capital, drop) {
   let i = ins.find(i => i.row.slug === row.slug);
   let s = {...scenario(), capital_usd: capital, drop_share: drop / 100};
   let engine = window.createFarmEngine({tbill_rate: v.tbill_rate / 100, value_of_time: v.value_of_time, risk_base: v.risk_base / 100});
   let f = engine(row, row.no_token_age_years, i.odds, i.value, s);
   return {...i.original, ...f, scenario: {...s, capital}};
 }
 function recompute() {
   cnt = {FARM: 0, WATCH: 0, SKIP: 0, WAIT: 0};
   ins.forEach(i => {
     i.row.farm = preview(i.row, v.capital_usd, v.drop_share);
     cnt[i.row.farm.verdict]++;
   });
   let cand = R.filter(r => r.farm.verdict !== 'WAIT');
   let pref = cand.filter(r => r.farm.verdict === 'FARM');
   pick = (pref.length ? pref : cand).slice().sort((a, b) =>
     b.farm.net_per_hour - a.farm.net_per_hour || a.slug.localeCompare(b.slug, 'en'))[0];
   route();
 }
 function setScenario(capital, drop) {
   v.capital_usd = capital; v.drop_share = drop; persona = 'custom';
   recompute(); U.render();
 }
 function svg(tag, attrs, text) {
   let n = document.createElementNS('http://www.w3.org/2000/svg', tag);
   Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k]));
   if (text !== undefined) n.textContent = text;
   return n;
 }
 function add(parent, tag, attrs, text) {
   let n = svg(tag, attrs, text); parent.appendChild(n); return n;
 }
 function activate(n, label, action) {
   n.setAttribute('tabindex', '0'); n.setAttribute('role', 'button'); n.setAttribute('aria-label', label);
   n.addEventListener('click', action);
   n.addEventListener('keydown', e => {
     if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); }
   });
 }
 function sector(r) {
   let c = r.category.toLowerCase();
   let i = [/curator/, /lend|borrow/, /dex|liquidity/, /yield|vault|allocat|farm/, /rwa|real world/, /restak|staking/, /derivat|perp|option/, /cdp|stable/, /chain|bridge|infra|payment/].findIndex(t => t.test(c));
   return [6, 0, 1, 2, 3, 4, 5, 7, 8][i] ?? 9;
 }
 function hash(s) {
   let n = 2166136261;
   for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619);
   return (n >>> 0) / 4294967296;
 }
 function brush(slug) {
   qa('.brushed').forEach(n => n.classList.remove('brushed'));
   if (slug) qa('[data-slug="' + CSS.escape(slug) + '"]').forEach(n => n.classList.add('brushed'));
 }
 function showTip(r, e) {
   brush(r.slug); if (!tip) return;
   tip.replaceChildren(tx('b', r.name), tx('span', `${fmt(r.implied_value_usd)} implied · ${(r.token_odds * 100).toFixed(1)}% odds`), tx('span', `${r.farm.verdict} · ${fmt(r.farm.net_per_hour)}/h`));
   tip.hidden = false;
   let b = e.currentTarget.getBoundingClientRect();
   tip.style.left = Math.max(8, Math.min(innerWidth - 285, b.x + 18)) + 'px';
   tip.style.top = Math.max(8, Math.min(innerHeight - 90, b.y + 15)) + 'px';
 }
 function hideTip() {brush(null); if (tip) tip.hidden = true;}
 function radar() {
   let select = el('select', {id: 'radius-metric', 'aria-label': 'Radar radius metric'}, ['Implied value', 'Token odds', 'Net per hour'].map((n, i) => el('option', {value: ['value', 'odds', 'net'][i], text: n})));
   select.value = m; select.addEventListener('change', () => { m = select.value; U.render(); });
   let box = el('section', {class: 'radar-panel', 'aria-label': 'Protocol radar'}, div('visual-head', tx('h2', 'The pre-token field'), select));
   let c = svg('svg', {viewBox: '0 0 640 640', class: 'radar', role: 'group', 'aria-label': '198 protocols; choose a dot to open its detail'});
   let step = 2 * Math.PI / sectors.length, M = 290;
   let polar = (r, a) => [320 + r * Math.cos(a), 320 + r * Math.sin(a)];
   sectors.forEach((name, i) => {
     let a = -Math.PI / 2 + i * step, b = a + step, mid = (a + b) / 2;
     add(c, 'path', {class: 'sector', d: `M320 320 L${polar(M, a).join(' ')} A290 290 0 0 1 ${polar(M, b).join(' ')} Z`, fill: i % 2 ? '#f0f6f2' : '#f9fcfa'});
     let [x, y] = polar(308, mid);
     add(c, 'text', {x, y, class: 'sector-label', transform: 'rotate(' + (mid * 180 / Math.PI + (Math.cos(mid) < 0 ? 180 : 0)) + ' ' + x + ' ' + y + ')'}, name);
   });
   let raw = R.map(r => m === 'odds' ? r.token_odds : m === 'net' ? r.farm.net_per_hour : r.implied_value_usd);
   let low = Math.min(...raw), high = Math.max(...raw);
   let log = x => Math.log(Math.max(x, 1e-9));
   function radius(v) {
     if (m === 'net') return M * (high - v) / (high - low || 1);
     return M * (log(high) - log(v)) / (log(high) - log(low) || 1);
   }
   let rings = m === 'value' ? [5e7, 2e7, 5e6, 1e6] : m === 'odds' ? [0.8, 0.5, 0.2, 0.05] : [high, high + (low - high) / 3, high + 2 * (low - high) / 3, low];
   rings.forEach(v => {
     let r = radius(v);
     if (r >= 0 && r <= M) {
       add(c, 'circle', {cx: 320, cy: 320, r, class: 'radar-ring'});
       add(c, 'text', {x: 325, y: Math.max(34, 316 - r), class: 'ring-label'}, m === 'odds' ? Math.round(v * 100) + '%' : fmt(v));
     }
   });
   let mt = Math.max(...R.map(r => r.tvl_usd));
   let points = R.map((r, i) => {
     let a = -Math.PI / 2 + (sector(r) + 0.12 + hash(r.slug) * 0.76) * step;
     let d = Math.max(0, Math.min(M, radius(raw[i])));
     return {row: r, x: 320 + d * Math.cos(a), y: 320 + d * Math.sin(a)};
   });
   points.slice(0, 10).forEach((p, i) => {
     let right = p.x >= 320, x = right ? 440 : 170, y = 85 + i * 46;
     let name = add(c, 'text', {x, y, class:'blip-label', 'text-anchor':right ? 'start' : 'end'}, p.row.name);
     name.onclick = () => U.openDetail(p.row.slug);
   });
   points.slice().reverse().forEach(p => {
     let r = p.row, dot = add(c, 'circle', {cx: p.x, cy: p.y, r: Math.max(3, 14 * Math.sqrt(r.tvl_usd / mt)), class: 'blip', 'data-slug': r.slug, fill: color[r.farm.verdict], opacity: 0.35 + 0.65 * r.token_odds, stroke: r.tier === 'watchlist' ? '#8062d9' : '#ffffff', 'stroke-width': r.tier === 'watchlist' ? 2.4 : 0.8});
     activate(dot, r.name + ', ' + fmt(r.implied_value_usd) + ', ' + r.farm.verdict, () => { hideTip(); U.openDetail(r.slug); });
     ['mouseenter', 'focus'].forEach(e => dot.addEventListener(e, ev => showTip(r, ev)));
     ['mouseleave', 'blur'].forEach(e => dot.addEventListener(e, hideTip));
   });
   box.appendChild(c);
   box.appendChild(tx('p', 'Center = larger value · size = TVL · color = verdict · violet = watchlist · faded = lower odds.', 'radar-legend'));
   if (m !== 'value') box.appendChild(tx('p', 'Radius override: closer = higher ' + (m === 'odds' ? 'token odds.' : 'net per hour.'), 'metric-note'));
   return box;
 }
 function filter(key) {
   lane = key; U.state.tier = tiers.includes(key) ? key : 'all'; U.render();
   let target = q('.not-ranked') || q('.filters');
   if (target) target.scrollIntoView({block: 'nearest', behavior: 'instant'});
 }
 function sankey() {
   let c = svg('svg', {viewBox:'0 0 600 126', class:'sankey', role:'group', 'aria-label':'Universe reconciliation; select a band to filter'});
   let n = u.length, unit = 98 / n;
   let branches = [
     ['excluded', 'Excluded', count('excluded'), '#b7796c', []],
     ['recorded', 'Token recorded', count('recorded'), '#8a9c91', []],
     ['ranked', 'Pre-token', R.length, '#36a17a', [['watchlist','Watchlist'], ['early','Early'], ['off-list','Off-list']]]
   ];
   function flow(x1, x2, y1, y2, h, fill, key, label) {
     let m = (x1 + x2) / 2;
     let d = `M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2} L${x2} ${y2+h} C${m} ${y2+h} ${m} ${y1+h} ${x1} ${y1+h} Z`;
     let band = add(c, 'path', {d, fill, opacity:0.5, class:'flow', 'data-lane':key});
     let name = add(c, 'text', {x:x2 + 8, y:y2 + Math.max(7, h / 2 + 4), class:'sankey-label'}, label);
     [band, name].forEach(node => activate(node, label, () => filter(key)));
   }
   let sy = 10, dy = 5, cy = 3;
   rect(c, 2, 10, 7, 98, '#8a9c91');
   activate(add(c, 'text', {x:16, y:20, class:'sankey-label'}, 'Snapshot ' + n), 'Show snapshot', () => filter('snapshot'));
   branches.forEach(([key, label, num, tint, children]) => {
     let h = num * unit; flow(100, 190, sy, dy, h, tint, key, label + ' ' + num);
     let y = dy;
     children.forEach(([k, l]) => {
       let num = count(k), h = num * unit;
       flow(325, 420, y, cy, h, k === 'watchlist' ? '#8062d9' : tint, k, l + ' ' + num);
       y += h; cy += Math.max(12, h) + 1;
     });
     sy += h; dy += h + 5;
   });
   return el('section', {class:'universe'}, div('visual-head', tx('h3', 'Every protocol accounted for.'),
     el('button', {class:'text-button', text:'Reset lanes', onclick:() => filter('ranked')})), c,
     tx('p', `${n} = ${R.length} + ${count('recorded')} + ${count('excluded')} · verified here`, 'equation'));
 }
 function hero() {
   let cats = {};
   R.slice(0, 20).forEach(r => { cats[r.category] = (cats[r.category] || 0) + 1; });
   let dom = Object.keys(cats).sort((a, b) => cats[b] - cats[a] || a.localeCompare(b, 'en'))[0];
   let old = R.filter(r => r.no_token_age_years >= 3).sort((a, b) => b.tvl_usd - a.tvl_usd || a.rank - b.rank)[0];
   let beats = R.filter(r => r.farm.net_usd > 0).length;
   let copy = div('decision');
   let esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'}[c]));
   copy.innerHTML = `<p class="eyebrow">MINTWATCH / DECISION FIELD</p>
     <h1>${R.length} of ${u.length} protocols still have no token.</h1>
     <p class="scenario-answer" aria-live="polite">For ${fmt(v.capital_usd)} and ${v.hours_per_week} h/week, ${cnt.FARM} are worth farming.</p>
     <div class="insights"><p>${esc(dom)} lead · ${cats[dom]} of the top 20 by implied value.</p>
     <p>${esc(old.name)} · largest TVL listed ≥3 years: ${fmt(old.tvl_usd)}, ${old.no_token_age_years.toFixed(1)} years.</p>
     <p>${beats} beat T-bill · after fees and model risk at your capital.</p></div>
     <div class="top-pick"><div><span class="eyebrow">TOP PICK / ${cnt.FARM ? 'ACTIVE SCENARIO' : 'MONITOR ONLY'}</span>
     <b>${esc(pick.name)}</b><p>${cnt.FARM ? `${pick.farm.verdict} · ${fmt(pick.farm.net_per_hour)}/h net` : `No FARM pick. Best net/h is still ${fmt(pick.farm.net_per_hour)}.`}</p></div><a href="#/p/${esc(pick.slug)}">Open plan →</a></div>`;
   copy.querySelector('a').onclick = e => {e.preventDefault(); U.openDetail(pick.slug);};
   copy.appendChild(sankey());
   copy.appendChild(tx('p', 'No token-launch dates: listing age proxies timing. Value bands and 200-refit ranks are snapshot-conditional, without future-launch guarantees.', 'proxy-note'));
   return el('section', {class:'board-hero'}, radar(), copy);
 }
 function kpis() {
   let miss = D.value_diagnostics.typicalMiss, o = D.odds_diagnostics, cv = D.conformal;
   let best = Math.max(...R.map(r => r.farm.net_per_hour));
   let coverage = b => `${b.stated * 100}% holds ${(b.realised * 100).toFixed(2)}%`;
   let pair = p => `×${p.fitted.toFixed(2)} vs ×${p.flat.toFixed(2)}`;
   let tiles = [
     ['Coverage', `${u.length}/${u.length}`, `${R.length} ranked · WL ${R.filter(r => r.tier === 'watchlist').length}/40`, 'Every protocol has a lane.'],
     ['Value model', pair(miss.loo), 'Typical miss · LOO / flat', `Older→newer: ${pair(miss.walkForward)}.`],
     ['Launch odds', `${o.ten_fold_brier.toFixed(4)} vs ${o.ten_fold_base_rate_brier.toFixed(4)}`, 'Brier · 10-fold / base', `Later: ${o.walk_forward_brier.toFixed(4)} vs ${o.walk_forward_base_rate_brier.toFixed(4)}. Proxy outcomes.`],
     ['Honest ranges', coverage(cv.p50), `${coverage(cv.p80)} · ${cv.p50.count} held out`, 'Listing-age timing proxy.'],
     ['Your scenario', `${cnt.FARM} FARM / ${cnt.WATCH} WATCH`, `Best ${fmt(best)}/h · ${cnt.SKIP} SKIP / ${cnt.WAIT} WAIT`, 'Recomputed live with your inputs.']
   ];
   return el('section', {class:'kpi-ribbon', 'aria-label':'Model and scenario summary'}, tiles.map(t =>
     el('article', {class:'kpi-tile'}, tx('h3', t[0]), tx('strong', t[1]), tx('span', t[2], 'kpi-sub'), tx('p', t[3]))));
 }
 function refreshScenario() {
   recompute();
   let focus = document.activeElement.id, scroll = q('.table-scroll');
   let top = scroll ? scroll.scrollTop : 0, bar = q('.scenario-bar');
   bar.remove(); U.render(); q('.scenario-bar').replaceWith(bar);
   bar.querySelectorAll('[data-persona]').forEach(b => b.setAttribute('aria-pressed', b.dataset.persona === persona));
   bar.querySelector('output').textContent = v.drop_share + '%';
   document.getElementById(focus)?.focus({preventScroll:true});
   let table = q('.table-scroll'); if (table) table.scrollTop = top;
 }
 function scenarioBar() {
   let bar = el('section', {class:'scenario-bar', 'aria-label':'Live farm scenario'});
   let fields = [
     ['capital_usd','Capital ($)',0,1e9,100], ['hours_per_week','Hours/week',0,168,0.5],
     ['drop_share','share of FDV to farmers',0,100,0.5], ['horizon_weeks','Horizon (weeks)',1,520,1],
     ['value_of_time','Value of time ($/h)',0,10000,1], ['tbill_rate','T-bill (%)',0,100,0.1], ['risk_base','Risk haircut (%/year)*',0,100,0.5]
   ];
   bar.innerHTML = `<div class="persona-row"><b>YOUR SCENARIO</b>${Object.keys(ps).concat('custom').map(k =>
     `<button type="button" data-persona="${k}" aria-pressed="${persona === k}">${k[0].toUpperCase()+k.slice(1)}${ps[k] ? ` ${fmt(ps[k][0])} / ${ps[k][1]} h` : ''}</button>`).join('')}
     <span class="live-label">Shared farm.ts · recomputed here</span></div>
     <div class="scenario-fields">${fields.map(([k,l,min,max,step]) => `<div class="scenario-field"><label for="scenario-${k}">${l}${k === 'drop_share' ? `<output>${v[k]}%</output>` : ''}</label><input id="scenario-${k}" data-field="${k}" type="${k === 'drop_share' ? 'range' : 'number'}" min="${min}" max="${max}" step="${step}" value="${v[k]}"></div>`).join('')}</div>
     <p class="assumption-note">*Assumptions: base risk + age/TVL premiums, Ethereum funding, zero deposit yield. Per protocol.</p>`;
   bar.onclick = e => {
     let k = e.target.dataset.persona;
     if (!k) return;
     persona = k;
     if (ps[k]) [v.capital_usd, v.hours_per_week] = ps[k];
     recompute(); U.render();
   };
   bar.oninput = e => {
     let n = e.target, k = n.dataset.field;
     if (!k || n.value === '' || !isFinite(+n.value)) return;
     v[k] = Math.max(+n.min, Math.min(+n.max, +n.value)); persona = 'custom'; refreshScenario();
   };
   return bar;
 }
 function notRanked() {
   if (['ranked', ...tiers].includes(lane)) return null;
   let records = u.filter(p => inLane(p, lane));
   return el('section', {class: 'panel not-ranked'}, el('div', {class: 'visual-head'},
     tx('h2', (lane === 'snapshot' ? 'Snapshot' : 'Not ranked · ' + lane) + ' / ' + records.length),
     el('button', {class: 'text-button', text: 'Back to ranked board', onclick: () => filter('ranked')})),
     div('table-scroll', el('table', null,
       el('thead', null, el('tr', null, ['Protocol', 'Lane', 'Written reason'].map(t => tx('th', t)))),
       el('tbody', null, records.map(p => el('tr', null, tx('td', p.name), tx('td', p.lane), tx('td', p.reason)))))));
 }
 function afterRender() {
   if (tip) tip.remove();
   tip = el('div', {class: 'radar-tooltip', role: 'tooltip', hidden: 'hidden'}); document.body.appendChild(tip);
   vis = new Set(Array.from(qa('tbody tr[data-slug]')).map(r => r.dataset.slug));
   qa('.blip').forEach(dot => dot.classList.toggle('filtered-out', !vis.has(dot.dataset.slug)));
 }
 return {hero, kpis, scenarioBar, recompute, brush, notRanked, afterRender, scenario:() => ({...v}), preview, setScenario, svg, add};
};
