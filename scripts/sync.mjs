import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
export const root = fileURLToPath(new URL('../', import.meta.url));
const sheetId = '1bkZMJcONTDuupUmrKsj3f0WfykuCANyA5qKTJc3Obzc';
export function parseCSV(text) {
  const rows=[]; let row=[],cell='',quoted=false;
  text=text.replace(/^\uFEFF/,'');
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
    else if(c===','&&!quoted){row.push(cell);cell=''}
    else if((c==='\r'||c==='\n')&&!quoted){row.push(cell);if(row.some(v=>v.trim()))rows.push(row);row=[];cell='';while(text[i+1]==='\r'||text[i+1]==='\n')i++}
    else cell+=c;
  }
  if(quoted)throw Error('CSV com aspas incompletas');
  row.push(cell);if(row.some(v=>v.trim()))rows.push(row);return rows;
}
export function numeric(value){
  const s=String(value??'').trim();if(!s)return null;
  const n=Number(s.replace(/\./g,'').replace(',','.').replace('%','').replace(/\s/g,''));
  if(!Number.isFinite(n))throw Error('Número inválido na planilha');
  return s.includes('%')?n/100:n;
}
function assert(ok,message){if(!ok)throw Error(message)}
function dateISO(s){
  let m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if(m)return m[3]+'-'+m[2]+'-'+m[1]+' '+m[4]+':'+m[5]+':'+(m[6]||'00');
  if(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s))return s;
  throw Error('Data de batalha não reconhecida');
}
function afterHeader(rows,name){let i=rows.findIndex(r=>r[0]===name);assert(i>=0,'Cabeçalho ausente: '+name);return rows.slice(i+1)}
export function transform(sheets,season=35){
  const {resumo,jogadores,batalhas,armamentos}=sheets;
  const teamRows=afterHeader(resumo,'Equipe');
  const teams=['Alfa','Bravo'].map(name=>{
    const r=teamRows.find(r=>r[0]===name);assert(r,'Equipe ausente: '+name);
    const a=r.slice(1,8).map(numeric);
    assert(a.every(n=>n!==null&&n>=0),'Totais de equipe inválidos');
    assert(a[1]+a[2]===a[0]&&a[5]+a[6]===a[0],'Totais de equipe inconsistentes');
    return {name,battles:a[0],wins:a[1],withoutWin:a[2],rate:a[0]?a[1]/a[0]:0,rating:a[4],detailed:a[5],pending:a[6]};
  });
  assert(jogadores[0]?.[0]==='Jogador'&&jogadores[0]?.[2]==='Batalhas','Estrutura de jogadores alterada');
  const players=jogadores.slice(1).filter(r=>r[0]&&r[1]).map(r=>{
    assert(r.length>=22,'Linha incompleta de jogador');
    const a=[r[0],r[1],...r.slice(2,22).map(numeric)];
    assert(a.slice(2).every(n=>n!==null&&n>=0),'Jogador com dados inválidos');
    assert(a[2]>0&&a[3]+a[4]+a[5]===a[2],'Batalhas individuais inconsistentes');
    // Recalcular médias a partir dos totais: o CSV tem números formatados e arredondados.
    a[6]=a[3]/a[2];a[7]=a[11]/a[2];a[8]=a[12]/a[2];a[9]=a[13]/a[2];a[10]=a[14]/a[2];return a;
  }).sort((a,b)=>b[2]-a[2]);
  assert(players.length>0,'Nenhum jogador encontrado');
  assert(players.every(r=>r[21]===season),'A planilha contém uma temporada diferente de '+season);
  assert(new Set(players.map(r=>r[1])).size===players.length,'Jogadores duplicados');
  assert(batalhas[0]?.[0]==='Data/hora Brasília'&&batalhas[0]?.[4]==='Mapa','Estrutura de batalhas alterada');
  const battles=batalhas.slice(1).filter(r=>r[0]).map(r=>{
    assert(['Alfa','Bravo'].includes(r[1])&&['Vitória','Derrota'].includes(r[2])&&r[4]&&r[6],'Batalha inválida');
    const delta=numeric(r[3]);assert(delta!==null,'Variação de rating ausente');
    return [dateISO(r[0]),r[1],r[2],delta,r[4],r[5]||'',r[6],r[7]||''];
  }).sort((a,b)=>b[0].localeCompare(a[0]));
  assert(battles.length>0,'Histórico vazio');
  const keys=battles.map(r=>r[7]?'id:'+r[7]:[r[0].slice(0,16),r[1],r[6]].join('|'));
  assert(new Set(keys).size===keys.length,'Batalhas duplicadas');
  for(const t of teams){
    const a=battles.filter(r=>r[1]===t.name);
    assert(a.length===t.detailed,'Cobertura divergente da equipe '+t.name);
    assert(a.filter(r=>r[2]==='Vitória').length<=t.wins,'Vitórias detalhadas excedem o total');
  }
  const maps=[...new Set(battles.map(r=>r[4]))].map(name=>{
    const a=battles.filter(r=>r[4]===name),w=a.filter(r=>r[2]==='Vitória').length;
    const al=a.filter(r=>r[1]==='Alfa'),br=a.filter(r=>r[1]==='Bravo');
    return [name,a.length,w,a.length-w,w/a.length,al.length,al.length?al.filter(r=>r[2]==='Vitória').length/al.length:0,br.length,br.length?br.filter(r=>r[2]==='Vitória').length/br.length:0];
  });
  const weaponHeader=armamentos.findIndex(r=>r[0]==='Tipo de armamento'&&r[1]==='Destruições');
  assert(weaponHeader>=0,'Cabeçalho de armamentos ausente');
  const weapons=armamentos.slice(weaponHeader+1,weaponHeader+7).map(r=>[r[0],numeric(r[1])]);
  const destroyed=players.reduce((n,r)=>n+r[13],0);
  assert(weapons.length===6&&weapons.every(r=>r[0]&&r[1]!==null&&r[1]>=0),'Armamentos inválidos');
  assert(weapons.reduce((n,r)=>n+r[1],0)===destroyed,'Armamentos não correspondem ao total individual');
  const playerWeaponHeader=armamentos.findIndex(r=>r[0]==='Jogador'&&r[1]==='Batalhas'&&r[3]==='Principal');
  assert(playerWeaponHeader>=0,'Detalhamento de armamentos por jogador ausente');
  const weaponPlayers=armamentos.slice(playerWeaponHeader+1,playerWeaponHeader+1+players.length).map(r=>{
    const player=players.find(p=>p[0]===r[0]);
    assert(player,'Jogador de armamentos não reconhecido');
    const counts=r.slice(3,9).map(numeric);
    assert(counts.length===6&&counts.every(n=>Number.isInteger(n)&&n>=0),'Contagem individual de armamentos inválida');
    assert(numeric(r[1])===player[2]&&numeric(r[2])===player[13]&&counts.reduce((a,b)=>a+b,0)===player[13]&&numeric(r[10])===0,'Armamentos individuais inconsistentes: '+r[0]);
    return {name:r[0],battles:player[2],counts};
  });
  assert(weaponPlayers.length===players.length&&new Set(weaponPlayers.map(p=>p.name)).size===players.length,'Detalhamento de armamentos incompleto ou duplicado');
  weapons.forEach((w,i)=>assert(weaponPlayers.reduce((sum,p)=>sum+p.counts[i],0)===w[1],'Total por armamento divergente: '+w[0]));
  const totalBattles=teams.reduce((n,t)=>n+t.battles,0),totalWins=teams.reduce((n,t)=>n+t.wins,0);
  const totalRow=teamRows.find(r=>r[0]==='Total');
  assert(totalRow&&numeric(totalRow[1])===totalBattles&&numeric(totalRow[2])===totalWins,'Resumo total inconsistente');
  const sourceDate=(resumo.flat().join(' ').match(/Coleta(?: final)?(?: em|:)?\s+(\d{2}\/\d{2}\/\d{4})/i)||[])[1]||null;
  const weaponText=armamentos.slice(0,weaponHeader).flat().filter(v=>v.includes('Contagens da API')).join(' ');
  const weaponDate=(weaponText.match(/\d{2}\/\d{2}\/\d{4}/)||[])[0]||null;
  const period=resumo.find(r=>r[0]?.startsWith('Período'))?.[0]||'';
  const closing=resumo.find(r=>r[0]?.startsWith('Encerramento'))?.[0]||'';
  return {players,battles,maps,teams,weapons,weaponPlayers,summary:{battles:totalBattles,wins:totalWins,rate:totalBattles?totalWins/totalBattles:0,participants:players.length,meanDamage:players.reduce((n,r)=>n+r[11],0)/players.reduce((n,r)=>n+r[2],0),destroyed,detailed:battles.length,pending:totalBattles-battles.length},meta:{sourceDate,weaponDate,period,closing,sheetId,season}};
}
export function transformSeason36(sheets){
  const {coleta,jogadores,batalhas,base}=sheets;
  assert(coleta[0]?.[0]?.includes('Temporada 36'),'Coleta não corresponde à T36');
  const apiLayout=base[0]?.[0]==='account_id'&&base[0]?.[1]==='Jogador na coleta';
  assert((apiLayout||base[0]?.[1]==='ID conta')&&base[0]?.[3]==='Total T36','Base de armamentos não corresponde à T36');
  const baseRows=base.slice(1).filter(r=>r[0]&&r[1]).map(r=>{
    if(!apiLayout)return r;
    const total=numeric(r[3]),known=r.slice(4,9).map(numeric);
    assert(known.length===5&&known.every(n=>Number.isInteger(n)&&n>=0),'Base T36 com contagem inválida');
    const residual=total-known.reduce((a,b)=>a+b,0);
    assert(residual>=0,'Armamentos T36 excedem as destruições da conta');
    return [r[1],r[0],r[2],r[3],...r.slice(4,9),String(residual),'0','0'];
  });
  assert(baseRows.length===jogadores.slice(1).filter(r=>r[0]&&r[1]).length,'Base T36 incompleta');
  baseRows.forEach(r=>assert(jogadores.some(p=>p[0]===r[0]&&p[1]===r[1]),'ID individual divergente na base T36'));
  const names=['Bateria principal','Torpedos','Bateria secundária','Aeronaves','Abalroamento','Sem classificação'];
  const armamentos=[
    ['Tipo de armamento','Destruições'],
    ...names.map((name,i)=>[name,String(baseRows.reduce((n,r)=>n+numeric(r[4+i]),0)).replace(/\B(?=(\d{3})+(?!\d))/g,'.')]),
    ['Jogador','Batalhas','Total','Principal','Torpedos','Secundárias','Aeronaves','Abalroamento','Sem classificação','Média','Conferência'],
    ...baseRows.map(r=>[r[0],r[2],r[3],...r.slice(4,10),r[10],r[11]])
  ];
  const d=transform({resumo:coleta,jogadores,batalhas,armamentos},36);
  const reported=(name)=>numeric(coleta.find(r=>r[0]===name)?.[1]);
  assert(reported('Participantes T36')===d.players.length,'Participantes T36 divergentes');
  assert(reported('Navios destruídos')===d.summary.destroyed,'Destruições T36 divergentes');
  assert(reported('Participações individuais')===d.players.reduce((n,p)=>n+p[2],0),'Participações T36 divergentes');
  d.meta.weaponDate=d.meta.sourceDate;
  d.meta.period='Histórico registrado: '+d.battles.at(-1)[0].slice(0,10).split('-').reverse().join('/')+' a '+d.battles[0][0].slice(0,10).split('-').reverse().join('/');
  d.meta.closing='A T36 apresenta os registros disponíveis na última coleta. As datas do histórico não indicam o início ou encerramento oficial da temporada.';
  d.meta.sheetGid=529971757;
  d.meta.sourceNote='Fontes T36: Coleta T36, Jogadores T36, Batalhas T36 e Base Destruições T36. Resumo, mapas e destaques são calculados a partir dessas bases; as abas de apresentação T36 que ainda contêm valores da T35 não são utilizadas.';
  return d;
}
const tabs={resumo:645668150,jogadores:35001001,batalhas:899896600,armamentos:35004001};
const tabs36={coleta:529971757,jogadores:927848403,batalhas:1282887916,base:1830871794};
async function download(gid){
  const url='https://docs.google.com/spreadsheets/d/'+sheetId+'/export?format=csv&gid='+gid;
  let last;for(let i=0;i<3;i++){try{
    const response=await fetch(url,{signal:AbortSignal.timeout(45000)});
    if(!response.ok)throw Error('Google respondeu HTTP '+response.status);
    const text=await response.text();
    assert(!/<html|<!doctype/i.test(text)&&text.length>30,'A planilha não está disponível como CSV público');
    return parseCSV(text);
  }catch(e){last=e;if(i<2)await new Promise(r=>setTimeout(r,(i+1)*2000))}}
  throw last;
}
async function main(){
  const fixtures=process.argv.indexOf('--fixtures');
  async function collect(selected){
    return Object.fromEntries(await Promise.all(Object.entries(selected).map(async([name,gid])=>[name,fixtures>=0?parseCSV(await readFile(path.join(process.argv[fixtures+1],name+'.csv'),'utf8')):await download(gid)])));
  }
  const results=[];
  for(const config of [{tabs,convert:transform,file:'data.json'},{tabs:tabs36,convert:transformSeason36,file:'data36.json'}]){
    const first=await collect(config.tabs),second=fixtures>=0?first:await collect(config.tabs);
    assert(JSON.stringify(first)===JSON.stringify(second),'A planilha mudou durante a coleta; tente novamente');
    const result=config.convert(second);result.meta.syncedAt=new Date().toISOString();
    results.push({result,target:path.join(root,'dist',config.file)});
  }
  await mkdir(path.join(root,'dist'),{recursive:true});
  for(const {result,target} of results)await writeFile(target+'.tmp',JSON.stringify(result));
  for(const {result,target} of results){await rename(target+'.tmp',target);console.log('T'+result.meta.season+': '+result.players.length+' jogadores, '+result.battles.length+' batalhas, '+result.summary.destroyed+' destruições.');}
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error('Sincronização interrompida: '+e.message+'. A versão anterior foi preservada.');process.exitCode=1});
