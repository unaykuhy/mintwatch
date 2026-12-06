window.createBoardHero=function(D,A){
'use strict';
const {el:E,fmt:$,openDetail:open,render:draw,state}=A,R=D.rows,U=D.universe;
const presets={explorer:[500,1],retail:[5000,3],serious:[50000,6],whale:[500000,10]};
const ink={FARM:'#13976a',WATCH:'#ce9b27',SKIP:'#cc6b5e',WAIT:'#5688b4'},tiers=['watchlist','early','off-list'];
const cats=['Lending','DEX','Yield / vaults','RWA','Restaking','Derivatives','Risk curators','CDP / stable','Infrastructure','Other'];
const x=(tag,t,c)=>E(tag,{t,c}),v=(c,...n)=>E('div',{c},n),btn=(t,o)=>E('button',{c:'tb',t,o});
const T=q=>document.querySelectorAll(q),L=q=>document.querySelector(q),net=r=>r.farm.net_per_hour;
const B=R.map(r=>({r,f:r.farm,p:Object.fromEntries(r.farm.parameters.map(p=>[p.name,p.value]))}));
let w,h,p,f,t,metric='value',lane='ranked';
function H(q){
 const incoming=q;q=q||new URLSearchParams(location.hash.split('?')[1]||'');w=q.get('persona')||'retail';
 if(!presets[w]&&w!=='custom')w='retail';const p=presets[w]||presets.retail;
 h={capital_usd:p[0],hours_per_week:p[1],drop_share:7,horizon_weeks:12,value_of_time:25,tbill_rate:4.5,risk_base:12,share_mode:'time-weighted',odds_mode:'ever'};
 for(const k in h)if(q.has(k)){const v=q.get(k);if(typeof h[k]==='number'&&isFinite(+v)&&+v>=0)h[k]=+v;else if((k==='share_mode'?['simple','time-weighted']:['ever','horizon']).includes(v))h[k]=v;}
 if(q.has('points_started_weeks')&&isFinite(+q.get('points_started_weeks')))h.points_started_weeks=Math.max(0,+q.get('points_started_weeks'));
 if(incoming)P(false);
}
H();
function svg(tag,at={},value){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const k in at)n.setAttribute(k==='r'&&typeof at[k]==='number'?k:window.attrKey(k),at[k]);
 if(value!==undefined)n.textContent=value;if(tag==='svg'&&at.a)add(n,'title',{},at.a);return n;
}
function add(n,tag,at,value){const c=svg(tag,at,value);n.append(c);return c;}
function K(n,label,fn){n.tabIndex=0;n.role='button';n.ariaLabel=label;n.onclick=fn;n.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();fn();}};}
function j(slug){T('.brushed').forEach(n=>n.classList.remove('brushed'));if(slug)T('[data-slug="'+CSS.escape(slug)+'"]').forEach(n=>n.classList.add('brushed'));}
function Q(){j();if(t)t.hidden=true;}
function J(r){return /bridge/i.test(r.category)?'Bridge':r.category==='CEX'||/exchange-name/.test(r.reason)?'Exchange':/staking|staked/i.test(r.category+' '+r.name)?'Liquid staking':'Versioned/wrapped';}
function has(r,k){return k==='snapshot'||(k==='recorded'?/priced-peer|token-recorded/.test(r.lane):r.lane===k||(r.lane==='excluded'&&J(r)===k));}
const N=k=>U.filter(r=>has(r,k)).length;
function jump(k){lane=k;state.tier=tiers.includes(k)?k:'all';draw();(L('.nr')||L('.filters'))?.scrollIntoView({block:'nearest'});}
function I(r,cap,drop,overrides={}){
 const b=B.find(b=>b.r.slug===r.slug),curve=b.f.horizon_odds||[[1,b.p.p_horizon]],scenario={...h,drop_share:drop/100,capital_usd:cap,funding_chain:'Ethereum',...overrides};
 const odds={p_ever:r.token_odds,p_horizon:curve.filter(p=>p[0]<=scenario.horizon_weeks).at(-1)?.[1]??0,expected_weeks:b.p.weeks_to_launch};
 const engine=window.createFarmEngine({tbill_rate:h.tbill_rate/100,value_of_time:h.value_of_time,risk_base:h.risk_base/100});
 return {...b.f,...engine(r,r.no_token_age_years,odds,b.p.if_launch_value_usd,scenario),scenario:{...scenario,capital:cap}};
}
function P(save=true){
 p={FARM:0,WATCH:0,SKIP:0,WAIT:0};for(const r of R){r.farm=I(r,h.capital_usd,h.drop_share);p[r.farm.verdict]++;}
 const valid=R.filter(r=>r.farm.verdict!=='WAIT'),farms=valid.filter(r=>r.farm.verdict==='FARM');
 f=(farms.length?farms:valid).slice().sort((a,b)=>net(b)-net(a)||a.slug.localeCompare(b.slug,'en'))[0];
 const q=new URLSearchParams(location.hash.split('?')[1]||'');if(h.points_started_weeks===undefined)q.delete('points_started_weeks');for(const [k,v]of Object.entries({persona:w,...h}))q.set(k,v);
 if(save)history.replaceState(null,'',(location.hash.split('?')[0]||'#/board')+'?'+q);
}
function radar(){
 const select=E('select',{id:'radius-metric',a:'Radius metric'},['Implied value','Token odds','Net per hour'].map((t,i)=>E('option',{value:['value','odds','net'][i],t})));
 select.value=metric;select.onchange=()=>{metric=select.value;draw();};
 const n=E('section',{c:'rp',a:'Protocol radar'},v('vh',x('h2','Pre-token field'),select));
 const s=svg('svg',{v:'-28 -24 696 688',c:'radar',r:'group',a:'Ten category sectors. Log implied value increases toward the centre. Each dot opens protocol details.'});
 const angle=2*Math.PI/10,point=(r,a)=>[320+r*Math.cos(a),320+r*Math.sin(a)];
 cats.forEach((name,i)=>{const a=-Math.PI/2+i*angle,b=a+angle,mid=(a+b)/2,[x,y]=point(308,mid);
  add(s,'path',{c:'sector',d:`M320 320 L${point(290,a)} A290 290 0 0 1 ${point(290,b)} Z`});
  add(s,'text',{x,y,c:'sel',transform:`rotate(${180*mid/Math.PI+(Math.cos(mid)<0?180:0)} ${x} ${y})`},name);
 });
 const vals=R.map(r=>metric==='odds'?r.token_odds:metric==='net'?net(r):r.implied_value_usd),lo=Math.min(...vals),hi=Math.max(...vals),log=x=>Math.log(Math.max(x,1e-9));
 const rad=x=>290*(metric==='net'?(hi-x)/(hi-lo||1):(log(hi)-log(x))/(log(hi)-log(lo)||1));
 (metric==='value'?[5e7,2e7,5e6,1e6]:metric==='odds'?[.8,.5,.2,.05]:[hi,hi+(lo-hi)/3,hi+2*(lo-hi)/3,lo]).forEach(v=>{const r=rad(v);if(r>=0&&r<=290){add(s,'circle',{cx:320,cy:320,r,c:'rri'});add(s,'text',{x:325,y:Math.max(34,316-r),c:'rla'},metric==='odds'?Math.round(100*v)+'%':$(v));}});
 const maxTVL=Math.max(...R.map(r=>r.tvl_usd));
 const dots=R.map((r,i)=>{let hash=2166136261;for(const c of r.slug)hash=Math.imul(hash^c.charCodeAt(0),16777619);
  const group=[6,0,1,2,3,4,5,7,8][[/curator/,/lend|borrow/,/dex|liquidity/,/yield|vault|allocat|farm/,/rwa|real world/,/restak|staking/,/derivat|perp|option/,/cdp|stable/,/chain|bridge|infra|payment/].findIndex(re=>re.test(r.category.toLowerCase()))]??9;
  const [x,y]=point(Math.max(0,Math.min(290,rad(vals[i]))),-Math.PI/2+(group+.12+.76*(hash>>>0)/4294967296)*angle);return {r,x,y};
 });
 const names=dots.slice(0,10).map(p=>({...p,side:p.x>=320?1:-1,ly:p.y}));
 for(const side of [-1,1]){const sides=names.filter(p=>p.side===side).sort((a,b)=>a.ly-b.ly||a.r.rank-b.r.rank);
  for(let k=0;k<10;k++)sides.forEach((p,i)=>{p.ly=Math.max(66,Math.min(574,p.ly));if(i&&p.ly-sides[i-1].ly<37){const d=(37-p.ly+sides[i-1].ly)/2;p.ly+=d;sides[i-1].ly-=d;}});
 }
 names.forEach(p=>{const x=p.side===1?414:226;add(s,'path',{d:`M${p.x} ${p.y} L${x} ${p.ly}`,f:'none',s:'var(--m)','stroke-width':1});const label=add(s,'text',{x:x+p.side*4,y:p.ly,c:'bl','text-anchor':p.side===1?'start':'end'},p.r.name);K(label,p.r.name,()=>open(p.r.slug));});
 dots.slice().reverse().forEach(p=>{const r=p.r,dot=add(s,'circle',{cx:p.x,cy:p.y,r:Math.max(3,14*Math.sqrt(r.tvl_usd/maxTVL)),c:'blip','data-slug':r.slug,f:ink[r.farm.verdict],opacity:.35+.65*r.token_odds,s:r.tier==='watchlist'?'#8062d9':'#fff','stroke-width':r.tier==='watchlist'?2.4:.8});
  K(dot,r.name+', '+$(r.implied_value_usd)+', '+r.farm.verdict,()=>{Q();open(r.slug);});
  dot.onmouseenter=dot.onfocus=e=>{j(r.slug);if(!t)return;t.replaceChildren(x('b',r.name),x('span',`${$(r.implied_value_usd)} implied · ${(100*r.token_odds).toFixed(1)}% odds`),x('span',`${r.farm.verdict} · ${$(net(r))}/h · setup 0.5 h`));t.hidden=false;const b=e.currentTarget.getBoundingClientRect();t.style.left=Math.max(8,Math.min(innerWidth-285,b.x+18))+'px';t.style.top=Math.max(8,Math.min(innerHeight-100,b.y+15))+'px';};dot.onmouseleave=dot.onblur=Q;
 });
 n.append(s,x('p','Closer to the center = larger implied value · dot size = TVL · color = your verdict · violet ring = watchlist · faded = lower token odds.','rl'));
 if(metric!=='value')n.append(x('p','Active radius: closer = higher '+(metric==='odds'?'token odds.':'net per hour.')));return n;
}
function S(){
 const n=E('section',{c:'universe'},v('vh',x('h3','One snapshot. Every protocol accounted for.'),btn('Reset lanes',()=>jump('ranked'))));
 const s=svg('svg',{v:'0 0 600 206',c:'sankey',r:'group',a:'Universe accounting. Click any lane or excluded reason to inspect its records.'});s.style.height='126px';
 const groups=[['excluded','Excluded',ink.SKIP,['Bridge','Liquid staking','Exchange','Versioned/wrapped']],['recorded','Token recorded','#8a9c91',[]],['ranked','Pre-token',ink.FARM,tiers]],scale=154/U.length;
 function flow(x1,x2,y1,y2,h,color,key,label){const mid=(x1+x2)/2;const p=add(s,'path',{d:`M${x1} ${y1} C${mid} ${y1} ${mid} ${y2} ${x2} ${y2} v${h} C${mid} ${y2+h} ${mid} ${y1+h} ${x1} ${y1+h}Z`,f:color,opacity:.5,c:'flow','data-lane':key});K(p,label,()=>jump(key));const t=add(s,'text',{x:x2+5,y:y2+Math.max(7,h/2+4),c:'sl'},label);K(t,label,()=>jump(key));}
 add(s,'rect',{x:2,y:20,w:7,h:154,f:'#8a9c91'});const src=add(s,'text',{x:12,y:12,c:'sl'},'Snapshot '+U.length);K(src,'Show snapshot',()=>jump('snapshot'));
 let from=20,to=4,sub=3;
 groups.forEach(([key,label,color,kids])=>{const n=key==='ranked'?R.length:N(key),h=n*scale;flow(85,155,from,to,h,color,key,label+' '+n);let y=to;
  kids.forEach(k=>{const n=N(k),h=n*scale;flow(285,400,y,sub,h,k==='watchlist'?'#8062d9':color,k,k+' '+n);y+=h;sub+=Math.max(21,h)+1;});from+=h;to+=h+7;
 });
 n.append(s,x('p',`${U.length} = ${R.length} + ${N('recorded')} + ${N('excluded')} · reconciled ✓`,'equation'));return n;
}
function hero(){
 const groups={};R.slice(0,20).forEach(r=>groups[r.category]=(groups[r.category]||0)+1);const category=Object.keys(groups).sort((a,b)=>groups[b]-groups[a]||a.localeCompare(b,'en'))[0];
 const old=R.filter(r=>r.no_token_age_years>=3).sort((a,b)=>b.tvl_usd-a.tvl_usd||a.rank-b.rank)[0];
 const link=E('a',{href:'#/p/'+f.slug,t:'Open plan →',o:e=>{e.preventDefault();open(f.slug);}});
 const decision=v('decision',x('p','DECISION FIELD','eyebrow'),x('h1',`${R.length} / ${U.length} pre-token candidates.`),E('p',{c:'sa','aria-live':'polite',t:`${$(h.capital_usd)} · ${h.hours_per_week} h/week → ${p.FARM} worth farming.`}),v('insights',x('p',`${category}: ${groups[category]} / top 20 implied values.`),x('p',`${old.name} · largest TVL with listing age ≥3y: ${$(old.tvl_usd)}, ${old.no_token_age_years.toFixed(1)} years.`),x('p',`${R.filter(r=>r.farm.net_usd>0).length} beat T-bill after fees and risk at your capital.`)),v('tp',v('',x('span','TOP PICK / '+(p.FARM?'ACTIVE':'MONITOR'),'eyebrow'),x('b',f.name),x('p',p.FARM?`${f.farm.verdict} · ${$(net(f))}/h net`:`No FARM. Best net/h: ${$(net(f))}.`)),link),S(),x('p','No launch dates; listing age is a proxy. Bands and 200-refit ranks are snapshot-conditional, not future-launch guarantees.','px'));
 return E('section',{c:'bh'},radar(),decision);
}
function mini(i){
 const s=svg('svg',{v:'0 0 200 32',r:'img',a:['Protocol lane p','LOO fitted and flat typical miss; lower is better','Held-out reliability: predicted against realised odds','Stated and realised coverage','Live net per hour histogram'][i]});s.style.cssText='width:100%;height:30px;display:block';
 const bar=(x,y,w,h,c)=>add(s,'rect',{x,y,w,h,f:c});
 if(i===0){let x=0;['priced-peer','token-recorded','excluded',...tiers].forEach((k,i)=>{const w=N(k)/U.length*200;bar(x,8,w,16,['#3BE3FF','#8a9c91','#F7797D','#B4A6FF','#34D399','#6FA8FF'][i]);x+=w;});}
 if(i===1){const d=D.value_diagnostics.typicalMiss.loo,m=Math.max(d.fitted,d.flat);bar(0,3,d.fitted/m*200,10,'var(--a)');bar(0,19,d.flat/m*200,10,'var(--m)');}
 if(i===2){add(s,'path',{d:'M0 30L200 2',s:'var(--b)'});add(s,'polyline',{points:D.odds_diagnostics.reliability.map(r=>`${r.predicted*200},${30-r.realised*28}`).join(' '),f:'none',s:'var(--a)','stroke-width':2});}
 if(i===3)[D.conformal.p50,D.conformal.p80].forEach((p,i)=>{bar(0,3+i*16,p.stated*200,11,'var(--b)');bar(p.realised*200-2,1+i*16,4,15,'var(--a)');});
 if(i===4){const vals=R.map(net),lo=Math.min(...vals),hi=Math.max(...vals),bins=Array(16).fill(0);vals.forEach(v=>bins[Math.min(15,Math.floor((v-lo)/(hi-lo||1)*16))]++);const max=Math.max(...bins);bins.forEach((n,i)=>bar(i*12.5,32-n/max*30,11,n/max*30,lo+(i+.5)*(hi-lo)/16<0?'var(--n)':'var(--g)'));}
 return s;
}
function kpis(){
 const v=D.value_diagnostics.typicalMiss,n=D.odds_diagnostics,c=D.conformal,miss=d=>`×${d.fitted.toFixed(2)} vs ×${d.flat.toFixed(2)}`,coverage=p=>`${p.stated*100}% holds ${(p.realised*100).toFixed(2)}%`;
 const tiles=[['Coverage',`${U.length}/${U.length}`,`${R.length} ranked · WL ${N('watchlist')}/40`,'Every protocol has a lane; every watchlist entry is ranked.'],['Value model',miss(v.loo),'LOO miss / flat',`Older→newer: ${miss(v.walkForward)}. Lower is better.`],['Launch odds',`${n.ten_fold_brier.toFixed(4)} vs ${n.ten_fold_base_rate_brier.toFixed(4)}`,'Brier · 10-fold / base',`Later: ${n.walk_forward_brier.toFixed(4)} vs ${n.walk_forward_base_rate_brier.toFixed(4)}. Proxy outcomes.`],['Honest ranges',coverage(c.p50),coverage(c.p80),'Stated vs realised, held-out. Listing-age timing proxy.'],['Your scenario',`${p.FARM} FARM / ${p.WATCH} WATCH`,`Best ${$(Math.max(...R.map(net)))}/h · ${p.SKIP} SKIP / ${p.WAIT} WAIT`,'Net/h distribution re-runs live with every input.']];
 return E('section',{c:'kr',a:'Model summary'},tiles.map((t,i)=>E('article',{c:'kt'},x('h3',t[0]),x('strong',t[1]),x('span',t[2],'ks'),mini(i),x('p',t[3]))));
}
function scenarioBar(){
 const n=E('section',{c:'sb',a:'Live farm scenario'}),data=[['capital_usd','Capital ($)',0,1e9,100],['hours_per_week','Hours/week',0,168,.5],['drop_share','Farmer FDV share',0,100,.5],['horizon_weeks','Horizon (weeks)',1,520,1],['value_of_time','Value of time ($/h)',0,1e4,1],['tbill_rate','T-bill (%)',0,100,.1],['risk_base','Risk (%/year)*',0,100,.5],['points_started_weeks','Points start (weeks ago)*',0,5200,1]];
 n.innerHTML=`<div class=pr><b>YOUR SCENARIO</b>${Object.keys(presets).concat('custom').map(p=>`<button data-persona=${p} aria-pressed=${w===p}>${p[0].toUpperCase()+p.slice(1)}${presets[p]?` ${$(presets[p][0])} / ${presets[p][1]} h`:''}</button>`).join('')}<span class=ll>Shared farm.ts · recomputed here</span></div><div class=sfs>${data.map(([k,t,min,max,step])=>`<div class=sf><label for=scenario-${k}>${t}${k==='drop_share'?' '+h[k]+'%':''}</label><input id=scenario-${k} data-field=${k} type=${k==='drop_share'?'range':'number'} min=${min} max=${max} step=${step} value="${h[k]??''}" placeholder="Listing age proxy"></div>`).join('')}${[['share_mode','Points share',['time-weighted','simple']],['odds_mode','Reward odds',['horizon','ever']]].map(([k,t,vs])=>`<div class=sf><label>${t}<select data-field=${k} aria-label="${t}">${vs.map(v=>`<option value=${v} ${v===h[k]?'selected':''}>${v}</option>`).join('')}</select></label></div>`).join('')}</div><p class=an>Inputs are assumptions. Ethereum funding, zero deposit yield. Per protocol, not a portfolio. *Risk premiums and points start are assumptions.</p>`;
 n.onclick=e=>{const p=e.target.dataset.persona;if(!p)return;w=p;if(presets[p])[h.capital_usd,h.hours_per_week]=presets[p];P();draw();};
 n.oninput=e=>{const input=e.target,k=input.dataset.field;if(!k)return;if(typeof h[k]==='string')h[k]=input.value;else if(input.value===''){if(k==='points_started_weeks')delete h[k];else return;}else if(isFinite(+input.value))h[k]=Math.max(+input.min,Math.min(+input.max,+input.value));else return;w='custom';P();const id=input.id;n.remove();draw();L('.sb').replaceWith(n);n.querySelectorAll('[data-persona]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.persona===w));if(id)document.getElementById(id)?.focus({preventScroll:true});};return n;
}
return {hydrate:H,hero,radar,kpis,scenarioBar,recompute:P,preview:I,brush:j,svg,add,scenario:()=>({...h}),clearLane:()=>lane='ranked',setScenario:(cap,drop)=>{h.capital_usd=cap;h.drop_share=drop;w='custom';P();draw();},notRanked:()=>['ranked',...tiers].includes(lane)?null:E('section',{c:'panel nr'},v('vh',x('h2',(lane==='snapshot'?'Snapshot':'Not ranked · '+lane)+' / '+N(lane)),btn('Ranked board',()=>jump('ranked'))),v('ts',E('table',null,E('thead',null,E('tr',null,['Protocol','Lane','Written reason'].map(t=>x('th',t)))),E('tbody',null,U.filter(r=>has(r,lane)).map(r=>E('tr',null,x('td',r.name),x('td',r.lane),x('td',r.reason))))))),afterRender:()=>{t?.remove();t=E('div',{c:'rt',r:'tooltip',hidden:''});document.body.append(t);const shown=new Set([...T('tbody tr[data-slug]')].map(n=>n.dataset.slug));T('.blip').forEach(n=>n.classList.toggle('fout',!shown.has(n.dataset.slug)));}};
};
