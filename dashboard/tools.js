window.createTools=function(D,A){
const {el:e,fmt:$,svg:S,add:L,open,go}=A,R=D.rows,C=D.ui.tools,selected=new Set(A.state?.compare||[]);
const T=(tag,t)=>e(tag,{t}),B=(t,o)=>e("button",{t,o}),box=(...n)=>e("section",{c:"mp"},n);
const fields=C.fields.map(([n,k])=>[n,r=>k.split(".").reduce((v,k)=>v[k],r)]);
const reason=r=>box(T("h2",r.name),T("b",r.lane+(r.symbol?" · "+r.symbol:"")),T("p",r.reason));
const search=(a,q)=>a.filter(r=>(r.name+" "+(r.slug||"")).toLowerCase().includes(q)).sort((a,b)=>(b.slug===q||b.name.toLowerCase()===q)-(a.slug===q||a.name.toLowerCase()===q));
let plain=false,offered=false;
try{plain=localStorage.getItem("mw-plain")==="1"}catch{}
function dialog(title,...nodes){
 const d=e("dialog",{a:title},T("h2",title),nodes,B("Close",()=>d.close()));
 d.onclose=()=>d.remove();document.body.append(d);d.showModal();return d;
}
function tray(){
 document.querySelectorAll('input[aria-label^="Compare "]').forEach(x=>{x.checked=selected.has(R.find(r=>"Compare "+r.name===x.ariaLabel)?.slug);x.disabled=selected.size===4&&!x.checked});
 document.getElementById("tray")?.remove();
 if(selected.size)document.body.append(e("aside",{id:"tray",a:"Compare tray"},R.filter(r=>selected.has(r.slug)).map(r=>B(r.name+" ×",()=>toggle(r.slug))),B("Compare "+selected.size,()=>go("compare"))));
}
function toggle(slug){
 selected.has(slug)?selected.delete(slug):selected.size<4&&selected.add(slug);
 A.changed?.();A.state?.page==="compare"?go("compare"):tray();
}
function compare(){
 const a=R.filter(r=>selected.has(r.slug)),node=box(T("h2",C.compare),B(C.choose,()=>go("board")));
 if(a.length<2){node.append(T("p",C.minimum));return node}
 const s=S("svg",{v:"0 0 440 390",r:"img",a:C.spider}),point=(i,v)=>[220+125*v*Math.cos(i*Math.PI/3-Math.PI/2),175+125*v*Math.sin(i*Math.PI/3-Math.PI/2)];
 L(s,"title",{},C.spider);L(s,"desc",{},C.description);
 fields.forEach(([name],i)=>{const [x,y]=point(i,1),[tx,ty]=point(i,1.23);L(s,"line",{x1:220,y1:175,x2:x,y2:y,s:"var(--m)"});L(s,"text",{x:tx,y:ty,"text-anchor":"middle"},name)});
 a.forEach((r,i)=>{const color=["#34d399","#6fa8ff","#f7797d","#b4a6ff"][i];
 L(s,"polygon",{points:fields.map(([,get],i)=>{const v=R.map(get).filter(v=>v!=null),lo=Math.min(...v);return point(i,get(r)==null?0:(get(r)-lo)/(Math.max(...v)-lo||1)).join(",")}).join(" "),f:color,"fill-opacity":.12,s:color});
 L(s,"text",{x:8,y:310+22*i,f:color},r.name)});
 node.append(s,T("p",C.axes),e("table",{c:"exact"},T("caption",C.exact),e("thead",null,e("tr",null,["Metric",...a.map(r=>r.name)].map(v=>T("th",v)))),e("tbody",null,fields.map(([name,get],i)=>e("tr",null,T("th",name),a.map(r=>T("td",get(r)==null?"n/a":[0,3,4].includes(i)?$(get(r)):get(r).toFixed(2))))))));return node;
}
function palette(){
 document.getElementById("commands")?.remove();
 const list=e("div"),input=e("input",{type:"search",a:C.search,i:draw}),d=dialog("Command palette",input,list);d.id="commands";
 const cmds=C.routes.map(name=>({name,run:()=>go(name)})).concat(C.personas.map(name=>({name:name+" persona",run:()=>A.persona(name)})),D.universe.map(r=>({name:r.name,slug:r.slug,run:()=>R.some(x=>x.slug===r.slug)?open(r.slug):dialog("Protocol lane",reason(r))})));
 function draw(){list.replaceChildren(...search(cmds,input.value.toLowerCase()).slice(0,15).map(r=>B(r.name,()=>{d.close();r.run()})))}
 input.onkeydown=x=>{if(x.key==="Enter"){x.preventDefault();list.querySelector("button")?.click()}};draw();input.focus();
}
function why(){
 const list=e("div"),input=e("input",{type:"search",a:"Why not ranked search",placeholder:"Search any protocol",i:draw});
 function draw(){list.replaceChildren(...search(D.universe,input.value.toLowerCase()).slice(0,20).map(reason))}
 draw();return box(T("h2",C.why),input,list);
}
function save(json){
 const rows=A.getRows?.()||R,keys=Object.keys(R[0]),quote=v=>'"'+String(v??"").replaceAll('"','""')+'"';
 const body=json?JSON.stringify({rows},null,2):[keys,...rows.map(r=>keys.map(k=>typeof r[k]==="object"?JSON.stringify(r[k]):r[k]))].map(row=>row.map(quote).join(",")).join("\r\n");
 const url=URL.createObjectURL(new Blob([body],{type:json?"application/json":"text/csv"}));
 e("a",{href:url,download:"mintwatch-filtered."+(json?"json":"csv")}).click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function annotate(){
 document.querySelectorAll("p,h1,h2,h3,th,td,span,button").forEach(n=>{if(n.children.length)return;
 const defs=Object.entries(D.ui.glossary).filter(([t])=>n.textContent.toLowerCase().includes(t.toLowerCase()));
 if(defs.length)n.title=plain?defs.map(([,d])=>d).join(" "):""});
}
function explain(){dialog(C.glossary,...Object.entries(D.ui.glossary).map(([t,d])=>e("p",null,T("b",t+": "),d)))}
function help(){dialog("Keyboard shortcuts",T("p",D.ui.shortcuts))}
function tour(){
 if(document.documentElement.dataset.still==="1")return;
 offered=true;go("board");let step=0,target;
 const d=dialog("Field guide");d.style.cssText="position:fixed;margin:auto 20px 20px auto;width:340px";
 function draw(){target?.classList.remove("coach");const [title,copy,selector]=D.ui.tour[step];target=document.querySelector(selector);target?.classList.add("coach");target?.scrollIntoView({block:"center"});
 d.replaceChildren(T("h2",`${step+1}/5 · ${title}`),T("p",copy),B("Skip",()=>d.close()),B(step===4?"Finish":"Next",()=>step===4?d.close():(step++,draw())))}
 d.onclose=()=>{target?.classList.remove("coach");try{localStorage.setItem("mw-tour","done")}catch{}d.remove()};draw();
}
function afterRender(){
 annotate();if(offered||A.state?.page!=="board"||A.state?.sel||document.documentElement.dataset.still==="1")return;
 offered=true;try{if(localStorage.getItem("mw-tour"))return}catch{}queueMicrotask(tour);
}
function controls(){return e("div",{c:"tabs"},B("CSV",()=>save(false)),B("JSON",()=>save(true)),e("button",{t:"Plain language",p:plain,o:x=>{plain=!plain;try{localStorage.setItem("mw-plain",plain?"1":"0")}catch{}x.currentTarget.setAttribute("aria-pressed",plain);annotate();if(plain)explain()}}),B("Glossary",explain),B("Tour",tour),B("Shortcuts",help))}
return {selected,toggle,tray,compare,palette,why,reason,controls,help,explain,tour,afterRender};
};
