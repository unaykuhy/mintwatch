window.createProtocolDetail=function(R,t){
'use strict';
const {el:E,fmt:F,data:D,rows:RS,svg:S,add:A}=t,U=D.universe,V=D.value_diagnostics,Q=D.evidence,f=R.farm,fs=f.scenario,M=D.ui.detail,cp=M.captions,hd=M.heads;
const T=(tag,text,c)=>E(tag,{t:text,c}),B=(c,...nodes)=>E('div',{c},...nodes),N=s=>T('p',s,'tiny'),K=(s,fn)=>E('button',{c:'tb',t:s,o:fn});
const AT=(heads,rows)=>E('table',null,E('thead',null,E('tr',null,heads.map(s=>T('th',s)))),E('tbody',null,rows.map(row=>E('tr',null,row.map(s=>T('td',s))))));
const C=(w,h)=>S('svg',{v:`0 0 ${w} ${h}`,r:'img'}),I=(s,x,y,X,Y)=>A(s,'line',{x1:x,y1:y,x2:X,y2:Y,s:'#899d92'}),J=(s,x,y,w,h,c)=>A(s,'rect',{x,y,w,h,f:c}),X=(s,x,y,v,anchor='middle')=>A(s,'text',{x,y,'text-anchor':anchor},v);
const H=(s,desc,heads,rows)=>{s.setAttribute('aria-label',desc);s.setAttribute('role',s.namespaceURI.includes('svg')?'img':'group');if(s.namespaceURI.includes('svg')){A(s,'title',{},heads[0]+' chart');A(s,'desc',{},desc+' Exact table follows.')}return E('figure',null,s,E('figcaption',null,N(desc)),E('details',null,T('summary',M.chartTable),AT(heads,rows)))};
const tv=R.tvl_usd,iv=R.implied_value_usd,log=Math.log,raw=U.find(p=>p.slug===R.slug),age=p=>p.listed_at?(Date.parse(D.as_of)-Date.parse(p.listed_at))/315576e5:null;
const Z=items=>items.map(({slug,distance:d})=>({p:U.find(p=>p.slug===slug),distance:d}));
function chart(key){const pool=D.ui.detailViews,d=pool.rows[R.slug][key],s=C(d.width,d.height);d.nodes.forEach(id=>A(s,...pool.nodes[id]));return H(s,key==='peers'?Q.peer_distance+' Bars = cap/TVL.':cp[key],hd[key],pool.tables[d.table]);}
function W(items,logged,desc){
 const s=C(560,174),lo=Math.min(0,...items.flatMap(p=>[p.start,p.end])),hi=Math.max(1,...items.flatMap(p=>[p.start,p.end]));
 const y=v=>130-105*(logged?Math.log1p(v)/Math.log1p(hi):(v-lo)/(hi-lo));
 items.forEach((p,i)=>{const x=12+i*536/items.length,Y=Math.min(y(p.start),y(p.end));I(s,x,y(0),x+30,y(0));J(s,x,Y,30,Math.max(2,Math.abs(y(p.start)-y(p.end))),i===items.length-1?'#43bce3':p.end>=p.start?'#39a77c':'#df7b6b');X(s,x+15,Math.max(12,Y-4),F(p.value));X(s,x+15,155,p.name)});
 return H(s,desc,hd.bridge,items.map(p=>[p.name,F(p.value)]));
}
const value=B('vf',T('b',F(iv)),chart('range')),bridge=chart('bridge');
const curve=chart('curve');
const rec=p=>/^(priced-peer|token-recorded)$/.test(p.lane),mm=U.filter(p=>p.lane!=='excluded'&&age(p)!==null&&Math.abs(log(p.tvl_usd/tv))<.75&&Math.abs(age(p)-(R.no_token_age_years||0))<1.5),rate=mm.filter(rec).length/(mm.length||1);
const ages=chart('ages');
const effects=chart('effects');
const odds=B('odds-grid',B('og',T('b',(100*R.token_odds).toFixed(1)+'%'),T('span','conditional odds')),effects,AT(hd.odds,f.odds_contributions.map(p=>[p.term,p.value,p.direction])),ages,N(`${(rate*100).toFixed(0)}% of ${mm.length} size/age peers record a token; listing-age proxy.`));
const tn=chart('tornado');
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
const pc=chart('peers');
const sim=B('si',Z(f.similar_pre_token).map(({p,distance:d})=>E('button',{c:'sc',o:()=>t.open(p.slug)},T('b',p.name),T('span',`${p.category} · ${F(p.tvl_usd)} · distance ${d.toFixed(2)}`))),N(Q.peer_distance));
const pr=B('rd',N(`${D.source} · ${D.as_of} · ${D.model_version} · SHA-256 ${D.run_hash}`),T('pre',JSON.stringify(raw,null,2)));
const visible=t.visible.some(p=>p.slug===R.slug)?t.visible:RS,index=visible.findIndex(p=>p.slug===R.slug),nav=B('dn',K('← '+(visible[index-1]?.name||'Top'),()=>visible[index-1]&&t.open(visible[index-1].slug)),E('button',{c:'close',t:'Close',o:t.close}),K((visible[index+1]?.name||'End')+' →',()=>visible[index+1]&&t.open(visible[index+1].slug)));
const hh=B('rh',f.rank_histogram.map(p=>E('i',{l:`Rank ${p.rank}: ${p.count} refits`,z:`height:${Math.max(2,28*p.count/Math.max(...f.rank_histogram.map(p=>p.count),1))}px`}))),head=E('header',{c:'dh'},B('',K(`Board / ${R.tier} / ${R.category}`,t.close),T('p',`RANK ${R.rank} / ${RS.length}`,'eyebrow'),B('pn',window.mwAvatar(R.name),T('h2',R.name)),T('p',`${R.category} · ${R.chains.join(', ')} · rank ${R.rank_range.join('–')} / ${D.bootstrap.replicates} refits`,'sub'),H(hh,'Bootstrap rank counts; value refits with fixed odds and listing-age proxy.',hd.ranks,f.rank_histogram.map(p=>[p.rank,p.count]))),nav);
const older=RS.filter(p=>p.no_token_age_years>=3).sort((a,b)=>b.tvl_usd-a.tvl_usd)[0];
const mods=[value,bridge,curve,odds,tn,verdict,costs,heat,farm,flags,pc,sim,pr];
return E('dialog',{c:'dv',r:'dialog','aria-modal':'true','aria-label':R.name,'data-slug':R.slug},head,T('p',`TVL ${F(tv)} · 7d ${R.change_7d??'n/a'}% · no token for ${R.no_token_age_years?.toFixed(1)??'unknown'} yr · listed ${raw.listed_at||'unknown'}. Listing-age proxy; conditional bands/ranks.`,'df'),mods.map((node,i)=>E('section',{c:'dsec d-'+M.classes[i]},T('h3',`D${i+2} · ${M.titles[i]}${i===8?' · '+plan.length+' STEPS / '+fs.horizon_weeks+' WEEKS':''}`),node)),E('section',{c:'dsec d-counter'},T('h3',M.counterTitle),older&&N(`${older.name}: no token recorded after ${older.no_token_age_years.toFixed(1)} listing-age years; ${F(older.tvl_usd)} TVL.`),N(`${(100*D.odds_diagnostics.event_rate).toFixed(1)}% cohort token rate; ${(100*rate).toFixed(0)}% among size/age peers. This page never says a token will launch.`)));
};
