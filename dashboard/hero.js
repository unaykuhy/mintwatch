window.createBoardHero = function(D,U) {
 'use strict';
 let {el:E,fmt:F,openDetail:open,render:draw}=U,R=D.rows,u=D.universe;
 let ps={explorer:[500,1],retail:[5000,3],serious:[50000,6],whale:[500000,10]};
 let qp=new URLSearchParams(location.hash.split('?')[1]||''), per=qp.get('persona')||'retail';
 if(!ps[per]&&per!=='custom') per='retail';
 let pr=ps[per]||ps.retail;
 let v={capital_usd:pr[0],hours_per_week:pr[1],drop_share:7,horizon_weeks:12,value_of_time:25,tbill_rate:4.5,risk_base:12};
 Object.keys(v).forEach(k=>{let n=Number(qp.get(k));if(qp.has(k)&&isFinite(n)&&n>=0)v[k]=n;});
 let m='value',lane='ranked',cnt,pick,tip;
 let col={FARM:'#13976a',WATCH:'#ce9b27',SKIP:'#cc6b5e',WAIT:'#5688b4'};
 let se=['Lending','DEX','Yield / vaults','RWA','Restaking','Derivatives','Risk curators','CDP / stable','Infrastructure','Other'];
 let tiers=['watchlist','early','off-list'];
 let ins=R.map(r=>{
  let p=Object.fromEntries(r.farm.parameters.map(i=>[i.name,i.value]));
  return {r,f:r.farm,o:{p_ever:r.token_odds,p_horizon:p.p_horizon,expected_weeks:p.weeks_to_launch},v:p.if_launch_value_usd};
 });
 let T=(tag,text,cls)=>E(tag,{text,class:cls});
 let N=r=>r.farm.net_per_hour,V=r=>r.implied_value_usd,O=r=>r.token_odds,L=r=>r.tvl_usd;
 let B=(cls,...c)=>E('div',{class:cls},...c);
 let btn=(text,onclick)=>E('button',{class:'text-button',text,onclick});
 let q=s=>document.querySelector(s),qa=s=>document.querySelectorAll(s);
 let count=k=>u.filter(p=>inL(p,k)).length;
 function inL(p,k) {
  return k==='snapshot'||(k==='recorded'?/priced-peer|token-recorded/.test(p.lane):p.lane===k);
 }
 function route() {
  let s=new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.hash.split('?')[1]||'')),persona:per,...v});
  history.replaceState(null,'','#/board?'+s);
 }
 let scenario=()=>({...v,drop_share:v.drop_share/100,funding_chain:'Ethereum'});
 function prev(r,cap,drop) {
  let i=ins.find(i=>i.r.slug===r.slug),s={...scenario(),capital_usd:cap,drop_share:drop/100};
  let engine=window.createFarmEngine({tbill_rate:v.tbill_rate/100,value_of_time:v.value_of_time,risk_base:v.risk_base/100});
  return {...i.f,...engine(r,r.no_token_age_years,i.o,i.v,s),scenario:{...s,capital:cap}};
 }
 function calc() {
  cnt={FARM:0,WATCH:0,SKIP:0,WAIT:0};
  ins.forEach(i=>{i.r.farm=prev(i.r,v.capital_usd,v.drop_share);cnt[i.r.farm.verdict]++;});
  let a=R.filter(r=>r.farm.verdict!=='WAIT'),b=a.filter(r=>r.farm.verdict==='FARM');
  pick=(b.length?b:a).slice().sort((a,b)=>N(b)-N(a)||a.slug.localeCompare(b.slug,'en'))[0];
  route();
 }
 function set(cap,drop) {
  v.capital_usd=cap;v.drop_share=drop;per='custom';
  calc();draw();
 }
 function svg(tag,attrs,text) {
  let n=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(let k in attrs)n.setAttribute(k,attrs[k]);
  if(text!==undefined)n.textContent=text;
  return n;
 }
 function add(p,tag,attrs,text) {
  let n=svg(tag,attrs,text);p.appendChild(n);return n;
 }
 let rect=(c,x,y,width,height,fill)=>add(c,'rect',{x,y,width,height,fill});
 function act(n,lbl,action) {
  n.tabIndex=0;n.role='button';n.ariaLabel=lbl;
  n.onclick=action;
  n.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();}};
 }
 function sector(r) {
  let a=[/curator/,/lend|borrow/,/dex|liquidity/,/yield|vault|allocat|farm/,/rwa|real world/,/restak|staking/,/derivat|perp|option/,/cdp|stable/,/chain|bridge|infra|payment/];
  return [6,0,1,2,3,4,5,7,8][a.findIndex(t=>t.test(r.category.toLowerCase()))]??9;
 }
 function hash(s) {
  let n=2166136261;
  for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);
  return(n>>>0)/4294967296;
 }
 function brush(slug) {
  qa('.brushed').forEach(n=>n.classList.remove('brushed'));
  if(slug)qa('[data-slug="'+CSS.escape(slug)+'"]').forEach(n=>n.classList.add('brushed'));
 }
 function show(r,e) {
  brush(r.slug);if(!tip)return;
  tip.replaceChildren(T('b',r.name),T('span',`${F(V(r))} implied · ${(O(r)*100).toFixed(1)}% odds`),T('span',`${r.farm.verdict} · ${F(N(r))}/h`));
  tip.hidden=false;
  let b=e.currentTarget.getBoundingClientRect();
  tip.style.left=Math.max(8,Math.min(innerWidth-285,b.x+18))+'px';
  tip.style.top=Math.max(8,Math.min(innerHeight-90,b.y+15))+'px';
 }
 function hide() {brush(null);if(tip)tip.hidden=true;}
 function radar() {
  let sel=E('select',{id:'radius-metric','aria-label':'Radius metric'},['Implied value','Token odds','Net per hour'].map((text,i)=>E('option',{value:['value','odds','net'][i],text})));
  sel.value=m;sel.onchange=()=>{m=sel.value;draw();};
  let box=E('section',{class:'radar-panel','aria-label':'Protocol radar'},B('vh',T('h2','Pre-token field'),sel));
  let c=svg('svg',{viewBox:'0 0 640 640',class:'radar',role:'group','aria-label':'Select protocol dot'});
  let step=2*Math.PI/se.length,M=290;
  let polar=(r,a)=>[320+r*Math.cos(a),320+r*Math.sin(a)];
  se.forEach((name,i)=>{
   let a=-Math.PI/2+i*step,b=a+step,mid=(a+b)/2,[x,y]=polar(308,mid);
   add(c,'path',{class:'sector',d:`M320 320 L${polar(M,a).join(' ')} A290 290 0 0 1 ${polar(M,b).join(' ')} Z`,fill:i%2?'#f0f6f2':'#f9fcfa'});
   add(c,'text',{x,y,class:'sel',transform:`rotate(${mid*180/Math.PI+(Math.cos(mid)<0?180:0)} ${x} ${y})`},name);
  });
  let raw=R.map(r=>m==='odds'?O(r):m==='net'?N(r):V(r));
  let lo=Math.min(...raw),hi=Math.max(...raw),log=x=>Math.log(Math.max(x,1e-9));
  let rad=v=>M*(m==='net'?(hi-v)/(hi-lo||1):(log(hi)-log(v))/(log(hi)-log(lo)||1));
  let rings=m==='value'?[5e7,2e7,5e6,1e6]:m==='odds'?[.8,.5,.2,.05]:[hi,hi+(lo-hi)/3,hi+2*(lo-hi)/3,lo];
  rings.forEach(v=>{
   let r=rad(v);
   if(r>=0&&r<=M){
    add(c,'circle',{cx:320,cy:320,r,class:'rri'});
    add(c,'text',{x:325,y:Math.max(34,316-r),class:'rla'},m==='odds'?Math.round(v*100)+'%':F(v));
   }
  });
  let mt=Math.max(...R.map(r=>L(r)));
  let pts=R.map((r,i)=>{
   let a=-Math.PI/2+(sector(r)+.12+hash(r.slug)*.76)*step,d=Math.max(0,Math.min(M,rad(raw[i])));
   return {r,x:320+d*Math.cos(a),y:320+d*Math.sin(a)};
  });
  pts.slice(0,10).forEach((p,i)=>{
   let right=p.x>=320;
   add(c,'text',{x:right?440:170,y:85+i*46,class:'bl','text-anchor':right?'start':'end'},p.r.name).onclick=()=>open(p.r.slug);
  });
  pts.slice().reverse().forEach(p=>{
   let r=p.r,dot=add(c,'circle',{cx:p.x,cy:p.y,r:Math.max(3,14*Math.sqrt(L(r)/mt)),class:'blip','data-slug':r.slug,fill:col[r.farm.verdict],opacity:.35+.65*O(r),stroke:r.tier==='watchlist'?'#8062d9':'#ffffff','stroke-width':r.tier==='watchlist'?2.4:.8});
   act(dot,r.name+', '+F(V(r))+', '+r.farm.verdict,()=>{hide();open(r.slug);});
   dot.onmouseenter=dot.onfocus=e=>show(r,e);
   dot.onmouseleave=dot.onblur=hide;
  });
  box.append(c,T('p','Center=value · size=TVL · color=verdict · violet=watchlist · fade=low odds.','rl'));
  if(m!=='value')box.appendChild(T('p','Closer = higher '+(m==='odds'?'token odds.':'net per hour.'),'metric-note'));
  return box;
 }
 function filter(key) {
  lane=key;U.state.tier=tiers.includes(key)?key:'all';draw();
  (q('.nr')||q('.filters'))?.scrollIntoView({block:'nearest',behavior:'instant'});
 }
 function sankey() {
  let c=svg('svg',{viewBox:'0 0 600 126',class:'sankey',role:'group','aria-label':'Select lane to filter'});
  let n=u.length,unit=98/n;
  let bs=[['excluded','Excluded',count('excluded'),'#b7796c',[]],['recorded','Token recorded',count('recorded'),'#8a9c91',[]],['ranked','Pre-token',R.length,'#36a17a',[['watchlist','Watchlist'],['early','Early'],['off-list','Off-list']]]];
  function flow(x1,x2,y1,y2,h,fill,key,lbl) {
   let m=(x1+x2)/2,d=`M${x1} ${y1} C${m} ${y1} ${m} ${y2} ${x2} ${y2} L${x2} ${y2+h} C${m} ${y2+h} ${m} ${y1+h} ${x1} ${y1+h} Z`;
   let band=add(c,'path',{d,fill,opacity:.5,class:'flow','data-lane':key});
   let name=add(c,'text',{x:x2+8,y:y2+Math.max(7,h/2+4),class:'sl'},lbl);
   [band,name].forEach(node=>act(node,lbl,()=>filter(key)));
  }
  let sy=10,dy=5,cy=3;
  rect(c,2,10,7,98,'#8a9c91');
  act(add(c,'text',{x:16,y:20,class:'sl'},'Snapshot '+n),'Show snapshot',()=>filter('snapshot'));
  bs.forEach(([key,lbl,num,tint,kids])=>{
   let h=num*unit;flow(100,190,sy,dy,h,tint,key,lbl+' '+num);
   let y=dy;
   kids.forEach(([k,l])=>{
    let num=count(k),h=num*unit;
    flow(325,420,y,cy,h,k==='watchlist'?'#8062d9':tint,k,l+' '+num);
    y+=h;cy+=Math.max(12,h)+1;
   });
   sy+=h;dy+=h+5;
  });
  return E('section',{class:'universe'},B('vh',T('h3','Universe reconciled.'),btn('Reset lanes',()=>filter('ranked'))),c,T('p',`${n} = ${R.length} + ${count('recorded')} + ${count('excluded')} · reconciled`,'equation'));
 }
 function hero() {
  let cats={};
  R.slice(0,20).forEach(r=>{cats[r.category]=(cats[r.category]||0)+1;});
  let dom=Object.keys(cats).sort((a,b)=>cats[b]-cats[a]||a.localeCompare(b,'en'))[0];
  let old=R.filter(r=>r.no_token_age_years>=3).sort((a,b)=>L(b)-L(a)||a.rank-b.rank)[0];
  let beats=R.filter(r=>r.farm.net_usd>0).length,copy=B('decision');
  let esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  copy.innerHTML=`<p class=eyebrow>MINTWATCH</p>
<h1>${R.length} / ${u.length} protocols have no token.</h1>
<p class=sa aria-live="polite">${F(v.capital_usd)} · ${v.hours_per_week} h/week → ${cnt.FARM} worth farming.</p>
<div class=insights><p>${esc(dom)}: ${cats[dom]} / top 20 implied values.</p>
<p>${esc(old.name)} · largest TVL aged ≥3y: ${F(L(old))}, ${old.no_token_age_years.toFixed(1)} years.</p>
<p>${beats} beat T-bill after fees and risk at your capital.</p></div>
<div class=tp><div><span class=eyebrow>TOP PICK / ${cnt.FARM?'ACTIVE':'MONITOR'}</span>
<b>${esc(pick.name)}</b><p>${cnt.FARM?`${pick.farm.verdict} · ${F(N(pick))}/h net`:`No FARM. Best net/h: ${F(N(pick))}.`}</p></div><a href="#/p/${esc(pick.slug)}">Open plan →</a></div>`;
  copy.querySelector('a').onclick=e=>{e.preventDefault();open(pick.slug);};
  copy.append(sankey(),T('p','Listing age proxies missing launch dates. Bands and 200-refit ranks are snapshot-conditional, with no launch guarantee.','px'));
  return E('section',{class:'bh'},radar(),copy);
 }
 function kpis() {
  let miss=D.value_diagnostics.typicalMiss,o=D.odds_diagnostics,cv=D.conformal;
  let best=Math.max(...R.map(r=>N(r)));
  let cov=b=>`${b.stated*100}% holds ${(b.realised*100).toFixed(2)}%`,pr=p=>`×${p.fitted.toFixed(2)} vs ×${p.flat.toFixed(2)}`;
  let tiles=[
   ['Coverage',`${u.length}/${u.length}`,`${R.length} ranked · WL ${R.filter(r=>r.tier==='watchlist').length}/40`,'All protocols classified.'],
   ['Value model',pr(miss.loo),'LOO miss / flat',`Older→newer: ${pr(miss.walkForward)}.`],
   ['Launch odds',`${o.ten_fold_brier.toFixed(4)} vs ${o.ten_fold_base_rate_brier.toFixed(4)}`,'Brier · 10-fold / base',`Later: ${o.walk_forward_brier.toFixed(4)} vs ${o.walk_forward_base_rate_brier.toFixed(4)}. Proxy outcomes.`],
   ['Honest ranges',cov(cv.p50),`${cov(cv.p80)} · ${cv.p50.count} held out`,'Listing-age proxy.'],
   ['Your scenario',`${cnt.FARM} FARM / ${cnt.WATCH} WATCH`,`Best ${F(best)}/h · ${cnt.SKIP} SKIP / ${cnt.WAIT} WAIT`,'Live inputs.']
  ];
  return E('section',{class:'kr','aria-label':'Model summary'},tiles.map(t=>E('article',{class:'kpi-tile'},T('h3',t[0]),T('strong',t[1]),T('span',t[2],'ks'),T('p',t[3]))));
 }
 function refresh() {
  calc();
  let focus=document.activeElement.id,top=q('.table-scroll')?.scrollTop||0,bar=q('.scenario-bar');
  bar.remove();draw();q('.scenario-bar').replaceWith(bar);
  bar.querySelectorAll('[data-persona]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.persona===per));
  bar.querySelector('output').textContent=v.drop_share+'%';
  document.getElementById(focus)?.focus({preventScroll:true});
  if(q('.table-scroll'))q('.table-scroll').scrollTop=top;
 }
 function barUI() {
  let bar=E('section',{class:'scenario-bar','aria-label':'Live farm scenario'});
  let fs=[['capital_usd','Capital ($)',0,1e9,100],['hours_per_week','Hours/week',0,168,.5],['drop_share','Farmer FDV share',0,100,.5],['horizon_weeks','Horizon (weeks)',1,520,1],['value_of_time','Value of time ($/h)',0,10000,1],['tbill_rate','T-bill (%)',0,100,.1],['risk_base','Risk (%/year)*',0,100,.5]];
  bar.innerHTML=`<div class=pr><b>YOUR SCENARIO</b>${Object.keys(ps).concat('custom').map(k=>`<button data-persona=${k} aria-pressed=${per===k}>${k[0].toUpperCase()+k.slice(1)}${ps[k]?` ${F(ps[k][0])} / ${ps[k][1]} h`:''}</button>`).join('')}<span class=ll>Shared farm.ts</span></div>
<div class=sfs>${fs.map(([k,l,min,max,step])=>`<div class=sf><label for=scenario-${k}>${l}${k==='drop_share'?`<output>${v[k]}%</output>`:''}</label><input id=scenario-${k} data-field=${k} type="${k==='drop_share'?'range':'number'}" min=${min} max=${max} step=${step} value=${v[k]}></div>`).join('')}</div>
<p class=an>*Assumed per protocol: base risk + age/TVL premiums; Ethereum funding; zero yield.</p>`;
  bar.onclick=e=>{
   let k=e.target.dataset.persona;if(!k)return;
   per=k;if(ps[k])[v.capital_usd,v.hours_per_week]=ps[k];
   calc();draw();
  };
  bar.oninput=e=>{
   let n=e.target,k=n.dataset.field;
   if(!k||n.value===''||!isFinite(+n.value))return;
   v[k]=Math.max(+n.min,Math.min(+n.max,+n.value));per='custom';refresh();
  };
  return bar;
 }
 function unranked() {
  if(['ranked',...tiers].includes(lane))return null;
  let rs=u.filter(p=>inL(p,lane));
  return E('section',{class:'panel nr'},B('vh',T('h2',(lane==='snapshot'?'Snapshot':'Not ranked · '+lane)+' / '+rs.length),btn('Ranked board',()=>filter('ranked'))),B('table-scroll',E('table',null,E('thead',null,E('tr',null,['Protocol','Lane','Written reason'].map(t=>T('th',t)))),E('tbody',null,rs.map(p=>E('tr',null,T('td',p.name),T('td',p.lane),T('td',p.reason)))))));
 }
 function after() {
  if(tip)tip.remove();
  tip=E('div',{class:'rt',role:'tooltip',hidden:'hidden'});document.body.appendChild(tip);
  let vis=new Set(Array.from(qa('tbody tr[data-slug]')).map(r=>r.dataset.slug));
  qa('.blip').forEach(dot=>dot.classList.toggle('fout',!vis.has(dot.dataset.slug)));
 }
 return {clearLane:()=>lane='ranked',radar,hero,kpis,scenarioBar:barUI,recompute:calc,brush,notRanked:unranked,afterRender:after,scenario:()=>({...v}),preview:prev,setScenario:set,svg,add};
};
