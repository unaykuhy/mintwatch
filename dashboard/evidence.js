window.createEvidence=function(D,U){
const {el:E,svg:S,add:A}=U,V=D.value_diagnostics,O=D.odds_diagnostics,Q=D.evidence,R=D.rows;
const T=(t,s)=>E(t,{t:s}),I=(s,x,y,X,Y)=>A(s,"line",{x1:x,y1:y,x2:X,y2:Y,s:"#8fa99b"}),
L=(s,x,y,t)=>A(s,"text",{x,y},t),J=(s,x,y)=>A(s,"circle",{cx:x,cy:y,r:3,f:"#14966b"}),
G=(h=180)=>S("svg",{v:`0 0 540 ${h}`,r:"img"}),pct=x=>(100*x).toFixed(2)+"%";
function table(rs){
const ks=[...new Set(rs.flatMap(Object.keys))];
return E("details",null,T("summary","Exact table"),E("table",{c:"exact"},E("thead",null,E("tr",null,ks.map(k=>T("th",k)))),E("tbody",null,rs.map(r=>E("tr",null,ks.map(k=>T("td",String(r[k]??""))))))));
}
function card(n,d,s,rs){
s.setAttribute("aria-label",n);A(s,"title",{},n);A(s,"desc",{},d+" Table below.");
return E("section",{c:"dsec e-card"},T("h3",n),T("p",d),s,table(rs));
}
function bars(rs){
const s=G(34*rs.length+24),m=Math.max(...rs.flatMap(r=>r.slice(1,3)),1);
rs.forEach(([n,a,b,k],i)=>{L(s,0,34*i+21,n);[a,b].forEach((v,j)=>A(s,"rect",{x:180,y:34*i+13+10*j,w:v/m*300,h:7,f:k?["#14966b","#43bce3"][j]:"none",s:["#14966b","#43bce3"][j]}))});
L(s,0,34*rs.length+20,"Green: LOO/stated; blue: later/realised");return s;
}
function plot(rs,a,b,c,q=false){
const s=G(),x=v=>40+(v-a)/(b-a||1)*470,y=v=>150-v/(c||1)*135;
I(s,40,150,510,150);I(s,40,15,40,150);
if(q){I(s,x(a),y(a),x(b),y(b));[2,4].forEach(v=>[-1,1].forEach(k=>{let d=k*Math.log(v);I(s,x(a),y(a+d),x(b),y(b+d))}))}
rs.forEach(([a,b,c,d])=>{if(c!=null)I(s,x(a),y(c),x(a),y(d));J(s,x(a),y(b))});
return s;
}
return {evidence(){
const P=V.placebo,B=Object.entries(D.conformal).map(([band,v])=>({band,...v})),C=Q.coefficients,
p=Q.predictions,c=Q.cohorts,xy=p.map(v=>[Math.log(v.predicted),Math.log(v.actual)]),
s=G(20*C.length+24),vals=C.flatMap(v=>[v.estimate-v.se,v.estimate+v.se]),lo=Math.min(0,...vals),hi=Math.max(...vals),x=v=>185+(v-lo)/(hi-lo)*330;
I(s,x(0),0,x(0),20*C.length);C.forEach((v,i)=>{let y=20*i+12;L(s,0,y+3,v.term);I(s,x(v.estimate-v.se),y,x(v.estimate+v.se),y);J(s,x(v.estimate),y)});
const odds=[{test:"10-fold",model:O.ten_fold_brier,base:O.ten_fold_base_rate_brier},{test:"Forward",model:O.walk_forward_brier,base:O.walk_forward_base_rate_brier},{test:"Held-out isotonic",model:O.isotonic_brier,applied:O.isotonic_applied}];
return E("div",{c:"eg"},
card("E1 · Term selection","Solid kept; hollow rejected.",bars(Q.term_ladder.map(v=>[v.term,v.loo,v.walk_forward,v.kept])),Q.term_ladder),
card("E2 · Noise rejected","Noise must win both.",bars([["Before",P.looBefore,P.walkForwardBefore,true],["With noise",P.looAfter,P.walkForwardAfter,P.selected]]),[P]),
card("E3 · Odds beat base",`Predicted vs observed. Held-out isotonic Brier ${O.isotonic_brier?.toFixed(4)}; ${O.isotonic_applied?"applied":"rejected"}. Listing-age proxy.`,plot(O.reliability.map(v=>[v.predicted,v.realised]),0,1,1),[...O.reliability,...odds]),
card("E4 · Coverage",B.map(v=>`${v.band}: ${pct(v.stated)} stated / ${pct(v.realised)} realised`).join("; ")+". Jackknife+; outer five-fold. Fixed odds/terms; no future guarantee.",bars(B.map(v=>[v.band,v.stated,v.realised,true])),[...B,...D.conformal_predictions]),
card("E5 · Coefficients","±1 bootstrap s.e.; marginal.",s,C),
card("E6 · Peer errors","LOO log predicted vs actual cap; ×2/×4.",plot(xy,0,Math.max(...xy.flat()),Math.max(...xy.flat()),true),p),
card("E7 · Cohort miss","Year vs miss. "+Q.limitation,plot(c.map(v=>[v.year,v.miss]),c[0].year,c.at(-1).year,Math.max(...c.map(v=>v.miss))),c),
card("E8 · Ranks vary",`${D.bootstrap.replicates} refits; spread ${D.bootstrap.mean_rank_spread.toFixed(2)} places; fixed odds, listing-age proxy.`,plot(R.map(v=>[v.rank,v.farm.rank_median,...v.rank_range]),0,R.length,R.length),R.map(({name,rank,rank_range:[p10,p90],farm:f})=>({name,rank,median:f.rank_median,p10,p90}))));
},method(){
const M=(n,...nodes)=>E("section",{c:"dsec"},T("h3",n),...nodes),P=R[0].farm.parameters;
return E("div",{c:"mp"},M("Value",T("p","TVL × fitted multiple × cohort odds = implied value.")),
M("Inputs",table(P)),
M("Universe",table(D.universe.map(p=>({name:p.name,lane:p.lane,reason:p.reason})))),
M("Glossary",T("p","Brier: mean squared probability error; lower better. LOO: leave one out. Walk-forward: older train, later test. P25–P75: middle 50%; P10–P90: middle 80%.")),
M("Provenance",T("p",`${D.source} · ${D.as_of} · ${D.universe.length} protocols.`),T("p",`Model ${D.model_version}; hash ${D.run_hash}`),T("p",O.limitation),T("p","Not financial advice.")));
}};
};
