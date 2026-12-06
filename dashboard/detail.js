window.createProtocolDetail=function(R,t){
'use strict';
const {el:E,fmt:F,data:D,rows:RS,svg:S,add:A}=t,U=D.universe,V=D.value_diagnostics,Q=D.evidence,f=R.farm,fs=f.scenario,M=D.ui.detail,cp=M.captions,hd=M.heads;
const T=(tag,text,c)=>E(tag,{t:text,c}),B=(c,...nodes)=>E('div',{c},...nodes),N=s=>T('p',s,'tiny'),K=(s,fn)=>E('button',{c:'tb',t:s,o:fn});
const AT=(heads,rows)=>E('table',null,E('thead',null,E('tr',null,heads.map(s=>T('th',s)))),E('tbody',null,rows.map(row=>E('tr',null,row.map(s=>T('td',s))))));
const C=(w,h)=>S('svg',{v:`0 0 ${w} ${h}`,r:'img'}),I=(s,x,y,X,Y)=>A(s,'line',{x1:x,y1:y,x2:X,y2:Y,s:'#899d92'}),J=(s,x,y,w,h,c)=>A(s,'rect',{x,y,w,h,f:c}),X=(s,x,y,v,anchor='middle')=>A(s,'text',{x,y,'text-anchor':anchor},v);
const H=(s,desc,heads,rows)=>{s.setAttribute('aria-label',desc);s.setAttribute('role',s.namespaceURI.includes('svg')?'img':'group');if(s.namespaceURI.includes('svg')){A(s,'title',{},heads[0]+' chart');A(s,'desc',{},desc+' Exact table follows.')}return E('figure',null,s,E('figcaption',null,N(desc)),E('details',null,T('summary',M.chartTable),AT(heads,rows)))};
const tv=R.tvl_usd,iv=R.implied_value_usd,log=Math.log,raw=U.find(p=>p.slug===R.slug),age=p=>p.listed_at?(Date.parse(D.as_of)-Date.parse(p.listed_at))/315576e5:null;
const Z=items=>items.map(({slug,distance:d})=>({p:U.find(p=>p.slug===slug),distance:d})),peers=U.filter(p=>p.lane==='priced-peer'&&!V.excludedPeers.some(x=>x.slug===p.slug)),rr=Z(f.nearest_priced);
function W(items,logged,desc){
 const s=C(560,174),lo=Math.min(0,...items.flatMap(p=>[p.start,p.end])),hi=Math.max(1,...items.flatMap(p=>[p.start,p.end]));
 const y=v=>130-105*(logged?Math.log1p(v)/Math.log1p(hi):(v-lo)/(hi-lo));
 items.forEach((p,i)=>{const x=12+i*536/items.length,Y=Math.min(y(p.start),y(p.end));I(s,x,y(0),x+30,y(0));J(s,x,Y,30,Math.max(2,Math.abs(y(p.start)-y(p.end))),i===items.length-1?'#43bce3':p.end>=p.start?'#39a77c':'#df7b6b');X(s,x+15,Math.max(12,Y-4),F(p.value));X(s,x+15,155,p.name)});
 return H(s,desc,hd.bridge,items.map(p=>[p.name,F(p.value)]));
}
const p=R.implied_range,range=C(440,66),scale=v=>12+416*(v-p.p10)/(p.p90-p.p10||1);
J(range,12,15,416,25,'#d6e5dd');J(range,scale(p.p25),15,scale(p.p75)-scale(p.p25),25,'#72bd9e');I(range,scale(iv),8,scale(iv),48);X(range,12,61,F(p.p10),'start');X(range,428,61,F(p.p90),'end');
const value=B('vf',T('b',F(iv)),H(range,cp.range,hd.range,Object.entries(p).filter(([k])=>k!=='coverage').map(([k,v])=>[k,F(v)])));
let run=tv;
const bridge=W(R.value_bridge.map((p,i)=>{const start=p.factor===undefined?0:run;run=p.factor===undefined?p.value:run*p.factor;return{name:M.bridgeSteps[i],start,end:run,value:run}}),true,cp.bridge);
const curve=(()=>{
 const c=V.coefficients,fit=x=>c.a+c.b*x+(c.categoryEffects[R.category]||0)+(c.growth||0)*(R.change_7d||0),xs=peers.map(p=>log(p.tvl_usd)).concat(log(tv)),lo=Math.min(...xs),hi=Math.max(...xs),band=log(V.typicalMiss.loo.fitted),ys=peers.map(p=>log(p.mcap_usd)).concat(fit(lo)-band,fit(hi)+band),min=Math.min(...ys),max=Math.max(...ys),x=v=>42+500*(v-lo)/(hi-lo||1),y=v=>152-132*(v-min)/(max-min||1),s=C(560,194);
 I(s,42,152,542,152);I(s,42,20,42,152);A(s,'polygon',{points:[[lo,-band],[hi,-band],[hi,band],[lo,band]].map(([a,b])=>[x(a),y(fit(a)+b)].join(',')).join(' '),f:'#b8dfcf',opacity:.5});I(s,x(lo),y(fit(lo)),x(hi),y(fit(hi)));
 peers.forEach(p=>A(s,'circle',{cx:x(log(p.tvl_usd)),cy:y(log(p.mcap_usd)),r:2.6,f:'#899d91'}));rr.slice(0,5).forEach(({p},i)=>{I(s,x(log(p.tvl_usd)),y(log(p.mcap_usd)),330,18+18*i);X(s,334,18+18*i,p.name,'start')});X(s,x(log(tv)),y(fit(log(tv)))+5,'★');X(s,280,188,'log TVL → / log market cap ↑');
 return H(s,cp.curve,hd.curve,peers.map(p=>[p.name,F(p.tvl_usd),F(p.mcap_usd)]));
})();
const rec=p=>/^(priced-peer|token-recorded)$/.test(p.lane),mm=U.filter(p=>p.lane!=='excluded'&&age(p)!==null&&Math.abs(log(p.tvl_usd/tv))<.75&&Math.abs(age(p)-(R.no_token_age_years||0))<1.5),rate=mm.filter(rec).length/(mm.length||1),bins=Array(10).fill(0);
U.filter(rec).forEach(p=>{const v=age(p);if(v!==null)bins[Math.min(9,v*2|0)]++});
const ages=H(B('ab',bins.map((v,j)=>E('i',{z:`height:${Math.max(2,24*v/Math.max(...bins,1))}px`,l:`${j/2}y: ${v}`}))),cp.ages,hd.ages,bins.map((v,j)=>[j===9?'≥4.5':`${j/2}–${(j+1)/2}`,v]));
const effects=(()=>{const rows=f.odds_effects||[],s=C(560,32+rows.length*26),max=Math.max(...rows.map(p=>Math.abs(p.value)),.01);I(s,310,6,310,rows.length*26+10);rows.forEach((p,i)=>{const y=24+i*26,w=Math.abs(p.value)/max*210;X(s,4,y,p.term,'start');J(s,p.value<0?310-w:310,y-12,w,15,p.value<0?'#df7b6b':'#39a77c')});return H(s,cp.effects,hd.effects,rows.map(p=>[p.term,p.value.toFixed(5)]))})();
const odds=B('odds-grid',B('og',T('b',(100*R.token_odds).toFixed(1)+'%'),T('span','conditional odds')),effects,AT(hd.odds,f.odds_contributions.map(p=>[p.term,p.value,p.direction])),ages,N(`${(rate*100).toFixed(0)}% of ${mm.length} size/age peers record a token; listing-age proxy.`));
const ip={Intercept:1,'Log TVL':log(tv),['Category: '+R.category]:1,'7-day growth':R.change_7d||0},sn=Q.coefficients.filter(c=>c.term in ip).map(c=>({name:c.term,delta:Math.abs(c.se*ip[c.term])})).sort((a,b)=>b.delta-a.delta).map(c=>({...c,low:iv*Math.exp(-c.delta),high:iv*Math.exp(c.delta)}));
const tn=(()=>{const s=C(560,42+sn.length*32),max=Math.max(...sn.map(p=>p.high),1),x=v=>180+360*v/max;sn.forEach((p,i)=>{const y=20+i*32;X(s,4,y+4,p.name,'start');J(s,x(p.low),y-7,Math.max(2,x(p.high)-x(p.low)),14,'#72bd9e');I(s,x(iv),y-10,x(iv),y+10)});return H(s,cp.tornado,hd.tornado,sn.map(p=>[p.name,F(p.low),F(p.high)]))})();
const verdict=B('vx',T('span',f.verdict,'verdict '+f.verdict.toLowerCase()),T('b',`${F(f.net_usd)} net · ${F(f.net_per_hour)}/h`),N(M.verdict[f.verdict]),N(`${F(fs.capital_usd)} · ${fs.horizon_weeks} wk · ${fs.drop_share*100}% drop. Costs/risk assumed.`));
let total=0;
const costs=W([['Drop',f.expected_drop_usd],['Gas',-f.costs.gas_in_usd-f.costs.gas_out_usd],['Bridge',-f.costs.bridge_usd],['Slip',-f.costs.slippage_usd],['T-bill',-f.opportunity_usd],['Risk',-f.risk_haircut_usd],['Net',f.net_usd]].map(([name,value],i)=>{const start=i===6?0:total;total=i===6?value:total+value;return{name,value,start,end:total}}),false,cp.costs);
const heat=(()=>{
 const sc=t.scenario(),unique=a=>[...new Set(a)].sort((a,b)=>a-b),cap=unique([500,2500,5000,25000,100000,500000,sc.capital_usd]),drop=unique([0,3,7,15,50,100,sc.drop_share]),vals=drop.map(d=>cap.map(c=>t.preview(R,c,d))),grid=B('hg',T('b','Drop ↓ / Capital →'),cap.map(c=>T('b',F(c))));grid.style.setProperty('--cols',cap.length);
 drop.forEach((d,j)=>{grid.append(T('b',d+'%'));cap.forEach((c,i)=>{const v=vals[j][i],on=c===sc.capital_usd&&d===sc.drop_share,edge=j>0&&(vals[j-1][i].net_usd>0)!==(v.net_usd>0)||i>0&&(vals[j][i-1].net_usd>0)!==(v.net_usd>0);grid.append(E('button',{c:'hc '+(v.net_usd>0?'positive':'negative')+(on?' here':'')+(edge?' contour':''),t:on?'●':edge?'◇':'',a:`${F(c)}, ${d}% drop, ${F(v.net_usd)} net, ${v.verdict}`,o:()=>t.setScenario(c,d)}))})});
 return B('hw',H(grid,cp.heat,hd.heat,drop.flatMap((d,j)=>cap.map((c,i)=>[c,d,vals[j][i].net_usd.toFixed(2),vals[j][i].verdict]))),N(cp.heat),N(f.break_even_drop_share_found?`Break-even drop ${(f.break_even_drop_share*100).toFixed(1)}%.`:'No break-even ≤100% drop.'));
})();
const plan=window.farmPlan(R),msg=E('span',{'aria-live':'polite',c:'tiny'}),gantt=B('gantt',plan.map((p,i)=>{
 const key=`radar-plan-${R.slug}-${i}`;let checked=false;try{checked=localStorage.getItem(key)==='1'}catch{}
 return B('g-row',E('input',{type:'checkbox',checked:checked?'':null,a:'Complete '+p.action,g:e=>{try{localStorage.setItem(key,e.target.checked?'1':'0')}catch{}}}),T('span','W'+p.week,'week'),B('g-track',E('i',{z:`left:${Math.min(94,p.week/fs.horizon_weeks*100)}%`})),B('g-copy',T('b',p.action),T('small',`${F(p.cost_usd)} · ${p.minutes} min · Gate: ${p.gate}`)),N(p.why));
}));
const farm=B('',gantt,B('pa',K('Export .ics',()=>window.exportPlan(R)),K('Copy checklist',()=>{const s=plan.map(p=>`- [ ] W${p.week} ${p.action} — ${p.why} (${F(p.cost_usd)}, ${p.minutes} min; gate: ${p.gate})`).join('\n');msg.textContent=s;navigator.clipboard?.writeText(s).then(()=>msg.textContent='Checklist copied.').catch(()=>{})}),msg));
const flags=B('risk-list',R.risk_flags.map(s=>B('rf',T('b','◇'),T('span',s.replaceAll('_',' ')),T('i','Observed'))),M.absent.map(s=>B('rf mf',T('span',s),T('i','Not in snapshot'))));
const pc=(()=>{const s=C(560,rr.length*26+18),max=Math.max(...rr.map(({p})=>p.mcap_usd/p.tvl_usd),1);rr.forEach(({p},i)=>{const y=20+i*26;X(s,4,y,p.name,'start');J(s,300,y-12,p.mcap_usd/p.tvl_usd/max*240,15,'#72bd9e')});return H(s,Q.peer_distance+' Bars = cap/TVL.',hd.peers,rr.map(({p})=>[p.name+' / '+p.category,F(p.tvl_usd),F(p.mcap_usd),(p.mcap_usd/p.tvl_usd).toFixed(3),log(p.mcap_usd/Q.predictions.find(v=>v.slug===p.slug).predicted).toFixed(3)]))})();
const sim=B('si',Z(f.similar_pre_token).map(({p,distance:d})=>E('button',{c:'sc',o:()=>t.open(p.slug)},T('b',p.name),T('span',`${p.category} · ${F(p.tvl_usd)} · distance ${d.toFixed(2)}`))),N(Q.peer_distance));
const pr=B('rd',N(`${D.source} · ${D.as_of} · ${D.model_version} · SHA-256 ${D.run_hash}`),T('pre',JSON.stringify(raw,null,2)));
const visible=t.visible.some(p=>p.slug===R.slug)?t.visible:RS,index=visible.findIndex(p=>p.slug===R.slug),nav=B('dn',K('← '+(visible[index-1]?.name||'Top'),()=>visible[index-1]&&t.open(visible[index-1].slug)),E('button',{c:'close',t:'Close',o:t.close}),K((visible[index+1]?.name||'End')+' →',()=>visible[index+1]&&t.open(visible[index+1].slug)));
const hh=B('rh',f.rank_histogram.map(p=>E('i',{l:`Rank ${p.rank}: ${p.count} refits`,z:`height:${Math.max(2,28*p.count/Math.max(...f.rank_histogram.map(p=>p.count),1))}px`}))),head=E('header',{c:'dh'},B('',K(`Board / ${R.tier} / ${R.category}`,t.close),T('p',`RANK ${R.rank} / ${RS.length}`,'eyebrow'),B('pn',window.mwAvatar(R.name),T('h2',R.name)),T('p',`${R.category} · ${R.chains.join(', ')} · rank ${R.rank_range.join('–')} / ${D.bootstrap.replicates} refits`,'sub'),H(hh,'Bootstrap rank counts; value refits with fixed odds and listing-age proxy.',hd.ranks,f.rank_histogram.map(p=>[p.rank,p.count]))),nav);
const older=RS.filter(p=>p.no_token_age_years>=3).sort((a,b)=>b.tvl_usd-a.tvl_usd)[0];
const mods=[value,bridge,curve,odds,tn,verdict,costs,heat,farm,flags,pc,sim,pr];
return E('dialog',{c:'dv',r:'dialog','aria-modal':'true','aria-label':R.name,'data-slug':R.slug},head,T('p',`TVL ${F(tv)} · 7d ${R.change_7d??'n/a'}% · no token for ${R.no_token_age_years?.toFixed(1)??'unknown'} yr · listed ${raw.listed_at||'unknown'}. Listing-age proxy; conditional bands/ranks.`,'df'),mods.map((node,i)=>E('section',{c:'dsec d-'+M.classes[i]},T('h3',`D${i+2} · ${M.titles[i]}${i===8?' · '+plan.length+' STEPS / '+fs.horizon_weeks+' WEEKS':''}`),node)),E('section',{c:'dsec d-counter'},T('h3',M.counterTitle),older&&N(`${older.name}: no token recorded after ${older.no_token_age_years.toFixed(1)} listing-age years; ${F(older.tvl_usd)} TVL.`),N(`${(100*D.odds_diagnostics.event_rate).toFixed(1)}% cohort token rate; ${(100*rate).toFixed(0)}% among size/age peers. This page never says a token will launch.`)));
};
