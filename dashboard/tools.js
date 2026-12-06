window.createTools=function(e,o){const{el:n,fmt:a,svg:t,add:l,open:s,go:r}=o,c=e.rows,i=new Set,d=(e,o)=>n(e,{t:o}),m=(e,o)=>n("button",{t:e,
o:o}),u=(...e)=>n("section",{c:"mp"},...e);function p(e){return u(d("h2",e.name),d("b",e.lane+(e.symbol?" · "+e.symbol:"")),d("p",e.reason))}
function search(e,t){return e.filter(e=>(e.name+" "+(e.slug||"")).toLowerCase().includes(t)).sort((e,o)=>(o.slug===t||o.name.toLowerCase()===t)-(e.slug===t||e.name.toLowerCase()===t))}
function h(){document.querySelectorAll('input[aria-label^="Compare "]').forEach(e=>{
const o=c.find(o=>"Compare "+o.name===e.ariaLabel);e.checked=i.has(o.slug),e.disabled=4===i.size&&!e.checked});
if(document.getElementById("tray")?.remove(),!i.size)return;const e=n("aside",{id:"tray",a:"Compare tray"
},...c.filter(e=>i.has(e.slug)).map(e=>m(e.name+" ×",()=>f(e.slug))),m("Compare "+i.size,()=>r("compare")));document.body.append(e)}function f(e){
i.has(e)?i.delete(e):i.size<4&&i.add(e),location.hash.startsWith("#/compare")?r("compare"):h()}
const g=[["TVL",e=>e.tvl_usd],["Growth",e=>e.change_7d],["Odds",e=>e.token_odds],["Implied",e=>e.implied_value_usd],["Net/h",e=>e.farm.net_per_hour],["Age",e=>e.no_token_age_years]]
;return{selected:i,toggle:f,tray:h,compare:function(){
const e=c.filter(e=>i.has(e.slug)),o=u(d("h2","Compare 2–4 protocols"),m("Choose protocols",()=>r("board")))
;if(e.length<2)return o.append(d("p","Select at least two protocols with board checkboxes.")),o;const s=t("svg",{v:"0 0 440 360",r:"img",
a:"Normalised comparison spider chart"}),p=(e,o)=>[220+125*o*Math.cos(e*Math.PI/3-Math.PI/2),175+125*o*Math.sin(e*Math.PI/3-Math.PI/2)]
;return g.forEach(([e,o],n)=>{const[a,t]=p(n,1);l(s,"line",{x1:220,y1:175,x2:a,y2:t,s:"#a9bfb1"});const[r,c]=p(n,1.23);l(s,"text",{x:r,y:c,
"text-anchor":"middle"},e)}),e.forEach((e,o)=>{const n=["#13976a","#527dcc","#c96a50","#9b65c3"][o];l(s,"polygon",{points:g.map(([,o],n)=>{
const a=c.map(o).filter(e=>null!=e),t=Math.min(...a),l=Math.max(...a);return p(n,null==o(e)?0:(o(e)-t)/(l-t||1)).join(",")}).join(" "),f:n,
"fill-opacity":.12,s:n}),l(s,"rect",{x:8,y:290+16*o,w:7,h:7,f:n}),l(s,"text",{x:20,y:300+16*o},e.name)
}),o.append(s,d("p","Min–max axes. Missing=0/n/a. Age is a proxy."),n("table",{
c:"exact"
},n("thead",null,n("tr",null,d("th","Metric"),e.map(e=>d("th",e.name)))),n("tbody",null,g.map(([o,t])=>n("tr",null,d("th",o),e.map(e=>d("td",null==t(e)?"n/a":["TVL","Implied","Net/h"].includes(o)?a(t(e)):t(e).toFixed(2)))))))),
o},palette:function(){document.getElementById("commands")?.remove();const a=n("div"),t=n("input",{type:"search",a:"Search protocols and commands",i:d
}),l=n("dialog",{id:"commands",a:"Command palette"},t,a,m("Close",()=>l.close())),i=["board","book","compare","why","evidence","method"].map(e=>({
name:e,run:()=>r(e)})).concat(["Explorer","Retail","Serious","Whale"].map(e=>({name:e+" persona",run:()=>o.persona(e)})),e.universe.map(e=>({
name:e.name,slug:e.slug,run:()=>function(e){const o=c.find(o=>o.slug===e.slug);if(o)return s(o.slug);const a=n("dialog",{a:"Protocol lane"
},p(e),m("Close",()=>a.close()));document.body.append(a),a.onclose=()=>a.remove(),a.showModal()}(e)})));function d(){
a.replaceChildren(...search(i,t.value.toLowerCase()).slice(0,15).map(e=>m(e.name+(e.slug?" "+e.slug:""),()=>{l.close(),e.run()})))}
t.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();a.querySelector("button")?.click()}},l.onclose=()=>l.remove(),document.body.append(l),d(),l.showModal(),t.focus()},
why:function(){const o=n("div"),a=n("input",{type:"search",a:"Why not ranked search",placeholder:"Search any protocol",i:t});function t(){
const n=a.value.toLowerCase();o.replaceChildren(...search(e.universe,n).slice(0,20).map(p))}return t(),
u(d("h2","Why isn't X ranked?"),a,o)},reason:p}};
