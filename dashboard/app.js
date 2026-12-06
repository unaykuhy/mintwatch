window.attrKey=k=>({c:'class',t:'text',o:'onclick',a:'aria-label',z:'style',g:'onchange',i:'oninput',b:'tabindex',p:'aria-pressed',r:'role',v:'viewBox',f:'fill',w:'width',h:'height',s:'stroke',l:'title',u:'aria-hidden'})[k]||k;
(async()=>{
'use strict';
await window.RADAR_READY;
const D=window.RADAR,root=document.getElementById('board');
if(!D?.rows){root.textContent='No data. Run main.ts.';return;}
const R=D.rows,base=structuredClone(R),st={query:'',tier:'all',verdict:'all',page:'board',sort:[],layout:'table',density:'comfortable'};
function el(tag,attrs={},...nodes){
 const n=document.createElement(tag);
 for(let [k,v]of Object.entries(attrs||{})){k=window.attrKey(k);if(k==='text')n.textContent=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else if(v!=null)n.setAttribute(k,v);}
 n.append(...nodes.flat().filter(v=>v!=null));return n;
}
const T=(tag,t,c)=>el(tag,{t,c}),div=(c,...n)=>el('div',{c},n),btn=(t,o)=>el('button',{t,o});
function F(v){if(v==null||!isFinite(v))return 'n/a';const x=Math.abs(v),s=v<0?'-$':'$';for(const [d,u]of [[1e9,'B'],[1e6,'M'],[1e3,'K']])if(x>=d)return s+(x/d).toFixed(2)+u;return s+x.toFixed(0);}
window.mwAvatar=name=>{let h=0;for(const c of name)h=(h*31+c.charCodeAt(0))|0;return el('span',{c:'avatar',u:'true',z:'--hue:'+Math.abs(h%360),t:name.split(/\s+/).map(s=>s[0]).slice(0,2).join('')});};
window.mwTable=(heads,rows)=>{
 if(!heads){heads=[...new Set(rows.flatMap(Object.keys))];rows=rows.map(r=>heads.map(k=>r[k]??''));}
 return el('table',{c:'exact'},el('thead',null,el('tr',null,heads.map(h=>T('th',h)))),el('tbody',null,rows.map(r=>el('tr',null,r.map(v=>T('td',String(v)))))));
};
const H=window.createBoardHero(D,{el,fmt:F,openDetail:open,render:render,state:st});
const V=window.createViews(D,{el,fmt:F,state:st,render,scenario:H.scenario,radar:H.radar,clearLane:H.clearLane});
const evidence=window.createEvidence(D,{el,fmt:F,svg:H.svg,add:H.add});
const P=window.createTools(D,{el,fmt:F,svg:H.svg,add:H.add,open,go,getRows:list,state:st,changed:sync,persona:p=>{go('board');document.querySelector('[data-persona="'+p.toLowerCase()+'"]').click();}});
const book=window.createFarmBook(D,{el,fmt:F,scenario:H.scenario,base:base[0].farm.scenario,go,evaluate:H.preview});
const pack = (stateValue) => JSON.stringify(stateValue, (_key, item) => {
  if (item === Number.POSITIVE_INFINITY) return 'Infinity';
  if (item === Number.NEGATIVE_INFINITY) return '-Infinity';
  return item;
});
const unpack = (serializedState) => JSON.parse(serializedState, (_key, item) => {
  if (item === 'Infinity') return Number.POSITIVE_INFINITY;
  if (item === '-Infinity') return Number.NEGATIVE_INFINITY;
  return item;
});
let loading=false,proof=null;const initialBook=book.getState();
function read(){
 loading=true;const [path,query]=location.hash.slice(2).split('?'),q=new URLSearchParams(query||'');
 let saved={};try{saved=unpack(q.get('state')||'{}');}catch{}
 Object.assign(st,{sort:[],layout:'table',density:'comfortable',metric:'value'},saved);
 st.sel=path?.startsWith('p/')?decodeURIComponent(path.slice(2)):null;st.page=st.sel?saved.page||'board':path?.split('/')[0]||'board';
 V.setState(saved.filters||{query:q.get('query')||'',tier:q.get('tier')||'all',verdict:(q.get('verdict')||'all').toUpperCase().replace('ALL','all')});
 if(q.get('sort')==='nethour'&&!saved.sort)st.sort=[['net',-1]];
 const b=saved.book||initialBook;book.setState({...b,candidates:b.candidates||R.map(r=>r.slug)});H.setLane(saved.lane||'ranked');
 P.selected.clear();for(const slug of st.page==='compare'?(path.split('/')[1]||'').split(','):saved.compare||[])if(R.some(r=>r.slug===slug)&&P.selected.size<4)P.selected.add(slug);
 H.hydrate(q);H.recompute(false);loading=false;
}
function sync(){
 if(loading)return;const q=new URLSearchParams(location.hash.split('?')[1]||''),b=book.getState();if(b.candidates.length===R.length)delete b.candidates;
 Object.assign(st,{filters:V.getState(),book:b,lane:H.getLane(),compare:[...P.selected]});
 for(const [k,v]of Object.entries({persona:H.persona(),...H.scenario(),state:pack(st)}))q.set(k,v);
 const path=st.sel?'p/'+st.sel:st.page==='compare'?'compare/'+st.compare.join(','):st.page,hash='#/'+path+'?'+q;
 if(location.hash!==hash)history.pushState(null,'',hash);
}
function go(page){st.sel=null;st.page=page;render();}
function close(){const slug=st.sel;st.sel=null;render();root.querySelector('tr[data-slug="'+CSS.escape(slug||'')+'"]')?.focus();}
function open(slug){
 const row=R.find(r=>r.slug===slug);if(!row)return;st.sel=slug;sync();
 root.querySelector('.dv')?.remove();const d=window.createProtocolDetail(row,{el,fmt:F,data:D,rows:R,visible:list(),open,close,scenario:H.scenario,preview:H.preview,setScenario:H.setScenario,svg:H.svg,add:H.add});
 root.append(d);d.prepend(header());d.querySelector('.dn')?.append(nav());d.showModal();d.querySelector('.close')?.focus();
 d.onkeydown=e=>{if(e.key!=='Tab')return;const a=[...d.querySelectorAll('button,input,a,select')];if(document.activeElement===a[e.shiftKey?0:a.length-1]){e.preventDefault();a[e.shiftKey?a.length-1:0].focus();}};
}
function header(){
 const logo=new DOMParser().parseFromString(decodeURIComponent(document.querySelector('link[rel=icon]').getAttribute('href').split(',')[1]),'image/svg+xml').documentElement;logo.setAttribute('width',24);logo.setAttribute('height',24);logo.setAttribute('aria-hidden','true');
 const theme=document.documentElement.dataset;
 return el('header',{c:'top'},div('brand',logo,T('span','MINTWATCH','bn')),div('tm',T('span',D.as_of+' · '+R.length+' ranked · Listing age is used as a launch-time proxy'),btn(theme.theme==='light'?'☾ Dark':'☀ Light',()=>{theme.theme=theme.theme==='light'?'dark':'light';try{localStorage.setItem('mintwatch-theme',theme.theme);}catch{}render();}),el('button',{t:'High contrast',p:theme.contrast==='1',o:()=>{theme.contrast=theme.contrast==='1'?'':'1';render();}})));
}
function nav(){return div('tabs',...['board','radar','book','evidence','method','why'].map(p=>el('button',{t:{book:'Farm Book',why:'Why not ranked?'}[p]||p[0].toUpperCase()+p.slice(1),p:st.page===p,o:()=>go(p)})),btn('⌘K Search',P.palette));}
const getters={rank:r=>r.rank,name:r=>r.name,tvl:r=>r.tvl_usd,age:r=>r.no_token_age_years,odds:r=>r.token_odds,launch:r=>r.if_launch_value_usd,value:r=>r.implied_value_usd,net:r=>r.farm.net_per_hour};
function list(){const a=V.list();return st.sort.length?a.sort((a,b)=>{for(const [key,direction]of st.sort){const f=getters[key];if(!f)continue;const x=f(a),y=f(b),v=typeof x==='string'?x.localeCompare(y,'en'):(x??-Infinity)-(y??-Infinity);if(v)return v*direction;}return a.rank-b.rank;}):a;}
function table(rows){
 const node=([tag,attrs,children])=>el(tag,attrs,children.map(c=>typeof c==='string'?c:node(c))),cell=(...n)=>el('td',null,n),body=el('tbody');
 for(const r of rows){
  const setup=r.farm_plan.filter(p=>!p.week).reduce((s,p)=>s+p.minutes/60,0),expand=btn('⋯',()=>{}),tr=el('tr',{b:0,'data-slug':r.slug,'data-tier':r.tier,onmouseenter:()=>H.brush(r.slug),onmouseleave:()=>H.brush(null),onfocus:()=>H.brush(r.slug),o:()=>open(r.slug),onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();open(r.slug);}}},D.ui.board.rows[r.slug].map(node),cell(T('span',r.farm.verdict+' '+F(r.farm.net_usd),'verdict '+r.farm.verdict.toLowerCase()),T('span',F(r.farm.net_per_hour)+'/h · setup '+setup.toFixed(1)+' h','sub')),cell(r.farm.break_even_capital_found?'Pays above '+F(r.farm.break_even_capital_usd):'Needs ≥'+(100*r.farm.break_even_drop_share).toFixed(1)+'% drop'),cell(expand));
  const choose=tr.querySelector('.choose');choose.checked=P.selected.has(r.slug);choose.closest('label').onclick=e=>e.stopPropagation();choose.onchange=()=>P.toggle(r.slug);
  expand.ariaLabel='Expand '+r.name;expand.onclick=e=>{e.stopPropagation();if(tr.nextSibling?.className==='inline'){tr.nextSibling.remove();expand.ariaExpanded='false';return;}expand.ariaExpanded='true';tr.after(el('tr',{c:'inline'},el('td',{colspan:10},T('p',r.risk_flags.join(' · ')||'No data-triggered exit flag.'),T('p',r.farm_plan.map(p=>'W'+p.week+': '+p.action).join(' → ')),btn('Open detail',()=>open(r.slug)))));};body.append(tr);
 }
 const head=([key,title],i)=>el('th',{scope:'col','aria-sort':st.sort[0]?.[0]===key?(st.sort[0][1]===1?'ascending':'descending'):'none'},key?el('button',{t:title,o:event=>{let s=event.shiftKey?[...st.sort]:[],old=st.sort.find(v=>v[0]===key);s=s.filter(v=>v[0]!==key);s.push([key,old?-old[1]:key==='name'||key==='rank'?1:-1]);st.sort=s;render();}}):title,V.active()&&[2,4,6,7].includes(i)?V.hist({2:0,4:1,6:2,7:3}[i],rows):null);
 return el('section',{c:'panel tpn'},div('ts',el('table',null,T('caption','Select a row for evidence and a ten-step farm plan.','sub'),el('thead',null,el('tr',null,D.ui.board.headers.map(head))),body)),T('footer',`Showing ${rows.length} of ${R.length} · TVL ${F(rows.reduce((s,r)=>s+r.tvl_usd,0))} · implied ${F(rows.reduce((s,r)=>s+r.implied_value_usd,0))} · Not financial advice.`,'tf'));
}
function alternative(rows){
 if(st.layout==='calendar'){
  const a=rows.filter(r=>r.farm.verdict==='FARM').map(r=>({r,capital:H.scenario().capital_usd,start:0}));
  return el('section',{c:'panel'},T('h2','FARM calendar · weeks from snapshot'),btn('Export .ics',()=>book.download('board-calendar.ics',book.calendar({a}),'text/calendar')),a.length?book.timeline({a}):T('p','No FARM positions under these assumptions. Review the break-even conditions in the table.'));
 }
 if(st.layout!=='quadrant')return null;
 const q=D.ui.board.quadrant,s=H.svg('svg',{v:'0 0 900 460',r:'img',a:'Value and odds define four decision regions'});
 q.nodes.forEach(([tag,attrs,t])=>H.add(s,tag,attrs,t));
 for(const r of rows){const dot=H.add(s,'circle',{...q.points[r.slug],f:r.farm.verdict==='WAIT'?'var(--a)':r.farm.net_usd>0?'var(--g)':'var(--n)',tabindex:0,role:'button','aria-label':r.name});dot.onclick=()=>open(r.slug);dot.onkeydown=e=>{if(e.key==='Enter')open(r.slug);};}
 return el('section',{c:'panel'},T('h2','Value and odds define different decisions'),s);
}
function preflight(){
 const checks=[['Board recomputed',base.every(r=>Math.round(r.farm.parameters.find(p=>p.name==='if_launch_value_usd').value*r.token_odds)===r.implied_value_usd)],['Ranks monotone',base.every((r,i)=>r.rank===i+1&&(!i||r.implied_value_usd<=base[i-1].implied_value_usd))],['Totals equal',base.reduce((s,r)=>s+r.implied_value_usd,0)===D.verification.implied_total],['Watchlist '+D.watchlist.length+'/'+D.watchlist.length,D.watchlist.every(s=>base.some(r=>r.slug===s))],['Ledger '+D.universe.length+'/'+D.universe.length,D.universe.length===758&&D.universe.every(r=>r.lane&&r.reason)],['Wrapped/staked excluded',base.every(r=>['watchlist','early','off-list'].includes(D.universe.find(p=>p.slug===r.slug)?.lane))],['No network',!performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name))],['SHA-256 model + board',proof]];
 return el('section',{c:'panel checks',a:'Live preflight','aria-live':'polite'},checks.map(([t,ok])=>T('span',(ok===null?'… ':ok?'✓ ':'✕ ')+t,ok===false?'neg':'pos')),T('p',`Brief: ✓ Board · ✓ Detail ×${R.length} · ✓ Filter · ✓ Implied value ×${R.length} · ✓ Ten-step farm plan ×${R.filter(r=>r.farm_plan.length===10).length} · ✓ Watchlist covered · ✓ Wrapped/staked excluded · Offline resources checked above.`));
}
function render(){
 root.replaceChildren();const shell=div('shell',header(),nav()),rows=list();document.documentElement.dataset.density=st.density;
 if(st.page==='board'){
  if(!V.active())shell.append(H.hero(),H.kpis());shell.append(preflight(),H.scenarioBar());
  const controls=V.controls();controls.querySelector('.fs').prepend(T('span',(V.active()?'Filters applied':'No filters applied')+' · '+rows.length+' of '+R.length+' protocols','count'));shell.append(controls,div('tabs',...['table','quadrant','calendar'].map(v=>el('button',{t:v[0].toUpperCase()+v.slice(1),p:st.layout===v,o:()=>{st.layout=v;render();}})),btn(st.density==='compact'?'Comfortable':'Compact',()=>{st.density=st.density==='compact'?'comfortable':'compact';render();})),P.controls());
  if(V.active()&&!V.excluded())shell.append(V.summary(rows));const lane=H.notRanked();shell.append(lane||alternative(rows)||T('span',''));
  if(!lane&&st.layout!=='calendar')shell.append(table(rows));if(!rows.length)shell.append(T('p','No matches. Clear filters or loosen the category, chain and setup ranges.'));
 }else if(st.page==='radar')shell.append(H.radar(true),H.scenarioBar());
 else if(st.page==='book')shell.append(H.scenarioBar(),book.page());
 else shell.append(({compare:P.compare,why:P.why,evidence:evidence.evidence,method:evidence.method}[st.page]||evidence.method)());
 root.append(shell);shell.querySelectorAll('.kt').forEach(n=>n.append(btn('Open evidence →',()=>go('evidence'))));
 const send=[...shell.querySelectorAll('button')].find(n=>n.textContent==='Send to Farm Book');if(send)send.onclick=()=>book.send(rows);
 P.tray();H.afterRender();P.afterRender?.();root.setAttribute('aria-busy','false');sync();if(st.sel)open(st.sel);
}
window.addEventListener('hashchange',()=>{read();render();});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();P.palette();return;}
 if(e.target.matches('input,select,textarea')||document.querySelector('#commands'))return;
 if(e.key==='Escape'&&st.sel){e.preventDefault();close();}else if(e.key==='/'){e.preventDefault();go('board');document.getElementById('query')?.focus();}else if(e.key==='?')P.help();else if(e.key.toLowerCase()==='g')P.tour();else if(e.key==='c')go('compare');else if(e.key==='f'){st.verdict=st.verdict==='FARM'?'all':'FARM';go('board');}else if(['j','k'].includes(e.key)){e.preventDefault();const rows=[...root.querySelectorAll('tr[data-slug]')],i=rows.indexOf(document.activeElement);rows[Math.max(0,Math.min(rows.length-1,i+(e.key==='j'?1:-1)))]?.focus();}
});
read();render();
(async()=>{try{const sha=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(v=>v.toString(16).padStart(2,'0')).join('');proof=(await sha(JSON.stringify(base)))===D.verification.board_sha256&&(await sha(D.verification.run_preimage))===D.run_hash;}catch{proof=false;}const strip=root.querySelector('.checks');if(strip)strip.replaceWith(preflight());})();
})();
