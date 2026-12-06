window.createFarmBook=function(e,t){const{el:a,fmt:o,scenario:n,base:b,go:i}=t,s=e.rows,l=(e,t)=>a(e,{t:t}),c=(e,t)=>a("button",{t:e,
o:t}),p=Object.fromEntries(s[0].farm.parameters.map(e=>[e.name,e.value]));let u=s.map(e=>e.slug),d={capital:n().capital_usd,
hours:n().hours_per_week,positions:4,protocol:25,chain:50,min:p.value_of_time_usd_per_hour}
;const h=(e,t)=>e.reduce((e,a)=>e+t(a),0),m=e=>h(e.farm_plan.filter(e=>!e.week),e=>e.minutes/60),f=e=>h(e.farm_plan.filter(e=>e.week>0),e=>e.minutes/60)/n().horizon_weeks
;function _(){const e=n(),t=s.filter(e=>u.includes(e.slug)).sort((e,t)=>e.slug<t.slug?-1:1),a=[],o={},r=[],i=d.capital/100;let l=d.capital
;function c(t,a){const o=Object.fromEntries(t.farm.parameters.map(e=>[e.name,e.value]));return window.createFarmEngine({tbill_rate:e.tbill_rate/100,
value_of_time:e.value_of_time,risk_base:e.risk_base/100})(t,t.no_token_age_years,{p_ever:t.token_odds,p_horizon:o.p_horizon,
expected_weeks:o.weeks_to_launch},o.if_launch_value_usd,{...e,capital_usd:a,drop_share:e.drop_share/100,
hours_per_week:f(t)+(Math.max(m(t),p.setup_hours)-p.setup_hours)/e.horizon_weeks,funding_chain:"Ethereum"})}for(let e=0;e<1e3&&l>1e-7&&i>0;e++){let e
;for(const n of t){const t=a.find(e=>e.r===n),r=n.chains[0]||"Unknown",s=t?.capital||0
;if(!t&&(a.length>=d.positions||m(n)>d.hours||m(n)+f(n)+h(a,e=>m(e.r)+f(e.r))>d.hours))continue
;const p=Math.min(i,l,d.capital*d.protocol/100-s,d.capital*d.chain/100-(o[r]||0));if(p<1e-7)continue;const u=c(n,s+p),_=u.net_usd-(t?.f.net_usd||0)
;"WAIT"===u.verdict||u.net_per_hour<d.min||_<=0||(!e||_/p>e.score)&&(e={r:n,old:t,chain:r,d:p,f:u,score:_/p})}if(!e)break
;const{r:n,old:s,chain:p,d:u,f:_}=e;let k=s;if(!k){let e=0;for(;(r[e]||0)+m(n)>d.hours;)e++;r[e]=(r[e]||0)+m(n),k={r:n,capital:0,start:e},a.push(k)}
k.capital+=u,k.f=_,o[p]=(o[p]||0)+u,l-=u}const _=d.capital-l,k=h(a,e=>e.f.net_usd),w=n().tbill_rate/100*e.horizon_weeks/p.weeks_per_year;return{
a:a.sort((e,t)=>t.capital-e.capital||(e.r.slug<t.r.slug?-1:1)),left:l,deployed:_,net:k,tbill:d.capital*w,return:k+d.capital*w,hours:h(a,e=>e.f.hours),
chains:o}}function P(e,c=e.farm.scenario.capital_usd){return e.farm_plan.map(t=>({...t,week:Math.min(t.week,n().horizon_weeks),action:t.action.replace("At week "+b.horizon_weeks,"At week "+n().horizon_weeks).replaceAll("$"+Math.round(b.capital_usd),"$"+Math.round(c))}))}
function k(e){const t=e.a.flatMap(e=>P(e.r,e.capital).map(t=>({week:e.start+t.week,t:e.r.name+": "+t.action,description:t.why+" Gate: "+t.gate,
minutes:t.minutes,id:e.r.slug+"-"+t.step})));return t.length||t.push({week:0,t:"Review unallocated Farm Book capital",
description:"No eligible positive-net position. Recheck labelled assumptions before allocating.",minutes:0,id:"review"}),t}function w(e,t,o){
const n=a("a",{href:URL.createObjectURL(new Blob([t],{type:o})),download:e});n.click(),setTimeout(()=>URL.revokeObjectURL(n.href),1e3)}function g(t){
const a=e=>e.replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/[,;]/g,"\\$&"),o=t=>new Date(Date.parse(e.as_of+"T00:00:00Z")+6048e5*t).toISOString().slice(0,10).replaceAll("-",""),n=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//MINTWATCH//Farm Book//EN","CALSCALE:GREGORIAN"]
;for(const e of k(t))n.push("BEGIN:VEVENT","UID:"+e.id+"@mintwatch","DTSTAMP:"+o(0)+"T000000Z","DTSTART;VALUE=DATE:"+o(e.week),"SUMMARY:"+a(e.t),"DESCRIPTION:"+a(e.description),"END:VEVENT")
;return n.push("END:VCALENDAR"),n.map(e=>{let t="",a=0;for(const o of e){let e=(new TextEncoder).encode(o).length;a+e>73&&(t+="\r\n ",a=1),t+=o,a+=e}
return t}).join("\r\n")+"\r\n"}return window.farmPlan=P,window.exportPlan=e=>w(e.slug+"-plan.ics",g({a:[{r:e,capital:e.farm.scenario.capital_usd,start:0}]
}),"text/calendar"),{page:function(){const e=_(),t=a("section",{c:"mp book"
},l("h2","Farm Book"),l("p","Expected values, not forecasts. Assumptions are labelled; change them above."));t.append(a("div",{c:"filters"
},...Object.entries(d).map(([e,t])=>a("label",null,{capital:"Total capital ($)",hours:"Hours/week",positions:"Max positions",
protocol:"Max % per protocol",chain:"Max % per chain",min:"Minimum net/h ($)"}[e]+" · assumption",a("input",{type:"number",min:0,
max:["protocol","chain"].includes(e)?100:"positions"===e?s.length:"hours"===e?168:1e9,value:t,a:"Book "+e,g:t=>{
d[e]=Math.max(0,Math.min(+t.target.max,+t.target.value||0)),"positions"===e&&(d[e]=Math.floor(d[e])),i("book")}}))))),
t.append(l("p",`${u.length} candidates · ${e.a.length} positions · ${o(e.deployed)} allocated · ${o(e.left)} reserve · ${e.hours.toFixed(2)} hours`),l("p",`Excess net ${o(e.net)}; return ${o(e.return)} vs T-bill ${o(e.tbill)} on ${o(d.capital)}. Reserve yield assumed; net deducts opportunity cost.`),l("p",`Greedy ${o(d.capital/100)} increments; slug ties. Share=C×H/[TVL×(listing weeks+expected weeks)+C×H]. Listing age proxies missing launch dates. Time uses plan minutes.`))
;const n=a("div",{c:"alloc",a:"Allocation treemap"});[...e.a.map(e=>({name:e.r.name,value:e.capital,color:{FARM:"#b9e5d1",WATCH:"#f4dfa6"
}[e.f.verdict],label:e.r.category})),{name:"Reserve",value:e.left,color:"#dfe7e1",label:"T-bill proxy"
}].filter(e=>e.value>0).forEach(e=>n.append(a("div",{z:`flex:${e.value};background:${e.color}`,l:e.label,t:e.name+" "+o(e.value)}))),t.append(n),
t.append(a("table",{c:"exact"
},a("thead",null,a("tr",null,["Protocol","Allocation","Expected net","Net/h","Setup time","Start week"].map(e=>l("th",e)))),a("tbody",null,e.a.map(e=>a("tr",null,[e.r.name,o(e.capital),o(e.f.net_usd),o(e.f.net_per_hour),m(e.r).toFixed(2)+" h","W"+e.start].map(e=>l("td",e)))))),l("p",e.a.length?"Caps use the first listed chain.":"No positive-net positions. Change assumptions or caps; cash stays in reserve."))
;for(const[a,n]of[["Chain",e=>e.r.chains[0]||"Unknown"],["Category",e=>e.r.category]])t.append(l("p",a+": "+[...new Set(e.a.map(n))].map(t=>t+" "+o(h(e.a.filter(e=>n(e)===t),e=>e.capital))).join(" · ")))
;t.append(c("Export .ics",()=>w("farm-book.ics",g(e),"text/calendar")),l("h3","Combined calendar · weeks from snapshot"))
;const r=Math.max(1,...k(e).map(e=>e.week));for(const o of k(e))t.append(a("div",{c:"book-event"},l("span","W"+o.week+" · "+o.t),a("div",{c:"g-track"
},a("i",{z:"left:"+Math.min(94,o.week/r*94)+"%"}))));return t},solve:_,calendar:g,download:w,send:e=>{u=e.map(e=>e.slug),i("book")}}};
