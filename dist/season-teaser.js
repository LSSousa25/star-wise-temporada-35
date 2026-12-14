fetch('data36.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(d=>{
  document.getElementById('season36-summary').textContent='Resumo da temporada 36 · Coleta de '+(d.meta.sourceDate||'data não informada')+'. Consulte equipes, mapas, jogadores, batalhas e condecorações.';
  const values=[[num(d.summary.battles),'batalhas do clã'],[pct(d.summary.rate),'aproveitamento'],[num(d.summary.participants),'participantes'],[num(d.summary.destroyed),'navios destruídos']];
  document.getElementById('season36-metrics').innerHTML=values.map(([n,label])=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>').join('');
}).catch(()=>{document.getElementById('season36-summary').textContent='O painel da temporada 36 reúne os dados da mesma planilha. Abra a temporada para consultar os registros disponíveis.'});
