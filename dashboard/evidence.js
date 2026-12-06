window.createEvidence=function (D,U) {
 'use strict';
 const {el:E,fmt:F,svg:V,add:A}=U,v=D.value_diagnostics,o=D.odds_diagnostics,e=D.evidence,R=D.rows;
 const T=(tag,text)=>E(tag,{text});
 const line=(n,x1,y1,x2,y2,stroke='#8fa99b')=>A(n,'line',{x1,y1,x2,y2,stroke});
 const lbl=(n,x,y,text)=>A(n,'text',{x,y},text);
 const dot=(n,x,y)=>A(n,'circle',{cx:x,cy:y,r:3,fill:'#14966b'});
 const chart=(h=180)=>V('svg',{viewBox:`0 0 540 ${h}`,role:'img'});
 const pc=n=>(n * 100).toFixed(2) + '%';
 function exact(rows) {
  const keys=[...new Set(rows.flatMap(Object.keys))];
  const t=E('table',{class:'exact',hidden:''},E('thead',null,E('tr',null,keys.map(h=>T('th',h)))),
   E('tbody',null,rows.map(r=>E('tr',null,keys.map(k=>T('td',String(r[k] ?? '')))))));
  return E('div',null,E('button',{text:'Show table','aria-expanded':'false',onclick:event=>{
   t.hidden=!t.hidden; event.target.textContent=t.hidden ? 'Show table' : 'Hide table';
   event.target.setAttribute('aria-expanded',String(!t.hidden));
  }}),t);
 }
 function card(title,so,plot,rows) {
  plot.setAttribute('aria-label',title);
  return E('section',{class:'dsec e-card'},T('h3',title),T('p',so),plot,exact(rows));
 }
 function bars(rows) {
  const n=chart(rows.length * 34 + 24),max=Math.max(...rows.flatMap(r=>[r[1],r[2]]),1);
  rows.forEach(([name,a,b,kept],i)=>{
   const y=i * 34 + 13;
   lbl(n,0,y + 8,name);
   [a,b].forEach((v,j)=>A(n,'rect',{x:180,y:y + j * 10,width:v / max * 300,height:7,
    fill:kept ? ['#14966b','#43bce3'][j] : 'none',stroke:['#14966b','#43bce3'][j]}));
  });
  lbl(n,180,rows.length * 34 + 18,'Green: LOO/stated · blue: forward/realised');
  return n;
 }
 function plot(rows,max,bands=false,min=0,top=max) {
  const n=chart(),x=v=>40 + (v - min) / (max - min || 1) * 470,y=v=>150 - v / top * 135;
  line(n,40,150,510,150); line(n,40,15,40,150);
  if (min === 0 && top === max) line(n,40,150,510,15);
  if (bands) [2,4].forEach(k=>[-1,1].forEach(sign=>{
   const d=Math.log(k) * sign;
   line(n,x(Math.max(0,-d)),y(Math.max(0,d)),x(Math.min(max,max - d)),y(Math.min(max,max + d)),k === 2 ? '#95c9b1' : '#ccd8d0');
  }));
  rows.forEach(([a,b,lo,hi])=>{
   if (lo != null) line(n,x(a),y(lo),x(a),y(hi));
   dot(n,x(a),y(b));
  });
  lbl(n,40,173,bands ? 'log predicted → · log actual ↑ · ×2 / ×4' : 'Horizontal input → · vertical outcome ↑');
  return n;
 }
 function evidence() {
  const p=v.placebo,cov=Object.entries(D.conformal).map(([band,c])=>({band,...c}));
  const co=e.coefficients,ps=e.predictions,cs=e.cohorts,logs=ps.map(p=>[Math.log(p.predicted),Math.log(p.actual)]);
  const forest=chart(co.length * 14 + 25),vals=co.flatMap(c=>[c.estimate - c.se,c.estimate + c.se]);
  const lo=Math.min(...vals),hi=Math.max(...vals),x=v=>185 + (v - lo) / (hi - lo) * 330;
  line(forest,x(0),0,x(0),co.length * 14);
  co.forEach((c,i)=>{
   const y=i * 14 + 10;
   lbl(forest,0,y + 3,c.term); line(forest,x(c.estimate - c.se),y,x(c.estimate + c.se),y); dot(forest,x(c.estimate),y);
  });
  const brier=[{test:'10-fold',model:o.ten_fold_brier,base:o.ten_fold_base_rate_brier},{test:'Forward',model:o.walk_forward_brier,base:o.walk_forward_base_rate_brier}];
  return E('div',{class:'eg'},
   card('E1 · Retained terms reduce miss','Solid retained; hollow rejected. Lower miss wins.',bars(e.term_ladder.map(t=>[t.term,t.loo,t.walk_forward,t.kept])),e.term_ladder),
   card('E2 · Noise fails selection','Noise must improve both held-out tests.',bars([['Before noise',p.looBefore,p.walkForwardBefore,true],['With noise',p.looAfter,p.walkForwardAfter,p.selected]]),[p]),
   card('E3 · Odds beat the base rate',brier.map(r=>`${r.test} Brier ${r.model.toFixed(4)} vs ${r.base.toFixed(4)}`).join(' · ') + '. No recalibration; snapshot status proxy,not future launches.',plot(o.reliability.map(r=>[r.predicted,r.realised]),1),[...o.reliability,...brier]),
   card('E4 · Bands meet stated coverage',cov.map(c=>`${c.band}: ${pc(c.stated)} stated / ${pc(c.realised)} realised`).join(' · ') + '. Snapshot-conditional.',bars(cov.map(c=>[c.band,c.stated,c.realised,true])),cov),
   card('E5 · Coefficients vary across refits','Whiskers: ± one bootstrap s.e.',forest,co),
   card('E6 · Peer errors span multiples','LOO predictions; ×2 / ×4 guides show miss.',plot(logs,Math.max(...logs.flat()),true),ps),
   card('E7 · Listing cohorts test transfer',e.limitation,plot(cs.map(c=>[c.year,c.miss]),Math.max(...cs.map(c=>c.year)),false,Math.min(...cs.map(c=>c.year)),Math.max(...cs.map(c=>c.miss))),cs),
   card('E8 · Point ranks hide uncertainty',`Mean spread ${D.bootstrap.mean_rank_spread.toFixed(2)} places / ${D.bootstrap.replicates} refits. Listing-age timing proxy; snapshot-conditional.`,plot(R.map(r=>[r.farm.rank_median,r.farm.rank_median,...r.rank_range]),R.length),R.map(r=>({name:r.name,median:r.farm.rank_median,p10:r.rank_range[0],p90:r.rank_range[1]}))));
 }
 function method() {
  const params=R[0].farm.parameters,lanes=[...new Set(D.universe.map(p=>p.lane))];
  const block=(title,...kids)=>E('section',{class:'dsec'},T('h3',title),...kids);
  return E('div',{class:'mp'},
   block('Value follows a fitted bridge',E('p',{class:'formula'},['TVL','×','size/category multiple','×','cohort odds','=','implied value'].map(s=>T('span',s))),T('p','Value is conditional on launch; odds are a snapshot cohort proxy. Neither promises a token.')),
   ['fitted','assumption'].map(b=>block(b === 'fitted' ? 'Fitted inputs' : 'Assumed inputs',T('p',`Active scenario parameters for ${R[0].name}.`),exact(params.filter(p=>p.basis === b)))),
   block('Every protocol has a lane and reason',exact(lanes.map(lane=>{
    const ps=D.universe.filter(p=>p.lane === lane);
    return {lane,count:ps.length,rules:[...new Set(ps.map(p=>p.reason))].join(' ')};
   }))),
   block('Glossary',T('p','P50/P80: empirical residual bands. Rank range: refit P10–P90. Net: expected drop less fees,opportunity cost and risk. FARM/WATCH/SKIP/WAIT follow the shared farm evaluator.')),
   block('Snapshot provenance',T('p',`${D.source} · ${D.as_of} · floor ${F(D.floor_usd)} · ${D.universe.length} protocols · ${R.length} ranked.`),T('p',`Model ${D.model_version} · run hash ${D.run_hash}`),T('p',o.limitation),T('p','not financial advice')));
 }
 return {evidence,method};
};
