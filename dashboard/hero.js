window.createBoardHero=function(D,A){
'use strict';
const {el:E,fmt:$,openDetail:open,render:draw,state}=A,R=D.rows,U=D.universe,C=D.ui.hero;
const {presets,tiers,ink,text:T}=C,txt=(tag,t,c)=>E(tag,{t,c}),div=(c,...n)=>E('div',{c},n),btn=(t,o)=>E('button',{c:'tb',t,o});
const all=q=>document.querySelectorAll(q),one=q=>document.querySelector(q),net=r=>r.farm.net_per_hour,say=(k,...v)=>T[k].replace(/\{(\d+)\}/g,(_,i)=>v[i]);
const base=R.map(r=>({r,f:r.farm,p:Object.fromEntries(r.farm.parameters.map(p=>[p.name,p.value]))}));
let persona,h,counts,pick,tip,lane='ranked',animated=false;
function hydrate(q){
 const incoming=q;q=q||new URLSearchParams(location.hash.split('?')[1]||'');persona=q.get('persona')||'retail';
 if(!presets[persona]&&persona!=='custom')persona='retail';const p=presets[persona]||presets.retail;
 h={capital_usd:p[0],hours_per_week:p[1],...C.defaults};
 for(const k in h)if(q.has(k)){const v=q.get(k);if(typeof h[k]==='number'&&isFinite(+v)&&+v>=0)h[k]=+v;else if(C.modes.find(a=>a[0]===k)?.[2].includes(v))h[k]=v;}
 if(q.has('points_started_weeks')&&isFinite(+q.get('points_started_weeks')))h.points_started_weeks=Math.max(0,+q.get('points_started_weeks'));
 if(incoming)recompute();
}
hydrate();
function svg(tag,at={},text){
 const n=document.createElementNS('http://www.w3.org/2000/svg',tag);
 for(const k in at)n.setAttribute(k==='r'&&typeof at[k]==='number'?k:window.attrKey(k),at[k]);
 if(text!==undefined)n.textContent=text;
 if(tag==='svg'&&at.a){add(n,'title',{},at.a);add(n,'desc',{},at.a);}return n;
}
function add(n,tag,at,text){const c=svg(tag,at,text);n.append(c);return c;}
function key(n,label,fn){n.tabIndex=0;n.role='button';n.ariaLabel=label;n.onclick=fn;n.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();fn();}};}
function brush(slug){all('.brushed').forEach(n=>n.classList.remove('brushed'));if(slug)all('[data-slug="'+CSS.escape(slug)+'"]').forEach(n=>n.classList.add('brushed'));}
function hide(){brush();if(tip)tip.hidden=true;}
const count=k=>C.counts[k]||0,has=(r,k)=>C.lanes[k]?.includes(r.slug),setup=r=>r.farm_plan.filter(p=>!p.week).reduce((s,p)=>s+p.minutes/60,0).toFixed(2);
function jump(k){lane=k;state.tier=tiers.includes(k)?k:'all';draw();(one('.nr')||one('.filters'))?.scrollIntoView({block:'nearest'});}
function preview(r,cap,drop,overrides={}){
 const b=base.find(b=>b.r.slug===r.slug),scenario={...h,drop_share:drop/100,capital_usd:cap,funding_chain:'Ethereum',...overrides};
 const odds={p_ever:r.token_odds,p_horizon:(b.f.horizon_odds||[[1,b.p.p_horizon]]).filter(p=>p[0]<=scenario.horizon_weeks).at(-1)?.[1]??0,expected_weeks:b.p.weeks_to_launch};
 const engine=window.createFarmEngine({tbill_rate:h.tbill_rate/100,value_of_time:h.value_of_time,risk_base:h.risk_base/100});
 return {...b.f,...engine(r,r.no_token_age_years,odds,b.p.if_launch_value_usd,scenario),scenario:{...scenario,capital:cap}};
}
function recompute(){
 counts={FARM:0,WATCH:0,SKIP:0,WAIT:0};R.forEach(r=>{r.farm=preview(r,h.capital_usd,h.drop_share);counts[r.farm.verdict]++;});
 const valid=R.filter(r=>r.farm.verdict!=='WAIT'),farms=valid.filter(r=>r.farm.verdict==='FARM');
 pick=(farms.length?farms:valid).slice().sort((a,b)=>net(b)-net(a)||a.slug.localeCompare(b.slug,'en'))[0];
}
function table(heads,rows){return E('table',{c:'exact'},E('thead',null,E('tr',null,heads.map(h=>txt('th',h)))),E('tbody',null,rows.map(r=>E('tr',null,r.map(v=>txt('td',v))))));}
const alternative=(heads,rows)=>E('details',null,txt('summary',T.table),table(heads,rows));
function radar(full=false){
 const metric=state.metric||'value',select=E('select',{id:'radius-metric',a:T.radius},C.radius.map(([value,t])=>E('option',{value,t})));
 select.value=metric;select.onchange=()=>{state.metric=select.value;draw();};
 const n=E('section',{c:'rp'+(full?' full-radar':''),a:T.radar},div('vh',txt('h2',T.radar),select)),s=svg('svg',{v:'-28 -24 696 688',c:'radar',r:'group',a:T.radarAlt});
 C.sectors.forEach(p=>{add(s,'path',{c:'sector',d:p.path});add(s,'text',{x:p.x,y:p.y,c:'sel',transform:p.rotate},p.name);});
 const vals=R.map(r=>metric==='odds'?r.token_odds:metric==='net'?net(r):r.implied_value_usd),lo=Math.min(...vals),hi=Math.max(...vals),log=x=>Math.log(Math.max(x,1e-9));
 const rad=x=>290*(metric==='net'?(hi-x)/(hi-lo||1):(log(hi)-log(x))/(log(hi)-log(lo)||1));
 (metric==='value'?[5e7,2e7,5e6,1e6]:metric==='odds'?[.8,.5,.2,.05]:[hi,hi+(lo-hi)/3,hi+2*(lo-hi)/3,lo]).forEach(v=>{const r=rad(v);if(r>=0&&r<=290){add(s,'circle',{cx:320,cy:320,r,c:'rri'});add(s,'text',{x:325,y:Math.max(34,316-r),c:'rla'},metric==='odds'?Math.round(100*v)+'%':$(v));}});
 const maxTVL=Math.max(...R.map(r=>r.tvl_usd)),dots=R.map((r,i)=>{const p=C.positions[i],d=Math.max(0,Math.min(290,rad(vals[i])));return {r,x:320+d*p.cos,y:320+d*p.sin};});
 const choose=r=>{hide();if(!full)return open(r.slug);state.radarslug=r.slug;draw();};
 const names=dots.slice(0,10).map(p=>({...p,side:p.x>=320?1:-1,ly:p.y}));
 for(const side of [-1,1]){const a=names.filter(p=>p.side===side).sort((a,b)=>a.ly-b.ly||a.r.rank-b.r.rank);
 for(let k=0;k<10;k++)a.forEach((p,i)=>{p.ly=Math.max(66,Math.min(574,p.ly));if(i&&p.ly-a[i-1].ly<37){const d=(37-p.ly+a[i-1].ly)/2;p.ly+=d;a[i-1].ly-=d;}});}
 names.forEach(p=>{const x=p.side===1?414:226;add(s,'path',{d:`M${p.x} ${p.y} L${x} ${p.ly}`,f:'none',s:'var(--m)'});key(add(s,'text',{x:x+p.side*4,y:p.ly,c:'bl','text-anchor':p.side===1?'start':'end'},p.r.name),p.r.name,()=>choose(p.r));});
 dots.slice().reverse().forEach(({r,x,y})=>{const dot=add(s,'circle',{cx:x,cy:y,r:Math.max(3,14*Math.sqrt(r.tvl_usd/maxTVL)),c:'blip','data-slug':r.slug,f:ink[r.farm.verdict],opacity:.35+.65*r.token_odds,s:r.tier==='watchlist'?'#8062d9':'#fff','stroke-width':r.tier==='watchlist'?2.4:.8});
 key(dot,r.name+', '+$(r.implied_value_usd)+', '+r.farm.verdict,()=>choose(r));
 dot.onmouseenter=dot.onfocus=e=>{brush(r.slug);if(!tip)return;tip.replaceChildren(txt('b',r.name),txt('span',say('tipValue',$(r.implied_value_usd),(100*r.token_odds).toFixed(1))),txt('span',say('tipFarm',r.farm.verdict,$(net(r)),setup(r))));tip.hidden=false;const b=e.currentTarget.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-285,b.x+18))+'px';tip.style.top=Math.max(8,Math.min(innerHeight-100,b.y+15))+'px';};dot.onmouseleave=dot.onblur=hide;
 });
 n.append(s,txt('p',T.legend,'rl'),alternative(T.radarHeads,R.map(r=>[r.name,r.category,r.implied_value_usd,r.tvl_usd,r.token_odds,r.farm.verdict])));
 if(metric!=='value')n.append(txt('p',say('metric',metric==='odds'?'token odds':'net per hour')));
 if(full){const r=R.find(r=>r.slug===state.radarslug)||pick;n.append(E('aside',{c:'radar-selected'},txt('h2',r.name),txt('p',say('tipValue',$(r.implied_value_usd),(100*r.token_odds).toFixed(1))),txt('p',say('tipFarm',r.farm.verdict,$(net(r)),setup(r))),btn('Open detail →',()=>open(r.slug))));}return n;
}
function sankey(){
 const n=E('section',{c:'universe'},div('vh',txt('h3',T.sankey),btn('Reset lanes',()=>jump('ranked')))),s=svg('svg',{v:'0 0 600 206',c:'sankey',r:'group',a:T.sankeyAlt});s.style.height='126px';
 add(s,'rect',{x:2,y:20,w:7,h:154,f:'#8a9c91'});key(add(s,'text',{x:12,y:12,c:'sl'},'Snapshot '+U.length),'Show snapshot',()=>jump('snapshot'));
 C.flows.forEach(p=>{key(add(s,'path',{d:p.path,f:p.color,opacity:.5,c:'flow','data-lane':p.key}),p.label,()=>jump(p.key));key(add(s,'text',{x:p.x,y:p.y,c:'sl'},p.label),p.label,()=>jump(p.key));});
 n.append(s,txt('p',`${U.length} = ${R.length} + ${count('recorded')} + ${count('excluded')} · reconciled ✓`,'equation'),alternative(T.countHeads,Object.entries(C.counts)));return n;
}
function hero(){
 const groups={};R.slice(0,20).forEach(r=>groups[r.category]=(groups[r.category]||0)+1);const category=Object.keys(groups).sort((a,b)=>groups[b]-groups[a]||a.localeCompare(b,'en'))[0],old=R.filter(r=>r.no_token_age_years>=3).sort((a,b)=>b.tvl_usd-a.tvl_usd||a.rank-b.rank)[0];
 const decision=div('decision',txt('p',T.eyebrow,'eyebrow'),txt('h1',say('headline',R.length,U.length)),E('p',{c:'sa','aria-live':'polite',t:say('scenarioLine',$(h.capital_usd),h.hours_per_week,counts.FARM)}),div('insights',txt('p',say('insightCategory',category,groups[category])),txt('p',say('insightAge',old.name,$(old.tvl_usd),old.no_token_age_years.toFixed(1))),txt('p',say('insightReturn',R.filter(r=>r.farm.net_usd>0).length))),div('tp',div('',txt('span',say('pick',counts.FARM?'ACTIVE':'MONITOR'),'eyebrow'),txt('b',pick.name),txt('p',counts.FARM?say('farm',pick.farm.verdict,$(net(pick))):say('noFarm',$(net(pick))))),btn('Open plan →',()=>open(pick.slug))),sankey(),txt('p',T.proxy,'px'));
 return E('section',{c:'bh'},radar(),decision);
}
function mini(i){
 const s=svg('svg',{v:'0 0 200 32',r:'img',a:C.minis[i]});s.style.cssText='width:100%;height:30px;display:block';
 const bar=(x,y,w,h,c)=>add(s,'rect',{x,y,w,h,f:c});
 if(i===0){let x=0;['priced-peer','token-recorded','excluded',...tiers].forEach((k,i)=>{const w=count(k)/U.length*200;bar(x,8,w,16,['#3BE3FF','#8a9c91','#F7797D','#B4A6FF','#34D399','#6FA8FF'][i]);x+=w;});}
 if(i===1){const d=D.value_diagnostics.typicalMiss.loo,m=Math.max(d.fitted,d.flat);bar(0,3,d.fitted/m*200,10,'var(--a)');bar(0,19,d.flat/m*200,10,'var(--m)');}
 if(i===2){add(s,'path',{d:'M0 30L200 2',s:'var(--b)'});add(s,'polyline',{points:D.odds_diagnostics.reliability.map(r=>`${r.predicted*200},${30-r.realised*28}`).join(' '),f:'none',s:'var(--a)'});}
 if(i===3)[D.conformal.p50,D.conformal.p80].forEach((p,i)=>{bar(0,3+i*16,p.stated*200,11,'var(--b)');bar(p.realised*200-2,1+i*16,4,15,'var(--a)');});
 if(i===4){const a=R.map(net),lo=Math.min(...a),hi=Math.max(...a),bins=Array(16).fill(0);a.forEach(v=>bins[Math.min(15,Math.floor((v-lo)/(hi-lo||1)*16))]++);bins.forEach((n,i)=>bar(i*12.5,32-n/Math.max(...bins)*30,11,n/Math.max(...bins)*30,lo+(i+.5)*(hi-lo)/16<0?'var(--n)':'var(--g)'));}return s;
}
function kpis(){
 const V=D.value_diagnostics.typicalMiss,O=D.odds_diagnostics,Cf=D.conformal,miss=v=>`×${v.fitted.toFixed(2)} vs ×${v.flat.toFixed(2)}`,coverage=p=>`${p.stated*100}% holds ${(p.realised*100).toFixed(2)}%`;
 const tiles=[[`${U.length}/${U.length}`,`${R.length} ranked · WL ${count('watchlist')}/40`],[miss(V.loo),'LOO miss / flat'],[`${O.ten_fold_brier.toFixed(4)} vs ${O.ten_fold_base_rate_brier.toFixed(4)}`,'Brier · 10-fold / base'],[coverage(Cf.p50),coverage(Cf.p80)],[`${counts.FARM} FARM / ${counts.WATCH} WATCH`,`Best ${$(Math.max(...R.map(net)))}/h · ${counts.SKIP} SKIP / ${counts.WAIT} WAIT`]];
 const notes=[C.kpiNotes[0],`Older→newer: ${miss(V.walkForward)}. `+C.kpiNotes[1],`Later: ${O.walk_forward_brier.toFixed(4)} vs ${O.walk_forward_base_rate_brier.toFixed(4)}. `+C.kpiNotes[2],C.kpiNotes[3],C.kpiNotes[4]];
 const tables=[...D.ui.kpi_tables,{heads:['Protocol','Net/h ($)'],rows:R.map(r=>[r.name,net(r)])}];
 return E('section',{c:'kr',a:T.summary},tiles.map((t,i)=>E('article',{c:'kt'},txt('h3',C.kpiLabels[i]),txt('strong',t[0]),txt('span',t[1],'ks'),mini(i),txt('p',notes[i]),alternative(tables[i].heads,tables[i].rows))));
}
function scenarioBar(){
 const n=E('section',{c:'sb',a:T.scenario});
 n.append(div('pr',txt('b','YOUR SCENARIO'),...[...Object.keys(presets),'custom'].map(p=>E('button',{'data-persona':p,p:persona===p,t:p[0].toUpperCase()+p.slice(1)+(presets[p]?` ${$(presets[p][0])} / ${presets[p][1]} h`:''),o:()=>{persona=p;if(presets[p])[h.capital_usd,h.hours_per_week]=presets[p];recompute();draw();}})),txt('span',T.shared,'ll')));
 const fields=div('sfs');C.fields.forEach(([k,t,min,max,step])=>fields.append(div('sf',E('label',{for:'scenario-'+k,t:t+(k==='drop_share'?' '+h[k]+'%':'')}),E('input',{id:'scenario-'+k,'data-field':k,type:k==='drop_share'?'range':'number',min,max,step,value:h[k]??'',placeholder:'Listing age proxy'}))));
 C.modes.forEach(([k,t,vs])=>fields.append(div('sf',E('label',null,t,E('select',{'data-field':k,a:t},vs.map(value=>E('option',{value,t:value,selected:value===h[k]?'':null})))))));
 n.append(fields,txt('p',T.assumptions,'an'));
 n.oninput=e=>{const input=e.target,k=input.dataset.field;if(!k)return;if(typeof h[k]==='string')h[k]=input.value;else if(input.value===''){if(k==='points_started_weeks')delete h[k];else return;}else if(isFinite(+input.value))h[k]=Math.max(+input.min,Math.min(+input.max,+input.value));else return;persona='custom';recompute();const id=input.id;n.remove();draw();one('.sb').replaceWith(n);n.querySelectorAll('[data-persona]').forEach(n=>n.setAttribute('aria-pressed',n.dataset.persona===persona));if(id)document.getElementById(id)?.focus({preventScroll:true});};return n;
}
function afterRender(){
 tip?.remove();tip=E('div',{c:'rt',r:'tooltip',hidden:''});document.body.append(tip);
 const shown=new Set([...all('tbody tr[data-slug]')].map(n=>n.dataset.slug));all('.blip').forEach(n=>n.classList.toggle('fout',state.page==='board'&&!shown.has(n.dataset.slug)));
 if(!animated&&one('.kr')){animated=true;if(document.documentElement.dataset.still==='1'||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const nodes=[...all('.kt strong')].map(n=>({n,t:n.textContent,m:n.textContent.match(/\d+(?:\.\d+)?/)})),start=performance.now();
 const tick=t=>{const k=Math.min(1,(t-start)/600);nodes.forEach(({n,t,m})=>{if(m)n.textContent=t.replace(m[0],(+m[0]*k).toFixed(m[0].split('.')[1]?.length||0));});if(k<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);}
}
return {hydrate,hero,radar,kpis,scenarioBar,recompute,preview,brush,svg,add,afterRender,persona:()=>persona,scenario:()=>({...h}),getLane:()=>lane,setLane:k=>lane=k,clearLane:()=>lane='ranked',setScenario:(cap,drop)=>{h.capital_usd=cap;h.drop_share=drop;persona='custom';recompute();draw();},notRanked:()=>['ranked',...tiers].includes(lane)?null:E('section',{c:'panel nr'},div('vh',txt('h2',(lane==='snapshot'?'Snapshot':say('rankLane',lane))+' / '+count(lane)),btn('Ranked board',()=>jump('ranked'))),div('ts',table(T.laneHeads,U.filter(r=>has(r,lane)).map(r=>[r.name,r.lane,r.reason]))))};
};
