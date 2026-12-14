fetch('data.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
  const num=n=>Number(n).toLocaleString('pt-BR');
  const pct=n=>(n*100).toLocaleString('pt-BR',{maximumFractionDigits:1,minimumFractionDigits:1})+'%';
  const values=[[num(d.summary.battles),'batalhas'],[pct(d.summary.rate),'aproveitamento'],[num(d.summary.participants),'participantes'],[num(d.summary.destroyed),'destruições']];
  document.getElementById('archive35-metrics').innerHTML=values.map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join('');
}).catch(()=>{document.getElementById('archive35-metrics').textContent='Abra o arquivo para consultar os dados da campanha.'});
