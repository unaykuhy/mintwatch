window.createFarmBook=function(D,U){
const {el:E,fmt:F,scenario:N,base:B,go:G}=U,R=D.rows,T=(t,s)=>E(t,{t:s}),b=(t,o)=>E("button",{t,o}),P=Object.fromEntries(R[0].farm.parameters.map(p=>[p.name,p.value])),h=(r,f)=>r.reduce((s,p)=>s+f(p),0),m=r=>h(r.farm_plan.filter(p=>!p.week),p=>p.minutes/60),z=r=>h(r.farm_plan.filter(p=>p.week),p=>p.minutes/60)/N().horizon_weeks;
let u=R.map(r=>r.slug),d={capital:N().capital_usd,hours:N().hours_per_week,positions:4,protocol:25,chain:50,min:P.value_of_time_usd_per_hour};
function S(){
const n=N(),rs=R.filter(r=>u.includes(r.slug)).sort((a,b)=>a.slug<b.slug?-1:1),a=[],ch={},w=[],q=d.capital/100;let l=d.capital;
const C=(r,c)=>U.evaluate(r,c,n.drop_share,{hours_per_week:z(r)+(Math.max(m(r),P.setup_hours)-P.setup_hours)/n.horizon_weeks});
for(let j=0;j<1000&&l>1e-7&&q>0;j++){
let v;
for(const r of rs){
const o=a.find(p=>p.r===r),chain=r.chains[0]||"Unknown",c=o?.capital||0;
if(!o&&(a.length>=d.positions||m(r)+z(r)+h(a,p=>m(p.r)+z(p.r))>d.hours))continue;
const x=Math.min(q,l,d.capital*d.protocol/100-c,d.capital*d.chain/100-(ch[chain]||0));if(x<1e-7)continue;
const f=C(r,c+x),g=f.net_usd-(o?.f.net_usd||0);
if(f.verdict!=="WAIT"&&f.net_per_hour>=d.min&&g>0&&(!v||g/x>v.score))v={r,o,chain,x,f,score:g/x};
}
if(!v)break;
const {r,o,chain,x,f}=v;let p=o;
if(!p){let start=0;while((w[start]||0)+m(r)>d.hours)start++;w[start]=(w[start]||0)+m(r);p={r,capital:0,start};a.push(p);}
p.capital+=x;p.f=f;ch[chain]=(ch[chain]||0)+x;l-=x;
}
const net=h(a,p=>p.f.net_usd),tbill=d.capital*n.tbill_rate/100*n.horizon_weeks/P.weeks_per_year;
return {a:a.sort((a,b)=>b.capital-a.capital||(a.r.slug<b.r.slug?-1:1)),left:l,deployed:d.capital-l,net,tbill,return:net+tbill,hours:h(a,p=>p.f.hours),chains:ch};
}
function Q(r,c=r.farm.scenario.capital_usd){return r.farm_plan.map(p=>({...p,week:Math.min(p.week,N().horizon_weeks),action:p.action.replace("At week "+B.horizon_weeks,"At week "+N().horizon_weeks).replaceAll("$"+Math.round(B.capital_usd),"$"+Math.round(c))}));}
function J(s){
const es=s.a.flatMap(p=>Q(p.r,p.capital).map(t=>({week:p.start+t.week,t:p.r.name+": "+t.action,description:t.why+" Gate: "+t.gate,id:p.r.slug+"-"+t.step})));
return es.length?es:[{week:0,t:"Review reserve",description:"No positive net; review assumptions.",id:"review"}];
}
function W(name,data,type){const a=E("a",{href:URL.createObjectURL(new Blob([data],{type})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function K(s){
const esc=s=>s.replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/[,;]/g,"\\$&"),date=w=>new Date(Date.parse(D.as_of)+6048e5*w).toISOString().slice(0,10).replaceAll("-",""),ls=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//MINTWATCH//Farm Book//EN","CALSCALE:GREGORIAN"];
for(const e of J(s))ls.push("BEGIN:VEVENT","UID:"+e.id+"@mintwatch","DTSTAMP:"+date(0)+"T000000Z","DTSTART;VALUE=DATE:"+date(e.week),"SUMMARY:"+esc(e.t),"DESCRIPTION:"+esc(e.description),"END:VEVENT");
ls.push("END:VCALENDAR");return ls.map(s=>{let t="",n=0;for(const c of s){let b=new TextEncoder().encode(c).length;if(n+b>73){t+="\r\n ";n=1;}t+=c;n+=b;}return t;}).join("\r\n")+"\r\n";
}
window.farmPlan=Q;window.exportPlan=r=>W(r.slug+"-plan.ics",K({a:[{r,capital:r.farm.scenario.capital_usd,start:0}]}),"text/calendar");
function timeline(state){
const events=J(state),maximum=Math.max(1,...events.map(event=>event.week)),node=E("div",{r:"list",a:"Weeks since snapshot; bars show action timing."});
for(const event of events)node.append(E("div",{c:"book-event",r:"listitem"},T("span","W"+event.week+" · "+event.t),E("div",{c:"g-track"},E("i",{z:"left:"+Math.min(94,event.week/maximum*94)+"%"}))));return node;
}
return {solve:S,calendar:K,timeline,download:W,getState:()=>({inputs:{...d},candidates:[...u]}),setState:v=>{for(const k in d)if(Number.isFinite(v.inputs?.[k]))d[k]=Math.max(0,v.inputs[k]);u=(v.candidates||u).filter(s=>R.some(r=>r.slug===s));},send:rs=>{u=rs.map(r=>r.slug);G("book");},page(){
const s=S(),Y=E("section",{c:"mp book"},T("h2","Farm Book"),T("p",D.ui.tools.farmWarning));
Y.append(E("div",{c:"filters"},[["capital","Capital ($)",1e9],["hours","Hours/week",168],["positions","Max positions",R.length],["protocol","Max %/protocol",100],["chain","Max %/chain",100],["min","Min net/h ($)",1e9]].map(([k,t,max])=>E("label",null,t,E("input",{type:"number",min:0,max,value:d[k],a:"Book "+k,g:e=>{d[k]=Math.max(0,Math.min(max,+e.target.value||0));if(k==="positions")d[k]=Math.floor(d[k]);G("book");}})))));
Y.append(T("p",`${u.length} candidates · ${s.a.length} positions · ${F(s.deployed)} deployed · ${F(s.left)} reserve · ${s.hours.toFixed(2)} hours. Net ${F(s.net)}; return ${F(s.return)} vs T-bill ${F(s.tbill)}.`),T("p",`Greedy ${F(d.capital/100)} steps; slug ties. First-chain caps; plan minutes. Listing-age proxy; reserve yield assumed; net deducts opportunity cost.`));
const tree=E("div",{c:"alloc",r:"img",a:"Allocation width = capital; exact table below. Reserve stays cash."});
[...s.a.map(p=>[p.r.name,p.capital,p.f.verdict==="FARM"?"#b9e5d1":"#f4dfa6"]),["Reserve",s.left,"#dfe7e1"]].filter(p=>p[1]>0).forEach(([t,v,c])=>tree.append(E("div",{z:`flex:${v};background:${c}`,t:t+" "+F(v)})));
Y.append(tree,E("table",{c:"exact"},E("thead",null,E("tr",null,["Protocol","Allocation","Net","Net/h","Setup","Start"].map(v=>T("th",v)))),E("tbody",null,s.a.map(p=>E("tr",null,[p.r.name,F(p.capital),F(p.f.net_usd),F(p.f.net_per_hour),m(p.r).toFixed(2)+" h","W"+p.start].map(v=>T("td",v)))))),T("p",s.a.length?"":"No positive net: cash stays in reserve."));
for(const [name,f] of [["Chain",p=>p.r.chains[0]||"Unknown"],["Category",p=>p.r.category]])Y.append(T("p",name+": "+[...new Set(s.a.map(f))].map(k=>k+" "+F(h(s.a.filter(p=>f(p)===k),p=>p.capital))).join(" · ")));
Y.append(b("Export .ics",()=>W("farm-book.ics",K(s),"text/calendar")),T("h3","Calendar: weeks from snapshot"));
Y.append(timeline(s));return Y;
}};
};
