window.createEvidence=function(D,U){
const {el:E,svg:S,add:A}=U,T=(tag,text)=>E(tag,{t:text});
function table(rows){
 const keys=[...new Set(rows.flatMap(Object.keys))];
 const head=E('thead',null,E('tr',null,keys.map(key=>T('th',key))));
 const body=E('tbody',null,rows.map(row=>E('tr',null,keys.map(key=>T('td',String(row[key]??''))))));
 return E('details',null,T('summary','Exact table'),E('table',{c:'exact'},head,body));
}
return {
 evidence(){
  return E('div',{c:'eg'},D.ui.evidence.map(card=>{
   const chart=S('svg',{v:`0 0 540 ${card.height}`,r:'img',a:card.title});
   A(chart,'title',{},card.title);A(chart,'desc',{},card.desc+' Exact table below.');
   card.nodes.forEach(([tag,attributes,text])=>A(chart,tag,attributes,text));
   return E('section',{c:'dsec e-card'},T('h3',card.title),T('p',card.desc),chart,table(card.rows));
  }));
 },
 method(){
  const section=(name,...nodes)=>E('section',{c:'dsec'},T('h3',name),...nodes);
  return E('div',{c:'mp'},section('Value',T('p','TVL × fitted multiple × cohort odds = implied value.')),
   section('Inputs',table(D.rows[0].farm.parameters)),
   section('Universe',table(D.universe.map(p=>({name:p.name,lane:p.lane,reason:p.reason})))),
   section('Glossary',T('p','Brier: mean squared probability error; lower is better. LOO: leave one out. Walk-forward: older train, later test. P25–P75: middle 50%; P10–P90: middle 80%.')),
   section('Provenance',T('p',`${D.source} · ${D.as_of} · ${D.universe.length} protocols.`),T('p',`Model ${D.model_version}; SHA-256 ${D.run_hash}`),T('p',D.odds_diagnostics.limitation),T('p','Not financial advice.')));
 }
};
};
