window.createTools=function(D,A){
const {el:e,fmt:$,svg:S,add:L,open:open,go}=A,R=D.rows,selected=new Set;
const text=(tag,t)=>e(tag,{t}),button=(t,o)=>e("button",{t,o}),section=(...n)=>e("section",{c:"mp"},n);
const fields=[["TVL",r=>r.tvl_usd],["Growth",r=>r.change_7d],["Odds",r=>r.token_odds],["Implied",r=>r.implied_value_usd],["Net/h",r=>r.farm.net_per_hour],["Age",r=>r.no_token_age_years]];
const reason=r=>section(text("h2",r.name),text("b",r.lane+(r.symbol?" · "+r.symbol:"")),text("p",r.reason));
function search(a,q){return a.filter(r=>(r.name+" "+(r.slug||"")).toLowerCase().includes(q)).sort((a,b)=>(b.slug===q||b.name.toLowerCase()===q)-(a.slug===q||a.name.toLowerCase()===q));}
function tray(){
 document.querySelectorAll('input[aria-label^="Compare "]').forEach(x=>{x.checked=selected.has(R.find(r=>"Compare "+r.name===x.ariaLabel).slug);x.disabled=selected.size===4&&!x.checked;});
 document.getElementById("tray")?.remove();
 if(selected.size)document.body.append(e("aside",{id:"tray",a:"Compare tray"},R.filter(r=>selected.has(r.slug)).map(r=>button(r.name+" ×",()=>toggle(r.slug))),button("Compare "+selected.size,()=>go("compare"))));
}
function toggle(slug){selected.has(slug)?selected.delete(slug):selected.size<4&&selected.add(slug);location.hash.startsWith("#/compare")?go("compare"):tray();}
function compare(){
 const a=R.filter(r=>selected.has(r.slug)),node=section(text("h2","Compare 2–4 protocols"),button("Choose protocols",()=>go("board")));
 if(a.length<2){node.append(text("p","Select at least two protocols with board checkboxes."));return node;}
 const s=S("svg",{v:"0 0 440 360",r:"img",a:"Normalised comparison spider chart"}),point=(i,v)=>[220+125*v*Math.cos(i*Math.PI/3-Math.PI/2),175+125*v*Math.sin(i*Math.PI/3-Math.PI/2)];
 fields.forEach(([name],i)=>{const [x,y]=point(i,1),[tx,ty]=point(i,1.23);L(s,"line",{x1:220,y1:175,x2:x,y2:y,s:"#a9bfb1"});L(s,"text",{x:tx,y:ty,"text-anchor":"middle"},name);});
 a.forEach((r,i)=>{const color=["#13976a","#527dcc","#c96a50","#9b65c3"][i];L(s,"polygon",{points:fields.map(([,get],i)=>{const v=R.map(get).filter(v=>v!=null),lo=Math.min(...v);return point(i,get(r)==null?0:(get(r)-lo)/(Math.max(...v)-lo||1)).join(",");}).join(" "),f:color,"fill-opacity":.12,s:color});L(s,"rect",{x:8,y:290+16*i,w:7,h:7,f:color});L(s,"text",{x:20,y:300+16*i},r.name);});
 node.append(s,text("p","Min–max axes. Missing=0/n/a. Age is a proxy."),e("table",{c:"exact"},e("thead",null,e("tr",null,["Metric",...a.map(r=>r.name)].map(v=>text("th",v)))),e("tbody",null,fields.map(([name,get],i)=>e("tr",null,text("th",name),a.map(r=>text("td",get(r)==null?"n/a":[0,3,4].includes(i)?$(get(r)):get(r).toFixed(2))))))));
 return node;
}
function palette(){
 document.getElementById("commands")?.remove();
 const list=e("div"),input=e("input",{type:"search",a:"Search protocols and commands",i:draw}),dialog=e("dialog",{id:"commands",a:"Command palette"},input,list,button("Close",()=>dialog.close()));
 const cmds=["board","book","compare","why","evidence","method"].map(name=>({name,run:()=>go(name)})).concat(["Explorer","Retail","Serious","Whale"].map(name=>({name:name+" persona",run:()=>A.persona(name)})),D.universe.map(r=>({name:r.name,slug:r.slug,run:()=>{if(R.some(x=>x.slug===r.slug))return open(r.slug);const d=e("dialog",{a:"Protocol lane"},reason(r),button("Close",()=>d.close()));document.body.append(d);d.onclose=()=>d.remove();d.showModal();}})));
 function draw(){list.replaceChildren(...search(cmds,input.value.toLowerCase()).slice(0,15).map(r=>button(r.name+(r.slug?" "+r.slug:""),()=>{dialog.close();r.run();})));}
 input.onkeydown=x=>{if(x.key==="Enter"){x.preventDefault();list.querySelector("button")?.click();}};
 dialog.onclose=()=>dialog.remove();document.body.append(dialog);draw();dialog.showModal();input.focus();
}
function why(){const list=e("div"),input=e("input",{type:"search",a:"Why not ranked search",placeholder:"Search any protocol",i:draw});function draw(){list.replaceChildren(...search(D.universe,input.value.toLowerCase()).slice(0,20).map(reason));}draw();return section(text("h2","Why isn't X ranked?"),input,list);}
return {selected,toggle,tray,compare,palette,why,reason};
};
