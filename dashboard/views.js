window.createViews = function(D, U) {
 const {el:E,fmt:F,state:S,render} = U, R=D.rows;
 const T=(tag,text)=>E(tag,{text}), B=(text,onclick)=>E('button',{text,onclick});
 const box=(cls,...kids)=>E('div',{class:cls},...kids);
 const med=a=>{a.sort((a,b)=>a-b);return a.length?(a[(a.length-1)>>1]+a[a.length>>1])/2:0;};
 const defs=[['TVL',r=>r.tvl_usd],['Odds',r=>r.token_odds],['Implied',r=>r.implied_value_usd],['Net/h',r=>r.farm.net_per_hour],
  ['Setup hours',r=>r.farm_plan.filter(s=>s.week===0).reduce((n,s)=>n+s.minutes/60,0)],['Age years',r=>r.no_token_age_years],['7d change %',r=>r.change_7d]];
 let f={},saved=[];
 try{saved=JSON.parse(localStorage.getItem('radar-views')||'[]',(_,v)=>v==='Infinity'?Infinity:v==='-Infinity'?-Infinity:v);}catch{}
 function update(){S.page='board';U.clearLane();render();}
 function reset(){S.query='';S.tier=S.verdict='all';f={};}
 function live(node,fn){const old=node.closest('.vc');fn();old.remove();update();const next=document.querySelector('.vc');old.querySelector('.filter-state').replaceWith(next.querySelector('.filter-state'));next.replaceWith(old);node.focus();}
 function list(){
  const rows=R.filter(r=>(S.tier==='all'||r.tier===S.tier)&&(S.verdict==='all'||r.farm.verdict===S.verdict)
   &&[r.name,r.slug,r.category,...r.chains].join(' ').toLowerCase().includes(S.query.toLowerCase())
   &&(!f.Category||f.Category.includes(r.category))&&(!f.Chain||r.chains.some(c=>f.Chain.includes(c)))
   &&defs.every(([k,get])=>!f[k]||(get(r)!=null&&get(r)>=f[k][0]&&get(r)<=f[k][1]))
   &&(!f.Capital||(r.farm.break_even_capital_found&&r.farm.break_even_capital_usd<1000)));
  return f.Sort?rows.sort((a,b)=>b.farm.net_per_hour-a.farm.net_per_hour||a.rank-b.rank):rows;
 }
 function criteria(){return Object.entries({...f,...Object.fromEntries(['query','tier','verdict'].filter(k=>S[k]&&S[k]!=='all').map(k=>[k,S[k]]))}).map(([k,v])=>[k,v===true?({Sort:'Net per hour',Capital:'Break-even below $1k',Excluded:'Not ranked'}[k]):k+': '+(Array.isArray(v)?v.map(x=>typeof x==='number'?x.toPrecision(3):x).join('–'):v)]);}
 function controls(){
  const views=[['Best per hour',{Sort:true}],['Prime targets (big & likely)',{TVL:[med(R.map(r=>r.tvl_usd)),Infinity],Odds:[med(R.map(r=>r.token_odds)),1]}],
   ['Watchlist only',{tier:'watchlist'}],['Low-capital farms (< $1k)',{Capital:true}],['Fresh (< 6 months, no token)',{'Age years':[0,.5]}],
   ['Giants ($1B+ TVL)',{TVL:[1e9,Infinity]}],['Cooling off (7d TVL < −10% → WAIT)',{verdict:'WAIT','7d change %':[-Infinity,-10-1e-12]}],['Not ranked — why?',{Excluded:true}]];
  function load(v){reset();f=structuredClone(v);['tier','verdict','query'].forEach(k=>{if(k in f){S[k]=f[k];delete f[k];}});update();}
  const select=(k,vals,multi=false)=>E('select',{id:k,'aria-label':k,multiple:multi?'multiple':null,onchange:e=>{
   if(multi){f[k]=Array.from(e.target.selectedOptions,o=>o.value);if(!f[k].length)delete f[k];}else S[k]=e.target.value;update();
  }},(multi?vals:['all',...vals]).map(v=>E('option',{text:v,value:v,selected:(multi?f[k]?.includes(v):S[k]===v)?'selected':null})));
  const ranges=E('details',null,T('summary','Ranges · TVL / odds / value / time'),defs.map(([k,get])=>{
   const all=R.map(get).filter(v=>v!=null),lo=Math.min(...all),hi=Math.max(...all),range=f[k]||[lo,hi],out=T('output',range.map(n=>n.toPrecision(3)).join(' – '));
   return E('label',null,k,out,[0,1].map(i=>E('input',{type:'range','aria-label':k+(i?' maximum':' minimum'),min:lo,max:hi,step:(hi-lo)/200||1,value:range[i],oninput:e=>live(e.target,()=>{
    const v=[...(f[k]||[lo,hi])];v[i]=Math[i?'max':'min'](+e.target.value,v[1-i]);e.target.value=v[i];f[k]=v;out.textContent=v.map(n=>n.toPrecision(3)).join(' – ');
   })})));
  }));
  const chips=criteria().map(([k,label])=>B(label+' ×',()=>{delete f[k];if(k in S)S[k]=k==='query'?'':'all';update();}));
  return box('vc',box('sv',...views.map(([name,v])=>B(name,()=>load(v))),...saved.map(([name,v])=>B(name,()=>load(v)))),
   box('filters',E('input',{id:'query',type:'search',value:S.query,placeholder:'Search name, slug, category, chain','aria-label':'Search protocols',oninput:e=>live(e.target,()=>S.query=e.target.value)}),
    select('tier',['watchlist','early','off-list']),select('verdict',['FARM','WATCH','SKIP','WAIT']),
    ...['Category','Chain'].map((k,i)=>E('details',null,T('summary',k),select(k,[...new Set(i?R.flatMap(r=>r.chains):R.map(r=>r.category))].sort(),true))),ranges),
   box('filter-state',...chips,B('Clear filters',()=>{reset();update();}),B('Save view',()=>{
    saved.push(['Saved view '+(saved.length+1),structuredClone({...f,query:S.query,tier:S.tier,verdict:S.verdict})]);
    try{localStorage.setItem('radar-views',JSON.stringify(saved,(_,v)=>v===Infinity?'Infinity':v===-Infinity?'-Infinity':v));}catch{}update();
   }),B('Send to Farm Book',e=>e.currentTarget.textContent='Farm Book arrives in row 7')));
 }
 function hist(k,rows){
  const get=defs[k][1],all=R.map(get),lo=Math.min(...all),hi=Math.max(...all),bins=a=>{
   const n=Array(12).fill(0);a.forEach(r=>n[Math.min(11,Math.floor((get(r)-lo)/(hi-lo||1)*12))]++);return n;
  },a=bins(R),s=bins(rows),max=Math.max(...a);
  return box('ghost',...a.map((n,i)=>E('i',{style:'height:'+n/max*22+'px',title:s[i]+' filtered / '+n+' all'},E('i',{style:'height:'+s[i]/(n||1)*100+'%'}))));
 }
 function summary(rows){
  const radar=U.radar(),ids=new Set(rows.map(r=>r.slug));radar.className='mr';
  radar.querySelectorAll('.blip').forEach(n=>{const active=ids.has(n.dataset.slug);n.style.opacity=active?1:.15;n.dataset.active=active;});
  const sum=get=>rows.reduce((n,r)=>n+get(r),0);
  return box('fo',box('',T('h2','Your filtered field'),E('p',{class:'explainer',text:`Showing ${rows.length} ${S.tier==='all'?'ranked':S.tier} protocols${S.verdict==='all'?'':' with verdict '+S.verdict} for ${F(U.scenario().capital_usd)} over ${U.scenario().horizon_weeks} weeks; ${criteria().map(x=>x[1]).join('; ')}; sorted by ${f.Sort?'net per hour':'implied value'}.`}),
   box('ss',...[rows.length+' rows',F(sum(r=>r.tvl_usd))+' TVL',F(sum(r=>r.implied_value_usd))+' implied',(med(rows.map(r=>r.token_odds))*100).toFixed(1)+'% median odds',F(sum(r=>r.farm.net_usd))+' expected net',(sum(r=>r.farm.hours/Math.max(1,r.farm.scenario.horizon_weeks))).toFixed(1)+' h/week'].map(s=>T('strong',s)))),radar);
 }
 return {controls,list,hist,summary,active:()=>Object.keys(f).length||S.query||S.tier!=='all'||S.verdict!=='all',excluded:()=>f.Excluded};
};
