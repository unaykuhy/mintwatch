(()=>{
 'use strict';
 const D=window.RADAR,A=document.getElementById('board');
 if (!D || !Array.isArray(D.rows)) {
   A.textContent='Board data is unavailable. Run the model to create data.js.';
   return;
 }
 const S={query:'',tier:'all',verdict:'all',page:location.hash.match(/^#\/(evidence|method)/)?.[1]||'board',sel:location.hash.match(/^#\/p\/([^?]+)/)?.[1]},R=D.rows;
 const U=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0});
 function el(tag,attrs,...kids) {
   const n=document.createElement(tag);
   Object.entries(attrs || {}).forEach(([k,v])=>{
     if (k === 'text') n.textContent=v;
     else if (k === 'class') n.className=v;
     else if (k.startsWith('on')) n.addEventListener(k.slice(2),v);
     else if (v != null) n.setAttribute(k,v);
   });
   kids.flat().forEach(c=>{ if (c != null) n.append(typeof c === 'string' ? document.createTextNode(c) :c); });
   return n;
 }
 const T=(tag,value,cls)=>el(tag,{text:value,class:cls});
 const B=(cls,...kids)=>el('div',{class:cls},...kids);
 function money(v) {
   if (v == null || !isFinite(v)) return 'n/a';
   const n=Math.abs(v),sign=v < 0 ? '-$' :'$';
   for (const [scale,unit,digits] of [[1e9,'B',2],[1e6,'M',2],[1e3,'K',1]]) {
     if (n >= scale) return sign + (n / scale).toFixed(digits) + unit;
   }
   return U.format(v);
 }
 const pct=v=>v == null || !isFinite(v) ? 'n/a' :(v > 0 ? '+' :'') + v.toFixed(1) + '%';
 const rr=r=>'#' + r.rank_range.join('–');
 const vd=r=>r.farm.verdict;
 function head() {
   return el('header',{class:'top'},
     B('brand',el('span',{class:'mark','aria-hidden':'true'}),T('span','TOKEN RADAR','bn')),
     B('tm',['Snapshot ' + D.as_of,R.length + ' ranked protocols','Listing age proxies launch timing'].map(t=>T('span',t)))
   );
 }
 const H=window.createBoardHero(D,{el,fmt:money,openDetail:open,render:draw,state:S});
 H.recompute();
 const F=window.createViews(D,{el,fmt:money,svg:H.svg,add:H.add,state:S,render:draw,scenario:H.scenario,radar:H.radar,clearLane:H.clearLane});
 const E=window.createEvidence(D,{el,fmt:money,svg:H.svg,add:H.add});
 function nav() {
  return B('tabs',...['board','evidence','method'].map(page=>el('button',{text:page[0].toUpperCase()+page.slice(1),'aria-pressed':S.page===page,onclick:()=>{S.sel=null;S.page=page;route(page);draw();}})));
 }
 function hist(r) {
   const bins=r.farm.rank_histogram;
   const max=Math.max(1,...bins.map(x=>x.count));
   return el('span',{class:'rs',title:'Bootstrap rank distribution'},bins.map(x=>el('i',{style:'height:' + Math.max(8,Math.round(x.count / max * 100)) + '%'})));
 }
 function candle(r) {
   const x=r.implied_range;
   return el('span',{class:'rc',title:'P10 to P90 range'},el('i',{class:'rw'}),el('i',{class:'rco'}),T('span',money(x.p10) + ' – ' + money(x.p90),'sub'));
 }
 function be(r) {
   const f=r.farm;
   if (f.break_even_capital_usd > 0 && f.break_even_capital_usd <= (f.scenario?.capital || 0)) return 'Pays above ' + money(f.break_even_capital_usd);
   return f.break_even_drop_share > 0 ? 'Needs ≥' + (f.break_even_drop_share * 100).toFixed(1) + '% drop' :'No break-even found';
 }
 function table(list) {
   const max=R[0].implied_value_usd,body=el('tbody');
   list.forEach(r=>{
     body.appendChild(el('tr',{tabindex:'0','data-tier':r.tier,'data-slug':r.slug,
       onmouseenter:()=>H.brush(r.slug),onmouseleave:()=>H.brush(null),onfocus:()=>H.brush(r.slug),onblur:()=>H.brush(null),
       onclick:()=>open(r.slug),onkeydown:e=>{ if (e.key === 'Enter') open(r.slug); }
     },
       el('td',{class:'rk'},T('b',String(r.rank)),T('span',rr(r),'sub'),hist(r)),
       el('td',null,T('div',r.name,'pn'),B('pm',T('span',r.tier,'tc ' + r.tier),T('span',(r.category || 'Unknown') + ' · ' + (r.chains?.[0] || 'Chain unavailable')))),
       el('td',{class:'num',text:money(r.tvl_usd)},T('span',pct(r.change_7d) + ' 7d','sub ' + ((r.change_7d || 0) < 0 ? 'neg' :'pos'))),
       T('td',r.no_token_age_years == null ? 'Unknown' :r.no_token_age_years.toFixed(1) + ' years','num'),
       el('td',null,B('ot',el('i',{style:'width:' + Math.max(0,Math.min(100,r.token_odds * 100)) + '%'})),T('span',Math.round(r.token_odds * 100) + '%','num sub')),
       T('td',money(r.if_launch_value_usd),'num'),
       el('td',{class:'num vl'},T('b',money(r.implied_value_usd)),candle(r),el('span',{class:'vb'},el('i',{style:'width:' + Math.max(2,r.implied_value_usd / max * 100) + '%'}))),
       el('td',null,T('span',vd(r),'verdict ' + vd(r).toLowerCase()),T('span',money(r.farm?.net_per_hour) + '/h','sub num')),
       T('td',be(r),'break-even')
     ));
   });
   const tvl=list.reduce((n,r)=>n + r.tvl_usd,0),implied=list.reduce((n,r)=>n + r.implied_value_usd,0);
   return el('section',{class:'panel table-panel'},B('table-scroll',el('table',null,
     T('caption','Select any row to inspect its model evidence and farm plan.','sub'),
     el('thead',null,el('tr',null,['Rank','Protocol','TVL · 7d','No-token age','Token odds','If launch','Implied value · P10–P90','Your farm','Break-even'].map((t,i)=>el('th',{scope:'col',text:t},F.active()&&[2,4,6,7].includes(i)?F.hist({2:0,4:1,6:2,7:3}[i],list):null)))),body
   )),T('footer','Showing ' + list.length + ' of ' + R.length + ' · TVL ' + money(tvl) + ' · implied value ' + money(implied),'tf'));
 }
 const route=path=>history.replaceState(null,'',location.hash.replace(/^#\/[^?]*/,'#/' + path));
 function close() { S.sel=null; route('board'); draw(); }
 function open(slug) {
   const row=R.find(r=>r.slug === slug);
   if (!row) return;
   S.sel=slug; route('p/' + slug);
   const prev=A.querySelector('.detail-view'),scroll=prev?.scrollTop || 0;
   const detail=window.createProtocolDetail(row,{el,fmt:money,data:D,rows:R,open,close,scenario:H.scenario,preview:H.preview,setScenario:H.setScenario,svg:H.svg,add:H.add});
   prev?.remove(); A.appendChild(detail); detail.scrollTop=scroll;
   detail.querySelector('.dn').appendChild(nav());
   detail.querySelector('.close').focus({preventScroll:true});
 }
 function draw() {
   const sel=S.sel,scroll=A.querySelector('.detail-view')?.scrollTop || 0;
   A.textContent='';
   const list=F.list(),active=F.active(),shell=B('shell',head(),nav());
   if(S.page==='board') {
    shell.append(...(active?[]:[H.hero(),H.kpis()]),H.scenarioBar(),F.controls());
    if(active&&!F.excluded())shell.appendChild(F.summary(list));
    const omitted=F.excluded()?D.universe.filter(p=>!['watchlist','early','off-list'].includes(p.lane)):null;
    shell.appendChild(omitted?el('section',{class:'panel nr'},T('h2','Not ranked · '+omitted.length+' protocols'),el('table',null,el('tbody',null,omitted.map(p=>el('tr',null,T('td',p.name),T('td',p.lane),T('td',p.reason)))))):H.notRanked()||table(list));
   } else shell.appendChild(S.page==='evidence'?E.evidence():E.method());
   A.appendChild(shell);
   shell.querySelectorAll('.kpi-tile').forEach(tile=>tile.appendChild(el('button',{class:'text-button',text:'Open evidence →',onclick:()=>{S.page='evidence';route('evidence');draw();}})));
   A.setAttribute('aria-busy','false'); H.afterRender(); if(S.page!=='board')route(S.page);
   if (sel) { open(sel); A.querySelector('.detail-view').scrollTop=scroll; }
 }
 draw();
 document.addEventListener('keydown',e=>{ if (e.key === 'Escape' && S.sel) close(); });
})();
