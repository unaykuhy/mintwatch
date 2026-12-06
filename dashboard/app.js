window.attrKey=k=>({c:"class",t:"text",o:"onclick",a:"aria-label",z:"style",l:"title",g:"onchange",i:"oninput",b:"tabindex",p:"aria-pressed",u:"aria-hidden",r:"role",v:"viewBox",f:"fill",w:"width",h:"height",s:"stroke"})[k]||k;
(()=>{"use strict";const e=window.RADAR,t=document.getElementById("board")
;if(!e||!Array.isArray(e.rows))return void(t.textContent="No data. Run main.ts.");const n={query:"",tier:"all",
verdict:"all",page:location.hash.match(/^#\/(evidence|method|book|compare|why)/)?.[1]||"board",sel:location.hash.match(/^#\/p\/([^?]+)/)?.[1]
},a=e.rows,j=a[0].farm.scenario,o=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});function r(e,t,...n){
const a=document.createElement(e);return Object.entries(t||{}).forEach(([e,t])=>{
"text"===(e=window.attrKey(e))?a.textContent=t:"class"===e?a.className=t:e.startsWith("on")?a.addEventListener(e.slice(2),t):null!=t&&a.setAttribute(e,t)
}),n.flat().forEach(e=>{null!=e&&a.append("string"==typeof e?document.createTextNode(e):e)}),a}const l=(e,t,n)=>r(e,{t:t,c:n
}),s=(e,...t)=>r("div",{c:e},...t);function d(e){if(null==e||!isFinite(e))return"n/a";const t=Math.abs(e),n=e<0?"-$":"$"
;for(const[e,a,o]of[[1e9,"B",2],[1e6,"M",2],[1e3,"K",1]])if(t>=e)return n+(t/e).toFixed(o)+a;return o.format(e)}const c=window.createBoardHero(e,{
el:r,fmt:d,openDetail:f,render:k,state:n});c.recompute();const i=window.createViews(e,{el:r,fmt:d,svg:c.svg,add:c.add,state:n,render:k,
scenario:c.scenario,radar:c.radar,clearLane:c.clearLane}),u=window.createEvidence(e,{el:r,fmt:d,svg:c.svg,add:c.add}),p=window.createTools(e,{el:r,
fmt:d,svg:c.svg,add:c.add,open:f,go:h,persona:e=>{h("board"),document.querySelector('[data-persona="'+e.toLowerCase()+'"]').click()}
}),m=window.createFarmBook(e,{el:r,fmt:d,scenario:c.scenario,base:j,go:h});function h(e){n.sel=null,n.page=e,v(e),k()}function g(){
return s("tabs",...["board","book","compare","why","evidence","method"].map(e=>r("button",{t:{book:"Farm Book",why:"Why not ranked?"
}[e]||e[0].toUpperCase()+e.slice(1),p:n.page===e,o:()=>{n.sel=null,n.page=e,v(e),k()}})))}
function head(){
 const colors=document.documentElement.dataset,light=colors.theme==="light";
 return r("header",{c:"top"},s("brand",r("span",{c:"mark",u:"true"}),l("span","MINTWATCH","bn")),s("tm",l("span",e.as_of+" · "+a.length+" ranked"),r("button",{c:"theme",t:light?"☾ Dark":"☀ Light",a:"Toggle dark and light theme",o:()=>{
 const theme=colors.theme==="light"?"dark":"light";
 colors.theme=theme;try{localStorage.setItem("mintwatch-theme",theme)}catch{}
 document.querySelectorAll(".theme").forEach(b=>{b.textContent=theme==="light"?"☾ Dark":"☀ Light"})
 }}),r("button",{t:"High contrast",p:colors.contrast==="1",o:()=>{
 colors.contrast=colors.contrast==="1"?"":"1";
 document.querySelectorAll("button").forEach(b=>{if(b.textContent==="High contrast")b.setAttribute("aria-pressed",colors.contrast==="1")})
 }})))
}
const v=e=>history.replaceState(null,"",location.hash.replace(/^#\/[^?]*/,"#/"+e));function b(){const id=n.sel;n.sel=null,v("board"),k(),t.querySelector('tr[data-slug="'+CSS.escape(id||"")+'"]')?.focus({preventScroll:true})}function f(o){
const l=a.find(e=>e.slug===o);if(!l)return;n.sel=o,v("p/"+o);const s=t.querySelector(".dv"),q=s?.scrollTop||0,u=window.createProtocolDetail(l,{el:r,
fmt:d,data:e,rows:a,visible:i.list(),open:f,close:b,scenario:c.scenario,preview:c.preview,setScenario:c.setScenario,svg:c.svg,add:c.add});s?.remove(),t.appendChild(u),
u.onkeydown=e=>{if(e.key!=="Tab")return;const a=[...u.querySelectorAll("button,input,a")],n=a.length-1;if(document.activeElement===a[e.shiftKey?0:n]){e.preventDefault();a[e.shiftKey?n:0].focus()}};
u.prepend(head()),u.showModal(),u.scrollTop=q,u.querySelector(".dn").appendChild(g()),u.querySelector(".close").focus({preventScroll:!0})}function k(){
const o=n.sel,h=t.querySelector(".dv")?.scrollTop||0;t.textContent="";const b=i.list(),y=i.active(),_=s("shell",head(),g())
;if("board"===n.page){_.append(...y?[]:[c.hero(),c.kpis()],c.scenarioBar(),i.controls()),y&&!i.excluded()&&_.appendChild(i.summary(b)),
b.length||i.excluded()||_.appendChild(r("p",{t:"No matches. Clear filters for "+a.length+" protocols."}))
;const t=i.excluded()?e.universe.filter(e=>!["watchlist","early","off-list"].includes(e.lane)):null;_.appendChild(t?r("section",{c:"panel nr"
},l("h2","Not ranked · "+t.length+" protocols"),r("table",null,r("tbody",null,t.map(e=>r("tr",null,l("td",e.name),l("td",e.lane),l("td",e.reason)))))):c.notRanked()||function(e){
const t=a[0].implied_value_usd,n=r("tbody");e.forEach(e=>{return n.appendChild(r("tr",{b:"0","data-tier":e.tier,"data-slug":e.slug,
onmouseenter:()=>c.brush(e.slug),onmouseleave:()=>c.brush(null),onfocus:()=>c.brush(e.slug),onblur:()=>c.brush(null),o:()=>f(e.slug),onkeydown:t=>{
"Enter"===t.key&&(t.preventDefault(),f(e.slug))}},r("td",{c:"rk"},l("b",String(e.rank)),l("span","#"+e.rank_range.join("–"),"sub"),function(e){
const t=e.farm.rank_histogram,n=Math.max(1,...t.map(e=>e.count));return r("span",{c:"rs",l:"Bootstrap rank distribution"},t.map(e=>r("i",{
z:"height:"+Math.max(8,Math.round(e.count/n*100))+"%"})))}(e)),r("td",null,r("label",{o:e=>e.stopPropagation()},r("input",{type:"checkbox",
a:"Compare "+e.name,checked:p.selected.has(e.slug)?"":null,g:()=>p.toggle(e.slug)
}),l("span",e.name,"pn")),s("pm",l("span",e.tier,"tc "+e.tier),l("span",(e.category||"Unknown")+" · "+(e.chains?.[0]||"Chain unavailable")))),r("td",{
c:"num",t:d(e.tvl_usd)
},l("span",(null!=(a=e.change_7d)&&isFinite(a)?(a>0?"+":"")+a.toFixed(1)+"%":"n/a")+" 7d","sub "+((e.change_7d||0)<0?"neg":"pos"))),l("td",null==e.no_token_age_years?"Unknown":e.no_token_age_years.toFixed(1)+" years","num"),r("td",null,s("ot",r("i",{
z:"width:"+Math.max(0,Math.min(100,100*e.token_odds))+"%"
})),l("span",Math.round(100*e.token_odds)+"%","num sub")),l("td",d(e.if_launch_value_usd),"num"),r("td",{c:"num vl"
},l("b",d(e.implied_value_usd)),function(e){const t=e.implied_range;return r("span",{c:"rc",l:"P10 to P90 range"},r("i",{c:"rw"}),r("i",{c:"rco"
}),l("span",d(t.p10)+" – "+d(t.p90),"sub"))}(e),r("span",{c:"vb"},r("i",{z:"width:"+Math.max(2,e.implied_value_usd/t*100)+"%"
}))),r("td",null,l("span",e.farm.verdict,"verdict "+e.farm.verdict.toLowerCase()),l("span",d(e.farm.net_per_hour)+"/h","sub num")),l("td",function(e){
const t=e.farm
;return t.break_even_capital_usd>0&&t.break_even_capital_usd<=(t.scenario?.capital||0)?"Pays above "+d(t.break_even_capital_usd):t.break_even_drop_share>0?"Needs ≥"+(100*t.break_even_drop_share).toFixed(1)+"% drop":"No break-even found"
}(e),"break-even")));var a});const o=t=>e.reduce((e,n)=>e+n[t],0);return r("section",{c:"panel tpn"
},s("ts",r("table",null,l("caption","Select a row for evidence and a farm plan.","sub"),r("thead",null,r("tr",null,["Rank","Protocol","TVL · 7d","No-token age","Token odds","If launch","Implied value · P10–P90","Your farm","Break-even"].map((t,n)=>r("th",{
scope:"col",t:t},i.active()&&[2,4,6,7].includes(n)?i.hist({2:0,4:1,6:2,7:3
}[n],e):null)))),n)),l("footer","Showing "+e.length+" of "+a.length+" · TVL "+d(o("tvl_usd"))+" · implied value "+d(o("implied_value_usd"))+" · Not financial advice.","tf"))
}(b))}else"book"===n.page?_.append(c.scenarioBar(),m.page()):_.appendChild(({book:m.page,compare:p.compare,why:p.why,evidence:u.evidence,
method:u.method}[n.page]||u.method)());if(t.appendChild(_),_.querySelector(".tabs").append(r("button",{t:"⌘K Search",o:p.palette})),p.tray(),
"board"===n.page){const e=[..._.querySelectorAll("button")].find(e=>"Send to Farm Book"===e.textContent);e&&(e.onclick=()=>m.send(i.list()))
}_.querySelectorAll(".kt").forEach(e=>e.appendChild(r("button",{c:"tb",t:"Open evidence →",o:()=>{n.page="evidence",v("evidence"),k()}}))),
t.setAttribute("aria-busy","false"),c.afterRender(),"board"!==n.page&&v(n.page),o&&(f(o),t.querySelector(".dv").scrollTop=h)}k(),
document.addEventListener("keydown",e=>{(e.metaKey||e.ctrlKey)&&"k"===e.key.toLowerCase()?(e.preventDefault(),
p.palette()):"Escape"===e.key&&n.sel&&!document.querySelector("#commands")&&(e.preventDefault(),b())})})();
