window.createProtocolDetail=function (r,ui) {
 'use strict';
 const {el:E,fmt:F,data:D,rows:R,svg:V,add:A}=ui,U=D.universe;
 const p=U.find(p=>p.slug === r.slug),f=r.farm,g=r.implied_range,age=r.no_token_age_years;
 const fit=D.value_diagnostics,c=fit.coefficients,ex=new Set(fit.excludedPeers.map(p=>p.slug));
 const pp=U.filter(p=>p.lane === 'priced-peer' && !ex.has(p.slug));
 const log=Math.log,mint='#39a77c',coral='#df7b6b',cyan='#43bce3';
 const token=p=>/^(priced-peer|token-recorded)$/.test(p.lane);
 const at=p=>p.listed_at ? (Date.parse(D.as_of) - Date.parse(p.listed_at)) / 31557600000 :null;
 const d=p=>Math.abs(log(p.tvl_usd / r.tvl_usd)) + (p.category === r.category ? 0 :1.5) + (p.chains.some(c=>r.chains.includes(c)) ? 0 :.5);
 const N=(s,n)=>s.slice().sort((a,b)=>d(a) - d(b) || a.slug.localeCompare(b.slug,'en')).slice(0,n);
 const T=(tag,text,cls='')=>E(tag,{text,class:cls});
 const P=text=>T('p',text,'tiny');
 const B=(cls,...kids)=>E('div',{class:cls},...kids);
 const sec=(title,body,cls)=>E('section',{class:'dsec d-' + cls},T('h3',title),body);
 const C=(w,h,label)=>V('svg',{viewBox:`0 0 ${w} ${h}`,role:'img','aria-label':label});
 const L=(n,x,y,text,anchor='middle')=>A(n,'text',{x,y,'text-anchor':anchor},text);
 const Q=(n,x,y,width,height,fill)=>A(n,'rect',{x,y,width,height,fill,rx:2});
 const I=(n,x1,y1,x2,y2)=>A(n,'line',{x1,y1,x2,y2,stroke:'#a8bbb0'});
 const hist=f.rank_histogram,max=Math.max(...hist.map(b=>b.count),1);
 const strip=B('rh',hist.map(b=>E('i',{title:`Rank ${b.rank}:${b.count} refits`,style:`height:${Math.max(2,b.count / max * 28)}px`})));
 function fan() {
  const n=C(440,58,'Implied value:outer 80%,inner 50%');
  const lo=g.p10,hi=Math.max(lo + 1,g.p90),x=v=>12 + 416 * (v - lo) / (hi - lo);
  Q(n,12,15,416,25,'#e6eee9');
  Q(n,x(g.p25),15,Math.max(1,x(g.p75) - x(g.p25)),25,'#72bd9e');
  A(n,'line',{x1:x(r.implied_value_usd),x2:x(r.implied_value_usd),y1:8,y2:47,stroke:'#123d2c','stroke-width':3});
  L(n,12,55,F(lo),'start'); L(n,428,55,F(hi),'end');
  return n;
 }
 function fall(ps,logs,width,caption) {
  const n=C(width,156,caption),vs=ps.flatMap(p=>[p.start,p.end]);
  const lo=Math.min(0,...vs),hi=Math.max(1,...vs),step=width / ps.length;
  const y=v=>119 - (logs ? Math.log1p(v) / Math.log1p(hi) :(v - lo) / (hi - lo)) * 90;
  I(n,4,y(0),width - 4,y(0));
  ps.forEach((p,i)=>{
   const x=i * step + 12,top=Math.min(y(p.start),y(p.end));
   if (i) I(n,x - step + 30,y(ps[i - 1].end),x,y(ps[i - 1].end));
   Q(n,x,top,30,Math.max(2,Math.abs(y(p.start) - y(p.end))),i === ps.length - 1 ? cyan :p.end >= p.start ? mint :coral);
   L(n,x + 15,Math.max(11,top - 4),F(p.value)); L(n,x + 15,137,p.name);
  });
  return B('',n,P(caption));
 }
 function bridge() {
  let total=r.tvl_usd;
  const names=['TVL','base','size','category','growth','if-launch','odds','implied'];
  return fall(r.value_bridge.map((b,i)=>{
   const start=b.factor === undefined ? 0 :total;
   total=b.factor === undefined ? b.value :total * b.factor;
   return {start,end:total,value:total,name:names[i]};
  }),true,560,'Fitted bridge · log scale · USD.');
 }
 function scatter() {
  const n=C(560,188,'Log TVL / mcap:peers,fit,miss band,target');
  const xs=pp.map(p=>log(p.tvl_usd)).concat(log(r.tvl_usd));
  const x0=Math.min(...xs),x1=Math.max(...xs),x=v=>42 + (v - x0) / (x1 - x0 || 1) * 500;
  const pred=v=>c.a + c.b * v + (c.categoryEffects[r.category] || 0) + (c.growth || 0) * (r.change_7d || 0);
  const miss=log(fit.typicalMiss.loo.fitted),ys=pp.map(p=>log(p.mcap_usd));
  ys.push(pred(x0) - miss,pred(x1) + miss);
  const y0=Math.min(...ys),y1=Math.max(...ys),y=v=>154 - (v - y0) / (y1 - y0 || 1) * 130;
  I(n,42,154,542,154); I(n,42,20,42,154);
  const point=(v,d)=>`${x(v)},${y(pred(v) + d)}`;
  A(n,'polygon',{points:[point(x0,-miss),point(x1,-miss),point(x1,miss),point(x0,miss)].join(' '),fill:'#b8dfcf',opacity:.42});
  A(n,'polyline',{points:[point(x0,0),point(x1,0)].join(' '),fill:'none',stroke:'#167a58','stroke-width':2});
  pp.forEach(p=>A(n,'circle',{cx:x(log(p.tvl_usd)),cy:y(log(p.mcap_usd)),r:2.6,fill:'#899d91',opacity:.7}));
  N(pp,5).forEach((p,i)=>L(n,x(log(p.tvl_usd)) + 10,y(log(p.mcap_usd)) - 8 - i * 2,p.name.slice(0,17),'start'));
  A(n,'text',{x:x(log(r.tvl_usd)),y:y(pred(log(r.tvl_usd))) + 5,style:'fill:#bb5d40;font-size:18px'},'★');
  L(n,292,181,'log TVL'); L(n,8,82,'log value');
  return B('',n,P(`${pp.length} peers · category fit · miss ×${fit.typicalMiss.loo.fitted.toFixed(2)}. Not a confidence interval.`));
 }
 const mm=U.filter(p=>{
  const a=at(p);
  return a !== null && p.lane !== 'excluded' && Math.abs(log(p.tvl_usd / r.tvl_usd)) < .75 && Math.abs(a - (age || 0)) < 1.5;
 });
 const rate=mm.length ? mm.filter(token).length / mm.length :0;
 function odds() {
  const pct=r.token_odds * 100,bins=Array(10).fill(0);
  U.filter(token).forEach(p=>{const a=at(p); if (a !== null) bins[Math.min(9,Math.floor(a * 2))]++;});
  const max=Math.max(...bins,1);
  const bars=bins.map((v,i)=>E('i',{title:`${i === 9 ? '≥4.5' :i / 2 + '–' + (i + 1) / 2} listing-age years:${v}`,style:`height:${Math.max(2,v / max * 24)}px`}));
  return B('odds-grid',E('div',{class:'og',style:'--odds:' + pct + '%'},T('b',pct.toFixed(1) + '%'),T('span','conditional odds')),
   B('ots',f.odds_contributions.map(t=>B('',T('b',t.term),T('small',t.value)))),B('ab',bars),
   P(`${(rate * 100).toFixed(0)}% of ${mm.length} size/age peers:token recorded.`),P('Bars:token-peer listing ages; no launch dates.'));
 }
 function tornado() {
  const ts=r.value_bridge.filter(b=>b.factor !== undefined && b.factor > 0).map(b=>({name:b.step,value:b.factor}));
  ts.sort((a,b)=>Math.abs(log(b.value)) - Math.abs(log(a.value)));
  const max=Math.max(...ts.map(t=>Math.abs(log(t.value))),1);
  return B('tornado',ts.map(t=>{
   const up=t.value >= 1,w=Math.abs(log(t.value)) / max * 48;
   return B('t-row',T('span',t.name),E('i',{class:up ? 'up' :'down',style:`left:${up ? 50 :50 - w}%;width:${w}%`}),T('b','×' + t.value.toPrecision(2)));
  }),P('Factors,not ±s.e. sensitivity; see Evidence for bootstrap s.e.'));
 }
 function costs() {
  const c=f.costs,ps=[['Drop',f.expected_drop_usd],['Gas',-c.gas_in_usd - c.gas_out_usd],['Bridge',-c.bridge_usd],['Slip',-c.slippage_usd],['T-bill',-f.opportunity_usd],['Risk',-f.risk_haircut_usd],['Net',f.net_usd]];
  let total=0;
  return fall(ps.map(([name,value],i)=>{
   const start=i === 6 ? 0 :total;
   total=i === 6 ? value :total + value;
   return {name,value,start,end:total};
  }),false,470,'Drop:fit × assumed share; costs:assumptions.');
 }
 function heatmap() {
  const s=ui.scenario(),uniq=a=>[...new Set(a)].sort((a,b)=>a - b);
  const caps=uniq([500,1000,2500,5000,10000,25000,50000,100000,500000,s.capital_usd]);
  const drops=uniq([0,3,5,7,10,15,25,50,100,s.drop_share]),hs=drops.map(d=>caps.map(c=>ui.preview(r,c,d)));
  const grid=E('div',{class:'hg',style:'--cols:' + caps.length},T('span','Drop ↓ / Capital →','hlb'),caps.map(c=>T('b',F(c),'hh')));
  drops.forEach((d,j)=>{
   grid.appendChild(T('b',d + '%','hh'));
   caps.forEach((c,i)=>{
    const f=hs[j][i],hot=f.net_usd > 0,here=c === s.capital_usd && d === s.drop_share;
    const edge=j > 0 && (hs[j - 1][i].net_usd > 0) !== hot || i > 0 && (hs[j][i - 1].net_usd > 0) !== hot;
    grid.appendChild(E('button',{type:'button',class:'heat-cell ' + (hot ? 'positive' :'negative') + (here ? ' here' :'') + (edge ? ' contour' :''),
     'data-capital':c,'data-drop':d,title:`${F(c)} capital · ${d}% drop · ${F(f.net_usd)} net · ${f.verdict}`,
     'aria-label':`Set capital ${F(c)} and drop share ${d} percent`,text:here ? '●' :edge ? '◇' :'',onclick:()=>ui.setScenario(c,d)}));
   });
  });
  const be=f.break_even_drop_share_found ? `Break-even drop ${(f.break_even_drop_share * 100).toFixed(1)}% at ${F(s.capital_usd)}.` :'No break-even up to 100% drop.';
  return B('heat-wrap',grid,P('● active · ◇ break-even · click to recompute. ' + be));
 }
 function plan() {
  const steps=r.farm_plan,hz=f.scenario.horizon_weeks,key='radar-plan-' + r.slug;
  const list=B('gantt',steps.map((p,i)=>{
   let done=false;
   try {done=localStorage.getItem(key + '-' + i) === '1';} catch (_) {}
   const cb=E('input',{type:'checkbox',checked:done ? 'checked' :null,'aria-label':'Complete ' + p.action});
   cb.addEventListener('change',()=>{try {localStorage.setItem(key + '-' + i,cb.checked ? '1' :'0');} catch (_) {}});
   return B('g-row',cb,T('span','W' + p.week,'week'),B('g-track',E('i',{style:`left:${Math.min(94,p.week / hz * 100)}%`})),
    B('g-copy',T('b',p.action),T('small',`${F(p.cost_usd)} · ${p.minutes} min · Gate:${p.gate}`)),T('p',p.why,'tiny g-why'));
  }));
  const status=E('span',{class:'tiny','aria-live':'polite'});
  const button=(text,onclick)=>E('button',{class:'text-button',text,onclick});
  const exp=button('Export .ics',()=>{
   const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Token Radar//Plan//EN'];
   steps.forEach((p,i)=>{
    const day=new Date(Date.parse(D.as_of + 'T00:00:00Z') + p.week * 604800000).toISOString().slice(0,10).replace(/-/g,'');
    lines.push('BEGIN:VEVENT',`UID:${r.slug}-${i}@token-radar`,'DTSTART;VALUE=DATE:' + day,'SUMMARY:' + p.action.replace(/[,;\\]/g,' '),'DESCRIPTION:' + p.why.replace(/[,;\\]/g,' '),'END:VEVENT');
   });
   lines.push('END:VCALENDAR');
   const a=document.createElement('a'),url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}));
   a.href=url; a.download=r.slug + '-plan.ics'; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
   status.textContent='Calendar exported.';
  });
  const copy=button('Copy checklist',()=>{
   const v=steps.map(p=>`- [ ] W${p.week} ${p.action} — ${p.why} ($${p.cost_usd},${p.minutes} min; gate:${p.gate})`).join('\n');
   if (navigator.clipboard?.writeText) navigator.clipboard.writeText(v).then(()=>status.textContent='Checklist copied.',()=>status.textContent=v);
   else status.textContent=v;
  });
  return B('',list,B('pa',exp,copy,status));
 }
 const flags=r.risk_flags.map(v=>B('rf',T('b','◇'),T('span',v.replace(/_/g,' ')),T('i','Observed')));
 ['Parent token link','Historical TVL volatility'].forEach(v=>flags.push(B('rf muted-flag',T('b','◇'),T('span',v),T('i','Not in snapshot'))));
 const close=N(pp,8),mc=Math.max(...close.map(p=>p.mcap_usd));
 const cards=B('peer-list',close.map(p=>B('pw',T('b',p.name),T('span',`${p.category} · TVL ${F(p.tvl_usd)} · mcap ${F(p.mcap_usd)} · ${(p.mcap_usd / p.tvl_usd).toFixed(2)}×`),E('i',{style:`width:${p.mcap_usd / mc * 100}%`}))),P('Held-out predictions:see Evidence.'));
 const similar=N(U.filter(p=>/^(watchlist|early|off-list)$/.test(p.lane) && p.slug !== r.slug),5);
 const sims=B('si',similar.map(p=>E('button',{type:'button',class:'sc',onclick:()=>ui.open(p.slug)},T('b',p.name),T('span',`${p.category} · ${F(p.tvl_usd)} · ${at(p) === null ? 'age n/a' :at(p).toFixed(1) + 'y'}`))));
 const {lane:_lane,reason:_reason,...raw}=p;
 let hash=2166136261;
 for (const c of JSON.stringify(raw)) hash=Math.imul(hash ^ c.charCodeAt(0),16777619);
 const source=B('rd',P(`Source ${D.source} · ${D.as_of} · model ${D.model_version}`),P('Row FNV-1a:' + (hash >>> 0).toString(16).padStart(8,'0')),T('pre',JSON.stringify(raw,null,2)));
 const prev=R[r.rank - 2],next=R[r.rank];
 const nb=(p,text)=>E('button',{class:'text-button',text,onclick:()=>{if (p) ui.open(p.slug);}});
 const nav=B('dn',nb(prev,'← ' + (prev?.name || 'Top')),E('button',{class:'close',type:'button',text:'Close',onclick:ui.close}),nb(next,(next?.name || 'End') + ' →'));
 const head=E('header',{class:'dh'},B('',T('p',`RANK ${r.rank} / ${R.length} · ${r.tier}`,'eyebrow'),E('h2',{id:'detail-title',text:r.name}),T('p',`${r.category} · ${r.chains.join(',')} · Rank range ${r.rank_range.join('–')} across ${D.bootstrap.replicates} refits`,'sub'),strip),nav);
 const facts=T('p',`TVL ${F(r.tvl_usd)} · 7d ${r.change_7d === null ? 'n/a' :r.change_7d.toFixed(1) + '%'} · listed ${p.listed_at || 'n/a'} · no token for ${age === null ? 'unknown' :age.toFixed(1) + ' years (listing-age proxy)'}. No launch dates; bands and ranks are snapshot-conditional.`,'df');
 const value=B('vf',T('b',F(r.implied_value_usd)),fan(),P(`TVL × multiple × odds · P25 ${F(g.p25)} · P75 ${F(g.p75)}`));
 const reason={WAIT:'7-day TVL crosses the exit rule.',SKIP:'Reward is below total costs.',FARM:'Clears the shared net threshold.'}[f.verdict] || 'Positive net,below the hourly threshold.';
 const verdict=B('verdict-box',T('span',f.verdict,'verdict ' + f.verdict.toLowerCase()),T('b',`${F(f.net_usd)} net · ${F(f.net_per_hour)}/h`),P(reason),P(`${F(f.scenario.capital_usd)} capital · ${f.scenario.horizon_weeks} weeks · ${(f.scenario.drop_share * 100).toFixed(1)}% drop`));
 const old=R.filter(p=>p.no_token_age_years >= 3).sort((a,b)=>b.tvl_usd - a.tvl_usd)[0];
 const counter=sec('WHY IT MIGHT NEVER LAUNCH',B('counter-case',T('b',(D.odds_diagnostics.event_rate * 100).toFixed(1) + '% snapshot cohort token rate'),
  T('span',' overall; size/age matched share:' + (rate * 100).toFixed(0) + '%.'),
  T('p',old ? `${old.name} has no token after ${old.no_token_age_years.toFixed(1)} listing-age years at ${F(old.tvl_usd)} TVL.` :'No long-listed comparison.'),T('b','A token may never launch.','hl')),'counter');
 const sections=[
  ['IMPLIED VALUE',value,'value'],['VALUE BRIDGE',bridge(),'bridge'],['SIZE CURVE',scatter(),'curve'],['LAUNCH ODDS',odds(),'launch'],
  ['VALUE FACTORS',tornado(),'sensitivity'],['FARM VERDICT · SCENARIO',verdict,'verdict'],['COST WATERFALL',costs(),'cost'],
  ['CAPITAL × DROP SHARE',heatmap(),'heat'],[`FARM PLAN · ${r.farm_plan.length} STEPS / ${f.scenario.horizon_weeks} WEEKS`,plan(),'gantt'],
  ['EXIT RULES & RISK FLAGS',B('risk-list',flags),'flags'],['NEAREST PRICED PEERS',cards,'nearest'],
  ['SIMILAR PRE-TOKEN PEERS',sims,'similar'],['RAW DATA & PROVENANCE',source,'provenance']
 ];
 return E('aside',{class:'detail-view',role:'dialog','aria-modal':'true','aria-labelledby':'detail-title','data-slug':r.slug},head,facts,
  sections.map(([title,body,cls],i)=>sec(`D${i + 2} · ${title}`,body,cls)),counter);
};
