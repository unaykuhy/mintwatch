window.createViews=function(e,t){
const{el:r,fmt:a,state:i,render:n}=t,l=e.rows,M=e.ui.views,o=(e,t)=>r(e,{t:t}),s=(e,t)=>r('button',{t:e,o:t}),c=e=>(e.sort((e,t)=>e-t),e.length?(e[e.length-1>>1]+e[e.length>>1])/2:0),u=(e,...t)=>r('div',{c:e},...t);
const d=M.fields.map(([name,key])=>[name,e=>key==='setup'?M.setup[e.slug]:key.split('.').reduce((v,k)=>v[k],e)]);
let m={},p=[];try{p=JSON.parse(localStorage.getItem('radar-views')||'[]',(e,t)=>'Infinity'===t?1/0:'-Infinity'===t?-1/0:t)}catch{}
function h(){i.page=m.Excluded?'why':'board';delete m.Excluded;t.clearLane();n()}
function f(){i.query='';i.tier=i.verdict='all';m={}}
function y(e,t){const r=e.closest('.vc');t();r.remove();h();const a=document.querySelector('.vc');r.querySelector('.fs').replaceWith(a.querySelector('.fs'));a.replaceWith(r);e.focus()}
function v(){return Object.entries({...m,...Object.fromEntries(['query','tier','verdict'].filter(e=>i[e]&&'all'!==i[e]).map(e=>[e,i[e]]))}).map(([e,t])=>[e,t===true?M.chips[e]:e+': '+(Array.isArray(t)?t.map(e=>typeof e==='number'?e.toPrecision(3):e).join('–'):t)])}
return{controls:function(){
const e=M.presets,t=(e,t,a=false)=>r('select',{id:e,a:e,multiple:a?'':null,g:t=>{a?(m[e]=Array.from(t.target.selectedOptions,e=>e.value),m[e].length||delete m[e]):i[e]=t.target.value;h()}},(a?t:['all',...t]).map(t=>r('option',{t:t,value:t,selected:(a?m[e]?.includes(t):i[e]===t)?'':null})));
const a=r('details',null,o('summary',M.ranges),d.map(([e,t])=>{
const a=l.map(t).filter(e=>null!=e),i=Math.min(...a),n=Math.max(...a),s=m[e]||[i,n],c=o("output",s.map(e=>e.toPrecision(3)).join(" – "))
;return r("label",null,e,c,[0,1].map(t=>r("input",{type:"range",a:e+(t?" maximum":" minimum"),min:i,max:n,step:(n-i)/200||1,value:s[t],
i:r=>y(r.target,()=>{const a=[...m[e]||[i,n]];a[t]=Math[t?"max":"min"](+r.target.value,a[1-t]),r.target.value=a[t],m[e]=a,
c.textContent=a.map(e=>e.toPrecision(3)).join(" – ")})})))}));return u("vc",u("sv",...[...e,...p].map(([e,t])=>s(e,()=>function(e){f(),
m=structuredClone(e),["tier","verdict","query"].forEach(e=>{e in m&&(i[e]=m[e],delete m[e])}),h()}(t)))),u("filters",r("input",{id:"query",
type:"search",value:i.query,placeholder:M.search,a:M.searchAria,i:e=>y(e.target,()=>i.query=e.target.value)
}),t("tier",M.tiers),t("verdict",M.verdicts),...M.groups.map((e,a)=>r("details",null,o("summary",e),t(e,[...new Set(a?l.flatMap(e=>e.chains):l.map(e=>e.category))].sort(),!0))),a),u("fs",...v().map(([e,t])=>s(t+" ×",()=>{
delete m[e],e in i&&(i[e]="query"===e?"":"all"),h()})),s(M.clear,()=>{f(),h()}),s(M.save,()=>{
p.push(["Saved view "+(p.length+1),structuredClone({...m,query:i.query,tier:i.tier,verdict:i.verdict})]);try{
localStorage.setItem("radar-views",JSON.stringify(p,(e,t)=>t===1/0?"Infinity":t===-1/0?"-Infinity":t))}catch{}h()}),s(M.send,()=>{})))},
list:function(){
const e=l.filter(e=>("all"===i.tier||e.tier===i.tier)&&("all"===i.verdict||e.farm.verdict===i.verdict)&&[e.name,e.slug,e.category,...e.chains].join(" ").toLowerCase().includes(i.query.toLowerCase())&&(!m.Category||m.Category.includes(e.category))&&(!m.Chain||e.chains.some(e=>m.Chain.includes(e)))&&d.every(([t,r])=>!m[t]||null!=r(e)&&r(e)>=m[t][0]&&r(e)<=m[t][1])&&(!m.Capital||e.farm.break_even_capital_found&&e.farm.break_even_capital_usd<1e3))
;return m.Sort?e.sort((e,t)=>t.farm.net_per_hour-e.farm.net_per_hour||e.rank-t.rank):e},hist:function(e,t){
const a=d[e][1],i=l.map(a),n=Math.min(...i),o=Math.max(...i),s=e=>{const t=Array(12).fill(0)
;return e.forEach(e=>t[Math.min(11,Math.floor((a(e)-n)/(o-n||1)*12))]++),t},c=s(l),m=s(t),p=Math.max(...c);return u("ghost",...c.map((e,t)=>r("i",{
z:"height:"+e/p*22+"px",l:m[t]+" filtered / "+e+" all"},r("i",{z:"height:"+m[t]/(e||1)*100+"%"}))))},summary:function(e){
const n=t.radar(false,true),selected=new Set(e.map(e=>e.slug));n.className="mr",n.querySelectorAll(".blip").forEach(e=>{const t=selected.has(e.dataset.slug)
;e.style.opacity=t?1:.15,e.dataset.active=t});
n.prepend(o("h3",e.length+" matched / "+l.length+" ranked"));
n.append(o("p",M.radarLegend));
const s=t=>e.reduce((e,r)=>e+t(r),0),stats=[
 [e.length,"matched protocols"],
 [a(s(e=>e.tvl_usd)),"combined TVL"],
 [a(s(e=>e.implied_value_usd)),"combined implied value"],
 [(100*c(e.map(e=>e.token_odds))).toFixed(1)+"%","median token odds"],
 [a(s(e=>e.farm.net_usd)),"combined expected net"],
 [c(e.map(e=>e.farm.hours/Math.max(1,e.farm.scenario.horizon_weeks))).toFixed(1),M.hoursLabel]
];return u("fo",u("",o("h2",M.title),r("p",{
c:"explainer","aria-live":"polite",
t:`Showing ${e.length} ${"all"===i.tier?"ranked":i.tier} protocols${"all"===i.verdict?"":" with verdict "+i.verdict} for ${a(t.scenario().capital_usd)} over ${t.scenario().horizon_weeks} weeks; ${v().map(e=>e[1]).join("; ")}; sorted by ${M.sorts[i.sort?.[0]?.[0]]||(m.Sort?"net per hour":"implied value")}.`
}),u("ss",...stats.map(([value,label])=>u("filter-stat",o("strong",value),o("span",label))))),n)
},active:()=>Object.keys(m).length||i.query||"all"!==i.tier||"all"!==i.verdict,excluded:()=>m.Excluded,getState:()=>({...m,query:i.query,tier:i.tier,verdict:i.verdict}),setState:v=>{f();m={...v};["query","tier","verdict"].forEach(k=>{if(k in m){i[k]=m[k];delete m[k]}})}}};
