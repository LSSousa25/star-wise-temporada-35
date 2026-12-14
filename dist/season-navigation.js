(() => {
  const header=document.querySelector('header');
  const selected=document.body.dataset.page==='archive'?'':document.body.dataset.source==='data36.json'?'36':'35';
  const sections=new Set(['panorama','mapas','tripulacao','batalhas','condecoracoes','armamentos','condecoracoes-armamentos','fontes']);
  const labels={panorama:'Panorama',mapas:'Mapas',tripulacao:'Tripulação',batalhas:'Batalhas',condecoracoes:'Medalhas',armamentos:'Armamentos','condecoracoes-armamentos':'Medalhas dos armamentos',fontes:'Sobre os dados'};
  const links=[...document.querySelectorAll('[data-season-link]')];
  const hashSection=()=>sections.has(location.hash.slice(1))?location.hash.slice(1):'';
  const visibleSection=()=>{
    const explicit=hashSection();
    if(explicit)return explicit;
    const edge=header.getBoundingClientRect().height+24;
    const candidates=[...sections].map(id=>({id,element:document.getElementById(id)})).filter(s=>s.element);
    const current=candidates.find(s=>{const r=s.element.getBoundingClientRect();return r.top<=edge&&r.bottom>edge;});
    return current?.id||'';
  };
  function setLink(link,section){
    const target=link.dataset.seasonLink==='36'?'temporada36.html':'temporada35.html';
    link.href=target+(section?'#'+section:'');
    link.title=link.dataset.seasonLink===selected?'Temporada '+selected+' selecionada':'Abrir temporada '+link.dataset.seasonLink+(section?' em '+labels[section]:'');
  }
  function measureHeader(){
    document.documentElement.style.setProperty('--site-header-height',Math.ceil(header.getBoundingClientRect().height)+'px');
  }
  links.forEach(link=>{
    setLink(link,hashSection());
    link.addEventListener('click',event=>{
      if(link.dataset.seasonLink===selected){event.preventDefault();return;}
      setLink(link,visibleSection());
    });
  });
  window.addEventListener('hashchange',()=>links.forEach(link=>setLink(link,hashSection())));
  measureHeader();
  if('ResizeObserver' in window)new ResizeObserver(measureHeader).observe(header);
  else window.addEventListener('resize',measureHeader);
  // As medalhas e os armamentos são montados após o JSON: posicionar a seção
  // somente quando o painel inteiro estiver pronto.
  function restoreSection(){
    const id=hashSection();if(!id)return;
    requestAnimationFrame(()=>{
      measureHeader();
      const element=document.getElementById(id);
      if(element)element.scrollIntoView({block:'start',behavior:'instant'});
    });
  }
  document.addEventListener('season-data-ready',restoreSection,{once:true});
  if(document.body.dataset.ready==='true')restoreSection();
})();
