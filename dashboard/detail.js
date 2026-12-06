window.createProtocolDetail=function(e,t){"use strict"
;const{el:a,fmt:n,data:o,rows:s,svg:r,add:i}=t,l=o.universe,c=l.find(t=>t.slug===e.slug),d=e.farm,p=e.implied_range,u=e.no_token_age_years,h=o.value_diagnostics,g=h.coefficients,m=new Set(h.excludedPeers.map(e=>e.slug)),_=l.filter(e=>"priced-peer"===e.lane&&!m.has(e.slug)),v=Math.log,f=e=>/^(priced-peer|token-recorded)$/.test(e.lane),$=e=>e.listed_at?(Date.parse(o.as_of)-Date.parse(e.listed_at))/315576e5:null,b=t=>Math.abs(v(t.tvl_usd/e.tvl_usd))+(t.category===e.category?0:1.5)+(t.chains.some(t=>e.chains.includes(t))?0:.5),x=(e,t)=>e.slice().sort((e,t)=>b(e)-b(t)||e.slug.localeCompare(t.slug,"en")).slice(0,t),y=(e,t,n="")=>a(e,{
t:t,c:n}),k=e=>y("p",e,"tiny"),E=(e,...t)=>a("div",{c:e},...t),w=(e,t,n)=>a("section",{c:"dsec d-"+n},y("h3",e),t),M=(e,t,a)=>r("svg",{
v:`0 0 ${e} ${t}`,r:"img",a:a}),S=(e,t,a,n,o="middle")=>i(e,"text",{x:t,y:a,"text-anchor":o},n),A=(e,t,a,n,o,s)=>i(e,"rect",{x:t,y:a,width:n,height:o,
fill:s,rx:2}),R=(e,t,a,n,o)=>i(e,"line",{x1:t,y1:a,x2:n,y2:o,s:"#a8bbb0"
}),C=d.rank_histogram,T=Math.max(...C.map(e=>e.count),1),L=E("rh",C.map(e=>a("i",{l:`Rank ${e.rank}:${e.count} refits`,
z:`height:${Math.max(2,e.count/T*28)}px`})));function F(e,t,a,o){
const s=M(a,156,o),r=e.flatMap(e=>[e.start,e.end]),i=Math.min(0,...r),l=Math.max(1,...r),c=a/e.length,d=e=>119-90*(t?Math.log1p(e)/Math.log1p(l):(e-i)/(l-i))
;return R(s,4,d(0),a-4,d(0)),e.forEach((t,a)=>{const o=a*c+12,r=Math.min(d(t.start),d(t.end));a&&R(s,o-c+30,d(e[a-1].end),o,d(e[a-1].end)),
A(s,o,r,30,Math.max(2,Math.abs(d(t.start)-d(t.end))),a===e.length-1?"#43bce3":t.end>=t.start?"#39a77c":"#df7b6b"),
S(s,o+15,Math.max(11,r-4),n(t.value)),S(s,o+15,137,t.name)}),E("",s,k(o))}const I=l.filter(t=>{const a=$(t)
;return null!==a&&"excluded"!==t.lane&&Math.abs(v(t.tvl_usd/e.tvl_usd))<.75&&Math.abs(a-(u||0))<1.5
}),N=I.length?I.filter(f).length/I.length:0,P=e.risk_flags.map(e=>E("rf",y("b","◇"),y("span",e.replace(/_/g," ")),y("i","Observed")))
;["Parent token link","Historical TVL volatility"].forEach(e=>P.push(E("rf mf",y("b","◇"),y("span",e),y("i","Not in snapshot"))))
;const V=x(_,8),D=Math.max(...V.map(e=>e.mcap_usd)),z=E("peer-list",V.map(e=>E("pw",y("b",e.name),y("span",`${e.category} · TVL ${n(e.tvl_usd)} · mcap ${n(e.mcap_usd)} · LOO log residual ${v(e.mcap_usd/o.evidence.predictions.find(t=>t.slug===e.slug).predicted).toFixed(2)}`),a("i",{
z:`width:${e.mcap_usd/D*100}%`
}))),k("Heuristic distance: |ln TVL ratio| + 1.5 category mismatch + 0.5 no shared chain. LOO errors differ from conformal residuals.")),O=x(l.filter(t=>/^(watchlist|early|off-list)$/.test(t.lane)&&t.slug!==e.slug),5),U=E("si",O.map(e=>a("button",{
type:"button",c:"sc",o:()=>t.open(e.slug)
},y("b",e.name),y("span",`${e.category} · ${n(e.tvl_usd)} · ${null===$(e)?"age n/a":$(e).toFixed(1)+"y"}`)))),{lane:H,reason:W,...j}=c
;let G=2166136261;for(const e of JSON.stringify(j))G=Math.imul(G^e.charCodeAt(0),16777619)
;const K=E("rd",k(`Source ${o.source} · ${o.as_of} · model ${o.model_version}`),k("Row FNV-1a:"+(G>>>0).toString(16).padStart(8,"0")),y("pre",JSON.stringify(j,null,2))),nav=t.visible.some(r=>r.slug===e.slug)?t.visible:s,index=nav.findIndex(r=>r.slug===e.slug),B=nav[index-1],J=nav[index+1],X=(e,n)=>a("button",{
c:"tb",t:n,o:()=>{e&&t.open(e.slug)}}),Y=E("dn",X(B,"← "+(B?.name||"Top")),a("button",{c:"close",type:"button",t:"Close",o:t.close
}),X(J,(J?.name||"End")+" →")),Z=a("header",{c:"dh"},E("",y("p",`RANK ${e.rank} / ${s.length} · ${e.tier}`,"eyebrow"),a("h2",{id:"detail-title",
t:e.name
}),y("p",`${e.category} · ${e.chains.join(",")} · Rank range ${e.rank_range.join("–")} across ${o.bootstrap.replicates} refits`,"sub"),L),Y),q=y("p",`TVL ${n(e.tvl_usd)} · 7d ${null===e.change_7d?"n/a":e.change_7d.toFixed(1)+"%"} · listed ${c.listed_at||"n/a"} · listing age ${null===u?"unknown":u.toFixed(1)+" years"}. No launch dates; bands and ranks are snapshot-conditional.`,"df"),Q=E("vf",y("b",n(e.implied_value_usd)),function(){
const t=M(440,58,"Implied value:outer 80%,inner 50%"),a=p.p10,o=Math.max(a+1,p.p90),s=e=>12+416*(e-a)/(o-a);return A(t,12,15,416,25,"#e6eee9"),
A(t,s(p.p25),15,Math.max(1,s(p.p75)-s(p.p25)),25,"#72bd9e"),i(t,"line",{x1:s(e.implied_value_usd),x2:s(e.implied_value_usd),y1:8,y2:47,s:"#123d2c",
"stroke-width":3}),S(t,12,55,n(a),"start"),S(t,428,55,n(o),"end"),t}(),k(`TVL × multiple × odds · P25 ${n(p.p25)} · P75 ${n(p.p75)}`)),ee={
WAIT:"7-day TVL crosses the exit rule.",SKIP:"Reward is below total costs.",FARM:"Clears the shared net threshold."
}[d.verdict]||"Positive net,below the hourly threshold.",te=E("vx",y("span",d.verdict,"verdict "+d.verdict.toLowerCase()),y("b",`${n(d.net_usd)} net · ${n(d.net_per_hour)}/h`),k(ee),k(`${n(d.scenario.capital_usd)} capital · ${d.scenario.horizon_weeks} weeks · ${(100*d.scenario.drop_share).toFixed(1)}% drop`)),ae=s.filter(e=>e.no_token_age_years>=3).sort((e,t)=>t.tvl_usd-e.tvl_usd)[0],ne=w("WHY IT MIGHT NEVER LAUNCH",E("counter-case",y("b",(100*o.odds_diagnostics.event_rate).toFixed(1)+"% snapshot cohort token rate"),y("span"," overall; size/age matched share:"+(100*N).toFixed(0)+"%."),y("p",ae?`${ae.name} has no token after ${ae.no_token_age_years.toFixed(1)} listing-age years at ${n(ae.tvl_usd)} TVL.`:"No long-listed comparison."),y("b","A token may never launch.","hl")),"counter"),oe=[["IMPLIED VALUE",Q,"value"],["VALUE BRIDGE",function(){
let t=e.tvl_usd;const a=["TVL","base","size","category","growth","if-launch","odds","implied"];return F(e.value_bridge.map((e,n)=>{
const o=void 0===e.factor?0:t;return t=void 0===e.factor?e.value:t*e.factor,{start:o,end:t,value:t,name:a[n]}
}),!0,560,"Fitted · log USD.")}(),"bridge"],["SIZE CURVE",function(){
const t=M(560,188,"Log TVL / mcap:peers,fit,miss band,target"),a=_.map(e=>v(e.tvl_usd)).concat(v(e.tvl_usd)),n=Math.min(...a),o=Math.max(...a),s=e=>42+(e-n)/(o-n||1)*500,r=t=>g.a+g.b*t+(g.categoryEffects[e.category]||0)+(g.growth||0)*(e.change_7d||0),l=v(h.typicalMiss.loo.fitted),c=_.map(e=>v(e.mcap_usd))
;c.push(r(n)-l,r(o)+l);const d=Math.min(...c),p=Math.max(...c),u=e=>154-(e-d)/(p-d||1)*130,m=(e,t)=>`${s(e)},${u(r(e)+t)}`;return R(t,42,154,542,154),
R(t,42,20,42,154),i(t,"polygon",{points:[m(n,-l),m(o,-l),m(o,l),m(n,l)].join(" "),f:"#b8dfcf",opacity:.42}),i(t,"polyline",{
points:[m(n,0),m(o,0)].join(" "),f:"none",s:"#167a58","stroke-width":2}),_.forEach(e=>i(t,"circle",{cx:s(v(e.tvl_usd)),cy:u(v(e.mcap_usd)),r:2.6,
f:"#899d91",opacity:.7})),x(_,5).forEach((e,a)=>{R(t,s(v(e.tvl_usd)),u(v(e.mcap_usd)),330,20+18*a);S(t,334,20+18*a,e.name.slice(0,20),"start")}),i(t,"text",{
x:s(v(e.tvl_usd)),y:u(r(v(e.tvl_usd)))+5,z:"fill:#bb5d40;font-size:18px"},"★"),S(t,292,181,"log TVL"),S(t,8,82,"log value"),
E("",t,k(`${_.length} peers · category fit · miss ×${h.typicalMiss.loo.fitted.toFixed(2)}. Not a confidence interval.`))
}(),"curve"],["LAUNCH ODDS",function(){const t=100*e.token_odds,n=Array(10).fill(0);l.filter(f).forEach(e=>{const t=$(e)
;null!==t&&n[Math.min(9,Math.floor(2*t))]++});const o=Math.max(...n,1),s=n.map((e,t)=>a("i",{
l:`${9===t?"≥4.5":t/2+"–"+(t+1)/2} listing-age years:${e}`,z:`height:${Math.max(2,e/o*24)}px`}));return E("odds-grid",a("div",{c:"og",z:"--odds:"+t+"%"
},y("b",t.toFixed(1)+"%"),y("span","conditional odds")),E("ots",d.odds_contributions.map(e=>E("",y("b",e.term),y("small"," "+e.value)))),E("ab",s),k(`${(100*N).toFixed(0)}% of ${I.length} size/age peers:token recorded.`),k("Peer listing ages; no launch dates."))
}(),"launch"],["SENSITIVITY · ±1 S.E.",function(){
const inputs={Intercept:1,"Log TVL":v(e.tvl_usd),["Category: "+e.category]:1,"7-day growth":e.change_7d||0};
return E("tornado",o.evidence.coefficients.filter(c=>c.term in inputs).map(c=>{
const delta=Math.abs(c.se*inputs[c.term]);
return E("pw",y("b",c.term),y("span",`${n(e.implied_value_usd*Math.exp(-delta))} – ${n(e.implied_value_usd*Math.exp(delta))}`));
}),k("One coefficient ±1 bootstrap s.e.; others and odds fixed. Correlation ignored."));
}(),"sensitivity"],["FARM VERDICT · SCENARIO",te,"verdict"],["COST WATERFALL",function(){
const e=d.costs,t=[["Drop",d.expected_drop_usd],["Gas",-e.gas_in_usd-e.gas_out_usd],["Bridge",-e.bridge_usd],["Slip",-e.slippage_usd],["T-bill",-d.opportunity_usd],["Risk",-d.risk_haircut_usd],["Net",d.net_usd]]
;let a=0;return F(t.map(([e,t],n)=>{const o=6===n?0:a;return a=6===n?t:a+t,{name:e,value:t,start:o,end:a}
}),!1,470,"Drop = fit × share; costs assumed.")}(),"cost"],["CAPITAL × DROP SHARE",function(){
const o=t.scenario(),s=e=>[...new Set(e)].sort((e,t)=>e-t),r=s([500,1e3,2500,5e3,1e4,25e3,5e4,1e5,5e5,o.capital_usd]),i=s([0,3,5,7,10,15,25,50,100,o.drop_share]),l=i.map(a=>r.map(n=>t.preview(e,n,a))),c=a("div",{
c:"hg",z:"--cols:"+r.length},y("span","Drop ↓ / Capital →","hlb"),r.map(e=>y("b",n(e),"hh")));i.forEach((e,s)=>{c.appendChild(y("b",e+"%","hh")),
r.forEach((r,i)=>{const d=l[s][i],p=d.net_usd>0,u=r===o.capital_usd&&e===o.drop_share,h=s>0&&l[s-1][i].net_usd>0!==p||i>0&&l[s][i-1].net_usd>0!==p
;c.appendChild(a("button",{type:"button",c:"hc "+(p?"positive":"negative")+(u?" here":"")+(h?" contour":""),"data-capital":r,"data-drop":e,
l:`${n(r)} capital · ${e}% drop · ${n(d.net_usd)} net · ${d.verdict}`,a:`Set capital ${n(r)} and drop share ${e} percent`,t:u?"●":h?"◇":"",
o:()=>t.setScenario(r,e)}))})})
;const p=d.break_even_drop_share_found?`Break-even drop ${(100*d.break_even_drop_share).toFixed(1)}% at ${n(o.capital_usd)}.`:"No break-even up to 100% drop."
;return E("hw",c,k("● active · ◇ break-even · click to recompute. "+p))
}(),"heat"],[`FARM PLAN · ${e.farm_plan.length} STEPS / ${d.scenario.horizon_weeks} WEEKS`,function(){
const t=window.farmPlan(e),o=d.scenario.horizon_weeks,s="radar-plan-"+e.slug,r=E("gantt",t.map((e,t)=>{let r=!1;try{r="1"===localStorage.getItem(s+"-"+t)
}catch{}const i=a("input",{type:"checkbox",checked:r?"checked":null,a:"Complete "+e.action});return i.addEventListener("change",()=>{try{
localStorage.setItem(s+"-"+t,i.checked?"1":"0")}catch{}}),E("g-row",i,y("span","W"+e.week,"week"),E("g-track",a("i",{
z:`left:${Math.min(94,e.week/o*100)}%`
})),E("g-copy",y("b",e.action),y("small",`${n(e.cost_usd)} · ${e.minutes} min · Gate:${e.gate}`)),y("p",e.why,"tiny g-why"))})),i=a("span",{c:"tiny",
"aria-live":"polite"}),l=(e,t)=>a("button",{c:"tb",t:e,o:t}),c=l("Export .ics",()=>{window.exportPlan(e),i.textContent="Calendar exported."
}),p=l("Copy checklist",()=>{const e=t.map(e=>`- [ ] W${e.week} ${e.action} — ${e.why} ($${e.cost_usd},${e.minutes} min; gate:${e.gate})`).join("\n")
;navigator.clipboard?.writeText?navigator.clipboard.writeText(e).then(()=>i.textContent="Checklist copied.",()=>i.textContent=e):i.textContent=e})
;return E("",r,E("pa",c,p,i))
}(),"gantt"],["EXIT RULES & RISK FLAGS",E("risk-list",P),"flags"],["NEAREST PRICED PEERS",z,"nearest"],["SIMILAR PRE-TOKEN PEERS",U,"similar"],["RAW DATA & PROVENANCE",K,"provenance"]]
;return a("dialog",{c:"dv",r:"dialog","aria-modal":"true","aria-labelledby":"detail-title","data-slug":e.slug
},Z,q,oe.map(([e,t,a],n)=>w(`D${n+2} · ${e}`,t,a)),ne)};
