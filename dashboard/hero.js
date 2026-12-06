window.createBoardHero=function(e,t){"use strict";let{el:a,fmt:r,openDetail:n,render:o}=t,l=e.rows,s=e.universe,i={explorer:[500,1],retail:[5e3,3],
serious:[5e4,6],whale:[5e5,10]},c=new URLSearchParams(location.hash.split("?")[1]||""),d=c.get("persona")||"retail";i[d]||"custom"===d||(d="retail")
;let u=i[d]||i.retail,h={capital_usd:u[0],hours_per_week:u[1],drop_share:7,horizon_weeks:12,value_of_time:25,tbill_rate:4.5,risk_base:12}
;Object.keys(h).forEach(e=>{let t=Number(c.get(e));c.has(e)&&isFinite(t)&&t>=0&&(h[e]=t)});let p,f,m,$="value",g="ranked",_={FARM:"#13976a",
WATCH:"#ce9b27",SKIP:"#cc6b5e",WAIT:"#5688b4"
},v=["Lending","DEX","Yield / vaults","RWA","Restaking","Derivatives","Risk curators","CDP / stable","Infrastructure","Other"],b=["watchlist","early","off-list"],k=l.map(e=>{
let t=Object.fromEntries(e.farm.parameters.map(e=>[e.name,e.value]));return{r:e,f:e.farm,o:{p_ever:e.token_odds,p_horizon:t.p_horizon,
expected_weeks:t.weeks_to_launch},v:t.if_launch_value_usd}}),x=(e,t,r)=>a(e,{text:t,c:r
}),y=e=>e.farm.net_per_hour,w=e=>e.implied_value_usd,M=e=>e.token_odds,A=e=>e.tvl_usd,C=e=>e.farm.verdict,E=(e,...t)=>a("div",{c:e
},...t),S=(e,t)=>a("button",{c:"tb",text:e,onclick:t
}),L=e=>document.querySelector(e),T=e=>document.querySelectorAll(e),R=e=>s.filter(t=>F(t,e)).length;function F(e,t){
return"snapshot"===t||("recorded"===t?/priced-peer|token-recorded/.test(e.lane):e.lane===t)}function I(e,t,a){let r=k.find(t=>t.r.slug===e.slug),n={
...{...h,drop_share:h.drop_share/100,funding_chain:"Ethereum"},capital_usd:t,drop_share:a/100},o=window.createFarmEngine({tbill_rate:h.tbill_rate/100,
value_of_time:h.value_of_time,risk_base:h.risk_base/100});return{...r.f,...o(e,e.no_token_age_years,r.o,r.v,n),scenario:{...n,capital:t}}}
function P(){p={FARM:0,WATCH:0,SKIP:0,WAIT:0},k.forEach(e=>{e.r.farm=I(e.r,h.capital_usd,h.drop_share),p[C(e.r)]++})
;let e=l.filter(e=>"WAIT"!==C(e)),t=e.filter(e=>"FARM"===C(e));f=(t.length?t:e).slice().sort((e,t)=>y(t)-y(e)||e.slug.localeCompare(t.slug,"en"))[0],
function(){let e=new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.hash.split("?")[1]||"")),persona:d,...h})
;history.replaceState(null,"","#/board?"+e)}()}function O(e,t,a){let r=document.createElementNS("http://www.w3.org/2000/svg",e)
;for(let e in t)r.setAttribute(e==='r'&&typeof t[e]==='number'?e:window.attrKey(e),t[e]);return void 0!==a&&(r.textContent=a),r}function W(e,t,a,r){let n=O(t,a,r)
;return e.appendChild(n),n}function H(e,t,a){e.tabIndex=0,e.role="button",e.ariaLabel=t,e.onclick=a,e.onkeydown=e=>{
"Enter"!==e.key&&" "!==e.key||(e.preventDefault(),a())}}function j(e){T(".brushed").forEach(e=>e.classList.remove("brushed")),
e&&T('[data-slug="'+CSS.escape(e)+'"]').forEach(e=>e.classList.add("brushed"))}function q(){j(null),m&&(m.hidden=!0)}function B(){let e=a("select",{
id:"radius-metric",a:"Radius metric"},["Implied value","Token odds","Net per hour"].map((e,t)=>a("option",{value:["value","odds","net"][t],text:e})))
;e.value=$,e.onchange=()=>{$=e.value,o()};let t=a("section",{c:"rp",a:"Protocol radar"},E("vh",x("h2","Pre-token field"),e)),s=O("svg",{
v:"0 0 640 640",c:"radar",r:"group",a:"Select protocol dot"}),i=2*Math.PI/v.length,c=290,d=(e,t)=>[320+e*Math.cos(t),320+e*Math.sin(t)]
;v.forEach((e,t)=>{let a=-Math.PI/2+t*i,r=a+i,n=(a+r)/2,[o,l]=d(308,n);W(s,"path",{c:"sector",
d:`M320 320 L${d(c,a).join(" ")} A290 290 0 0 1 ${d(c,r).join(" ")} Z`,f:t%2?"#f0f6f2":"#f9fcfa"}),W(s,"text",{x:o,y:l,c:"sel",
transform:`rotate(${180*n/Math.PI+(Math.cos(n)<0?180:0)} ${o} ${l})`},e)})
;let u=l.map(e=>"odds"===$?M(e):"net"===$?y(e):w(e)),h=Math.min(...u),p=Math.max(...u),f=e=>Math.log(Math.max(e,1e-9)),g=e=>c*("net"===$?(p-e)/(p-h||1):(f(p)-f(e))/(f(p)-f(h)||1))
;("value"===$?[5e7,2e7,5e6,1e6]:"odds"===$?[.8,.5,.2,.05]:[p,p+(h-p)/3,p+2*(h-p)/3,h]).forEach(e=>{let t=g(e);t>=0&&t<=c&&(W(s,"circle",{cx:320,
cy:320,r:t,c:"rri"}),W(s,"text",{x:325,y:Math.max(34,316-t),c:"rla"},"odds"===$?Math.round(100*e)+"%":r(e)))})
;let b=Math.max(...l.map(A)),k=l.map((e,t)=>{let a=-Math.PI/2+(function(e){
return[6,0,1,2,3,4,5,7,8][[/curator/,/lend|borrow/,/dex|liquidity/,/yield|vault|allocat|farm/,/rwa|real world/,/restak|staking/,/derivat|perp|option/,/cdp|stable/,/chain|bridge|infra|payment/].findIndex(t=>t.test(e.category.toLowerCase()))]??9
}(e)+.12+.76*function(e){let t=2166136261;for(let a=0;a<e.length;a++)t=Math.imul(t^e.charCodeAt(a),16777619);return(t>>>0)/4294967296
}(e.slug))*i,r=Math.max(0,Math.min(c,g(u[t])));return{r:e,x:320+r*Math.cos(a),y:320+r*Math.sin(a)}});return k.slice(0,10).forEach((e,t)=>{
let a=e.x>=320;W(s,"text",{x:a?440:170,y:85+46*t,c:"bl","text-anchor":a?"start":"end"},e.r.name).onclick=()=>n(e.r.slug)}),
k.slice().reverse().forEach(e=>{let t=e.r,a=W(s,"circle",{cx:e.x,cy:e.y,r:Math.max(3,14*Math.sqrt(A(t)/b)),c:"blip","data-slug":t.slug,f:_[C(t)],
opacity:.35+.65*M(t),s:"watchlist"===t.tier?"#8062d9":"#ffffff","stroke-width":"watchlist"===t.tier?2.4:.8});H(a,t.name+", "+r(w(t))+", "+C(t),()=>{
q(),n(t.slug)}),a.onmouseenter=a.onfocus=e=>function(e,t){if(j(e.slug),!m)return
;m.replaceChildren(x("b",e.name),x("span",`${r(w(e))} implied · ${(100*M(e)).toFixed(1)}% odds`),x("span",`${C(e)} · ${r(y(e))}/h`)),m.hidden=!1
;let a=t.currentTarget.getBoundingClientRect();m.style.left=Math.max(8,Math.min(innerWidth-285,a.x+18))+"px",
m.style.top=Math.max(8,Math.min(innerHeight-90,a.y+15))+"px"}(t,e),a.onmouseleave=a.onblur=q}),
t.append(s,x("p","Center=value · size=TVL · color=verdict · violet=watchlist · fade=low odds.","rl")),
"value"!==$&&t.appendChild(x("p","Closer = higher "+("odds"===$?"token odds.":"net per hour."),"mn")),t}function N(e){g=e,
t.state.tier=b.includes(e)?e:"all",o(),(L(".nr")||L(".filters"))?.scrollIntoView({block:"nearest",behavior:"instant"})}return{
clearLane:()=>g="ranked",radar:B,hero:function(){let e={};l.slice(0,20).forEach(t=>{e[t.category]=(e[t.category]||0)+1})
;let t=Object.keys(e).sort((t,a)=>e[a]-e[t]||t.localeCompare(a,"en"))[0],o=l.filter(e=>e.no_token_age_years>=3).sort((e,t)=>A(t)-A(e)||e.rank-t.rank)[0],i=l.filter(e=>e.farm.net_usd>0).length,c=E("decision"),d=e=>String(e).replace(/[&<>"]/g,e=>({
"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[e]))
;return c.innerHTML=`<p class=eyebrow>MINTWATCH</p>\n<h1>${l.length} / ${s.length} protocols have no token.</h1>\n<p class=sa aria-live="polite">${r(h.capital_usd)} · ${h.hours_per_week} h/week → ${p.FARM} worth farming.</p>\n<div class=insights><p>${d(t)}: ${e[t]} / top 20 implied values.</p>\n<p>${d(o.name)} · largest TVL aged ≥3y: ${r(A(o))}, ${o.no_token_age_years.toFixed(1)} years.</p>\n<p>${i} beat T-bill after fees and risk at your capital.</p></div>\n<div class=tp><div><span class=eyebrow>TOP PICK / ${p.FARM?"ACTIVE":"MONITOR"}</span>\n<b>${d(f.name)}</b><p>${p.FARM?`${C(f)} · ${r(y(f))}/h net`:`No FARM. Best net/h: ${r(y(f))}.`}</p></div><a href="#/p/${d(f.slug)}">Open plan →</a></div>`,
c.querySelector("a").onclick=e=>{e.preventDefault(),n(f.slug)},c.append(function(){let e=O("svg",{v:"0 0 600 126",c:"sankey",r:"group",
a:"Select lane to filter"
}),t=s.length,r=98/t,n=[["excluded","Excluded",R("excluded"),"#b7796c",[]],["recorded","Token recorded",R("recorded"),"#8a9c91",[]],["ranked","Pre-token",l.length,"#36a17a",[["watchlist","Watchlist"],["early","Early"],["off-list","Off-list"]]]]
;function o(t,a,r,n,o,l,s,i){let c=(t+a)/2;[W(e,"path",{
d:`M${t} ${r} C${c} ${r} ${c} ${n} ${a} ${n} L${a} ${n+o} C${c} ${n+o} ${c} ${r+o} ${t} ${r+o} Z`,fill:l,opacity:.5,c:"flow","data-lane":s
}),W(e,"text",{x:a+8,y:n+Math.max(7,o/2+4),c:"sl"},i)].forEach(e=>H(e,i,()=>N(s)))}let i=10,c=5,d=3;return(e=>{W(e,"rect",{x:2,y:10,width:7,height:98,
fill:"#8a9c91"})})(e),H(W(e,"text",{x:16,y:20,c:"sl"},"Snapshot "+t),"Show snapshot",()=>N("snapshot")),n.forEach(([e,t,a,n,l])=>{let s=a*r
;o(100,190,i,c,s,n,e,t+" "+a);let u=c;l.forEach(([e,t])=>{let a=R(e),l=a*r;o(325,420,u,d,l,"watchlist"===e?"#8062d9":n,e,t+" "+a),u+=l,
d+=Math.max(12,l)+1}),i+=s,c+=s+5}),a("section",{c:"universe"
},E("vh",x("h3","Universe reconciled."),S("Reset lanes",()=>N("ranked"))),e,x("p",`${t} = ${l.length} + ${R("recorded")} + ${R("excluded")} · reconciled`,"equation"))
}(),x("p","Listing age proxies missing launch dates. Bands and 200-refit ranks are snapshot-conditional, with no launch guarantee.","px")),
a("section",{c:"bh"},B(),c)},kpis:function(){
let t=e.value_diagnostics.typicalMiss,n=e.odds_diagnostics,o=e.conformal,i=Math.max(...l.map(y)),c=e=>`${100*e.stated}% holds ${(100*e.realised).toFixed(2)}%`,d=e=>`×${e.fitted.toFixed(2)} vs ×${e.flat.toFixed(2)}`,u=[["Coverage",`${s.length}/${s.length}`,`${l.length} ranked · WL ${l.filter(e=>"watchlist"===e.tier).length}/40`,"All protocols classified."],["Value model",d(t.loo),"LOO miss / flat",`Older→newer: ${d(t.walkForward)}.`],["Launch odds",`${n.ten_fold_brier.toFixed(4)} vs ${n.ten_fold_base_rate_brier.toFixed(4)}`,"Brier · 10-fold / base",`Later: ${n.walk_forward_brier.toFixed(4)} vs ${n.walk_forward_base_rate_brier.toFixed(4)}. Proxy outcomes.`],["Honest ranges",c(o.p50),`${c(o.p80)} · ${o.p50.count} held out`,"Listing-age proxy."],["Your scenario",`${p.FARM} FARM / ${p.WATCH} WATCH`,`Best ${r(i)}/h · ${p.SKIP} SKIP / ${p.WAIT} WAIT`,"Live inputs."]]
;return a("section",{c:"kr",a:"Model summary"},u.map(e=>a("article",{c:"kt"},x("h3",e[0]),x("strong",e[1]),x("span",e[2],"ks"),x("p",e[3]))))},
scenarioBar:function(){let e=a("section",{c:"sb",a:"Live farm scenario"})
;return e.innerHTML=`<div class=pr><b>YOUR SCENARIO</b>${Object.keys(i).concat("custom").map(e=>`<button data-persona=${e} aria-pressed=${d===e}>${e[0].toUpperCase()+e.slice(1)}${i[e]?` ${r(i[e][0])} / ${i[e][1]} h`:""}</button>`).join("")}<span class=ll>Shared farm.ts</span></div>\n<div class=sfs>${[["capital_usd","Capital ($)",0,1e9,100],["hours_per_week","Hours/week",0,168,.5],["drop_share","Farmer FDV share",0,100,.5],["horizon_weeks","Horizon (weeks)",1,520,1],["value_of_time","Value of time ($/h)",0,1e4,1],["tbill_rate","T-bill (%)",0,100,.1],["risk_base","Risk (%/year)*",0,100,.5]].map(([e,t,a,r,n])=>`<div class=sf><label for=scenario-${e}>${t}${"drop_share"===e?`<output>${h[e]}%</output>`:""}</label><input id=scenario-${e} data-field=${e} type="${"drop_share"===e?"range":"number"}" min=${a} max=${r} step=${n} value=${h[e]}></div>`).join("")}</div>\n<p class=an>*Assumed per protocol: base risk + age/TVL premiums; Ethereum funding; zero yield.</p>`,
e.onclick=e=>{let t=e.target.dataset.persona;t&&(d=t,i[t]&&([h.capital_usd,h.hours_per_week]=i[t]),P(),o())},e.oninput=e=>{
let t=e.target,a=t.dataset.field;a&&""!==t.value&&isFinite(+t.value)&&(h[a]=Math.max(+t.min,Math.min(+t.max,+t.value)),d="custom",function(){P()
;let e=document.activeElement.id,t=L(".ts")?.scrollTop||0,a=L(".sb");a.remove(),o(),L(".sb").replaceWith(a),
a.querySelectorAll("[data-persona]").forEach(e=>e.setAttribute("aria-pressed",e.dataset.persona===d)),
a.querySelector("output").textContent=h.drop_share+"%",document.getElementById(e)?.focus({preventScroll:!0}),L(".ts")&&(L(".ts").scrollTop=t)}())},e},
recompute:P,brush:j,notRanked:function(){if(["ranked",...b].includes(g))return null;let e=s.filter(e=>F(e,g));return a("section",{c:"panel nr"
},E("vh",x("h2",("snapshot"===g?"Snapshot":"Not ranked · "+g)+" / "+e.length),S("Ranked board",()=>N("ranked"))),E("ts",a("table",null,a("thead",null,a("tr",null,["Protocol","Lane","Written reason"].map(e=>x("th",e)))),a("tbody",null,e.map(e=>a("tr",null,x("td",e.name),x("td",e.lane),x("td",e.reason)))))))
},afterRender:function(){m&&m.remove(),m=a("div",{c:"rt",r:"tooltip",hidden:"hidden"}),document.body.appendChild(m)
;let e=new Set(Array.from(T("tbody tr[data-slug]")).map(e=>e.dataset.slug));T(".blip").forEach(t=>t.classList.toggle("fout",!e.has(t.dataset.slug)))},
scenario:()=>({...h}),preview:I,setScenario:function(e,t){h.capital_usd=e,h.drop_share=t,d="custom",P(),o()},svg:O,add:W}};
