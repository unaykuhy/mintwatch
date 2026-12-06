window.createEvidence=function(e,t){"use strict"
;const{el:a,fmt:r,svg:n,add:o}=t,s=e.value_diagnostics,i=e.odds_diagnostics,d=e.evidence,l=e.rows,c=(e,t)=>a(e,{text:t
}),m=(e,t,a,r,n,s="#8fa99b")=>o(e,"line",{x1:t,y1:a,x2:r,y2:n,stroke:s}),p=(e,t,a,r)=>o(e,"text",{x:t,y:a},r),h=(e,t,a)=>o(e,"circle",{cx:t,cy:a,r:3,
f:"#14966b"}),f=(e=180)=>n("svg",{v:`0 0 540 ${e}`,r:"img"}),u=e=>(100*e).toFixed(2)+"%";function b(e){
const t=[...new Set(e.flatMap(Object.keys))],r=a("table",{c:"exact",hidden:""
},a("thead",null,a("tr",null,t.map(e=>c("th",e)))),a("tbody",null,e.map(e=>a("tr",null,t.map(t=>c("td",String(e[t]??"")))))))
;return a("div",null,a("button",{t:"Show table","aria-expanded":"false",o:e=>{r.hidden=!r.hidden,
e.target.textContent=r.hidden?"Show table":"Hide table",e.target.setAttribute("aria-expanded",String(!r.hidden))}}),r)}function g(e,t,r,n){
return r.setAttribute("aria-label",e),a("section",{c:"dsec e-card"},c("h3",e),c("p",t),r,b(n))}function _(e){
const t=f(34*e.length+24),a=Math.max(...e.flatMap(e=>[e[1],e[2]]),1);return e.forEach(([e,r,n,s],i)=>{const d=34*i+13;p(t,0,d+8,e),
[r,n].forEach((e,r)=>o(t,"rect",{x:180,y:d+10*r,w:e/a*300,h:7,f:s?["#14966b","#43bce3"][r]:"none",s:["#14966b","#43bce3"][r]}))}),
p(t,180,34*e.length+18,"Green: LOO/stated · blue: forward/realised"),t}function w(e,t,a=!1,r=0,n=t){
const o=f(),s=e=>40+(e-r)/(t-r||1)*470,i=e=>150-e/n*135;return m(o,40,150,510,150),m(o,40,15,40,150),0===r&&n===t&&m(o,40,150,510,15),
a&&[2,4].forEach(e=>[-1,1].forEach(a=>{const r=Math.log(e)*a
;m(o,s(Math.max(0,-r)),i(Math.max(0,r)),s(Math.min(t,t-r)),i(Math.min(t,t+r)),2===e?"#95c9b1":"#ccd8d0")})),e.forEach(([e,t,a,r])=>{
null!=a&&m(o,s(e),i(a),s(e),i(r)),h(o,s(e),i(t))}),p(o,40,173,a?"log predicted → · log actual ↑ · ×2 / ×4":"Horizontal input → · vertical outcome ↑"),
o}return{evidence:function(){const t=s.placebo,r=Object.entries(e.conformal).map(([e,t])=>({band:e,...t
})),n=d.coefficients,o=d.predictions,c=d.cohorts,b=o.map(e=>[Math.log(e.predicted),Math.log(e.actual)]),x=f(14*n.length+25),v=n.flatMap(e=>[e.estimate-e.se,e.estimate+e.se]),k=Math.min(...v),y=Math.max(...v),M=e=>185+(e-k)/(y-k)*330
;m(x,M(0),0,M(0),14*n.length),n.forEach((e,t)=>{const a=14*t+10;p(x,0,a+3,e.term),m(x,M(e.estimate-e.se),a,M(e.estimate+e.se),a),h(x,M(e.estimate),a)
});const $=[{test:"10-fold",model:i.ten_fold_brier,base:i.ten_fold_base_rate_brier},{test:"Forward",model:i.walk_forward_brier,
base:i.walk_forward_base_rate_brier}];return a("div",{c:"eg"
},g("E1 · Retained terms reduce miss","Solid retained; hollow rejected. Lower miss wins.",_(d.term_ladder.map(e=>[e.term,e.loo,e.walk_forward,e.kept])),d.term_ladder),g("E2 · Noise fails selection","Noise must improve both held-out tests.",_([["Before noise",t.looBefore,t.walkForwardBefore,!0],["With noise",t.looAfter,t.walkForwardAfter,t.selected]]),[t]),g("E3 · Odds beat the base rate",$.map(e=>`${e.test} Brier ${e.model.toFixed(4)} vs ${e.base.toFixed(4)}`).join(" · ")+". No recalibration; snapshot status proxy,not future launches.",w(i.reliability.map(e=>[e.predicted,e.realised]),1),[...i.reliability,...$]),g("E4 · Bands meet stated coverage",r.map(e=>`${e.band}: ${u(e.stated)} stated / ${u(e.realised)} realised`).join(" · ")+". Snapshot-conditional.",_(r.map(e=>[e.band,e.stated,e.realised,!0])),r),g("E5 · Coefficients vary across refits","Whiskers: ± one bootstrap s.e.",x,n),g("E6 · Peer errors span multiples","LOO predictions; ×2 / ×4 guides show miss.",w(b,Math.max(...b.flat()),!0),o),g("E7 · Listing cohorts test transfer",d.limitation,w(c.map(e=>[e.year,e.miss]),Math.max(...c.map(e=>e.year)),!1,Math.min(...c.map(e=>e.year)),Math.max(...c.map(e=>e.miss))),c),g("E8 · Point ranks hide uncertainty",`Mean spread ${e.bootstrap.mean_rank_spread.toFixed(2)} places / ${e.bootstrap.replicates} refits. Listing-age timing proxy; snapshot-conditional.`,w(l.map(e=>[e.farm.rank_median,e.farm.rank_median,...e.rank_range]),l.length),l.map(e=>({
name:e.name,median:e.farm.rank_median,p10:e.rank_range[0],p90:e.rank_range[1]}))))},method:function(){
const t=l[0].farm.parameters,n=[...new Set(e.universe.map(e=>e.lane))],o=(e,...t)=>a("section",{c:"dsec"},c("h3",e),...t);return a("div",{c:"mp"
},o("Value follows a fitted bridge",a("p",{c:"formula"
},["TVL","×","size/category multiple","×","cohort odds","=","implied value"].map(e=>c("span",e))),c("p","Value is conditional on launch; odds are a snapshot cohort proxy. Neither promises a token.")),["fitted","assumption"].map(e=>o("fitted"===e?"Fitted inputs":"Assumed inputs",c("p",`Active scenario parameters for ${l[0].name}.`),b(t.filter(t=>t.basis===e)))),o("Every protocol has a lane and reason",b(n.map(t=>{
const a=e.universe.filter(e=>e.lane===t);return{lane:t,count:a.length,rules:[...new Set(a.map(e=>e.reason))].join(" ")}
}))),o("Glossary",c("p","P50/P80: empirical residual bands. Rank range: refit P10–P90. Net: expected drop less fees,opportunity cost and risk. FARM/WATCH/SKIP/WAIT follow the shared farm evaluator.")),o("Snapshot provenance",c("p",`${e.source} · ${e.as_of} · floor ${r(e.floor_usd)} · ${e.universe.length} protocols · ${l.length} ranked.`),c("p",`Model ${e.model_version} · run hash ${e.run_hash}`),c("p",i.limitation),c("p","not financial advice")))
}}};
