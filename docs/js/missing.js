// Register before navigation takes its snapshot. Build lists only while this tab is open.
(()=>{
'use strict';
const moduleURL=document.currentScript?.src||new URL('js/missing.js',document.baseURI);
const lang=['fr','en','it','es','ja'].indexOf(window.BB2_LANG);
const copy={
 title:['Ce qu’il me manque','What I’m missing','Cosa mi manca','Lo que me falta','未達成の項目'],
 remaining:['Objectifs restants','Remaining goals','Obiettivi rimasti','Objetivos pendientes','残りの目標'],
 search:['Rechercher dans cette catégorie','Search this category','Cerca in questa categoria','Buscar en esta categoría','このカテゴリを検索'],
 empty:['Aucun résultat pour cette recherche.','No matching results.','Nessun risultato.','Sin resultados.','一致する項目がありません。'],
 done:['Catégorie terminée !','Category complete!','Categoria completata!','¡Categoría completada!','このカテゴリは達成済みです！'],
 more:['Afficher la suite','Show more','Mostra altro','Ver más','もっと見る'],
 unknown:['Forme à vérifier','Check the form','Forma da verificare','Forma por verificar','フォルムを確認'],
 retry:['Réessayer','Retry','Riprova','Reintentar','再試行'],
 hint:['Importe ta sauvegarde depuis le profil ou coche les objectifs manuellement.','Import a save from your profile or check off goals manually.','Importa un salvataggio dal profilo o segna gli obiettivi manualmente.','Importa una partida desde el perfil o marca los objetivos manualmente.','プロフィールでセーブデータを読み込むか、手動で達成した項目にチェックを入れてください。']
};
const t=k=>(copy[k]||BB2PlusLabels[k])[lang<0?1:lang];
const el=(tag,cls,text)=>{
 const n=document.createElement(tag);
 if(cls)n.className=cls;
 if(text!=null)n.textContent=text;
 return n;
};
const button=(cls,label,action)=>{
 const b=el('button',cls,label);b.type='button';b.addEventListener('click',action);return b;
};
const tab=el('a','',t('title'));
tab.dataset.tab='missing';tab.href='#missing';tab.setAttribute('role','tab');
tab.setAttribute('aria-controls','missing');tab.setAttribute('aria-selected','false');
document.querySelector('.tabs [data-tab="story-guide"]').after(tab);
const root=el('main');root.id='missing';root.setAttribute('role','tabpanel');root.hidden=true;
root.setAttribute('aria-label',t('title'));document.getElementById('profile').after(root);
const go=id=>document.querySelector('.tabs [data-tab="'+id+'"]').click();

addEventListener('bb2:ready',()=>{
 const profile=window.bb2Profile,explore=window.bb2ExploreProgress,links=window.bb2CompanionLinks;
 if(!profile||!explore||!links)return;
 document.querySelector('.cp-profile-tools')?.append(button('cp-btn',t('title'),()=>tab.click()));
 const labels={zones:t('zones'),caught:'Pokédex',forms:t('forms'),legendary:t('legend'),trainers:t('trainers'),items:t('items'),tms:BB2_T('CT/CS'),badges:t('badges'),leagues:t('league')};
 const regions={u:BB2_T('Unys'),j:'Johto'};
 const fmt=n=>n.toLocaleString(BB2_I18N.locale);
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,"'");
 const header=el('div','ms-head'),title=el('div'),meter=el('div','ms-meter');
 const total=el('strong'),percent=el('span'),bar=el('progress');
 bar.setAttribute('aria-label',t('progress'));
 const hint=el('p','',t('hint'));
 title.append(el('h1','',t('title')),hint);
 meter.append(total,percent,bar);header.append(title,meter);
 const filters=el('div','ms-filters'),actions=el('div','ms-actions'),counts={};
 const search=el('input');search.type='search';search.placeholder=t('search');search.setAttribute('aria-label',t('search'));
 const result=el('h2');result.setAttribute('aria-live','polite');actions.append(result,search);
 const list=el('div','ms-grid'),more=button('cp-btn ms-more',t('more'),()=>{limit+=48;paint();});
 const message=el('p','ms-message');
 root.append(header,filters,actions,list,message,more);
 const caption=['Optimiser mon Pokédex','Optimize my Pokédex','Ottimizza il Pokédex','Optimizar mi Pokédex','図鑑を効率よく埋める'][lang<0?1:lang];
 const host=el('section','dp');
 host.hidden=true;
 let refreshPlan,scheduled;
 const launch=button('cp-btn dp-launch','✦ '+caption,async()=>{
  host.hidden=!host.hidden;
  root.classList.toggle('dp-mode',!host.hidden);
  launch.setAttribute('aria-expanded',String(!host.hidden));
  launch.textContent=host.hidden?'✦ '+caption:'← '+t('title');
  if(host.hidden)return;
  launch.disabled=true;
  try{
   if(!refreshPlan){
    host.textContent='…';
    for(const [name,path] of [['BB2PlanData','dex-plan-data.js?v=633d977192b8e2e9'],['BB2DexPlan','dex-plan.js?v=3880a84d6adfc3c6'],['BB2PlanView','dex-plan-view.js?v=03f9ac63c3fae642']]){
     if(window[name])continue;
     await new Promise((ok,fail)=>{
      const s=el('script');s.src=new URL(path,moduleURL);
      s.onload=()=>window[name]?ok():fail(Error(name));s.onerror=()=>fail(Error(path));
      document.head.append(s);
     });
    }
    host.replaceChildren();
    refreshPlan=window.BB2PlanView(host,{el,button,go,profile,links,explore,norm,lang,t,caption});
   }
   refreshPlan();
  }catch(err){
   console.warn('Pokédex',err);refreshPlan=null;
   host.replaceChildren(button('cp-btn',t('retry'),()=>{host.hidden=true;launch.click();}));
  }finally{launch.disabled=false;}
 });
 launch.setAttribute('aria-expanded','false');
 header.after(launch,host);
 function queuePlan(){
  if(!root.hidden&&!host.hidden&&refreshPlan&&!scheduled)scheduled=setTimeout(()=>{
   scheduled=null;if(!root.hidden&&!host.hidden)refreshPlan?.();
  },180);
 }
 addEventListener('bb2-profile-progress',queuePlan);
 addEventListener('bb2:tab-active',e=>{if(e.detail.id==='missing')queuePlan();});
 let category='zones',limit=48,rows=[],dex,frame=0,waiting=false,failed=false,lastRender='';
 const prefKey='bb2-missing-filters-v1';
 let prefs;
 try{prefs=JSON.parse(localStorage.getItem(prefKey));}catch{}
 if(!prefs||typeof prefs!=='object')prefs={};
 if(Object.prototype.hasOwnProperty.call(labels,prefs.category))category=prefs.category;
 search.value=typeof prefs.query==='string'?prefs.query:'';
 const toolbar=el('div','ms-options');
 function select(values,saved){
  const n=el('select');n.setAttribute('aria-label',values[0][1]);
  for(const [id,title] of values){const o=el('option','',title);o.value=id;n.append(o);}
  n.value=values.some(([id])=>id===saved)?saved:values[0][0];return n;
 }
 const region=select([['all',t('regions')],['u',regions.u],['j',regions.j]],prefs.region);
 const stage=select([['all',t('stages')],['pre',t('before')],['post',t('after')]],prefs.stage);
 const order=select([['all',t('routeOrder')],['less',t('less')],['most',t('most')]],prefs.order);
 const single=el('input');single.type='checkbox';single.checked=prefs.single===true;
 const singleLabel=el('label','',t('onlyOne'));singleLabel.prepend(single);
 const reset=button('cp-btn',t('clearFilters'),()=>{
  region.value=stage.value=order.value='all';search.value='';single.checked=false;changeFilter();
 });
 toolbar.append(region,stage,order,singleLabel,reset);actions.after(toolbar);
 function remember(){
  try{localStorage.setItem(prefKey,JSON.stringify({category,query:search.value,region:region.value,stage:stage.value,order:order.value,single:single.checked}));}catch{}
 }
 function changeFilter(){
  limit=48;remember();
  if(category!=='trainers'||BB2Lazy.isLoaded('trainers'))paint();
 }
 for(const n of [region,stage,order,single])n.addEventListener('change',changeFilter);
 function matchesPhase(phase){
  return (phase||'').split(' ').some(p=>
   (region.value==='all'||region.value===(p==='johto'?'j':'u'))&&
   (stage.value==='all'||stage.value===(p==='johto'?'post':p)));
 }
 const choices={};
 for(const [id,label] of Object.entries(labels)){
  const b=button('ms-choice',label,()=>{
   if(category!==id){category=id;search.value='';limit=48;}
   remember();update();
  });
  counts[id]=el('strong');b.append(counts[id]);filters.append(b);choices[id]=b;
 }
 function loadTrainers(){
  if(waiting)return;
  waiting=true;
  BB2Lazy.ensure('trainers').catch(()=>{failed=true;}).finally(()=>{waiting=false;schedule();});
 }
 function pokemon(entry){
  const k=entry.key||entry,m=dex.get(k);
  return {id:k,name:m?.n||k,detail:'#'+String(m?.d??'').padStart(3,'0')+(entry.unresolved?' · '+t('unknown'):''),
   icon:profile.getNormalSprite(k),open:()=>links.dexOpen(k)};
 }
 function update(){
  if(root.hidden)return;
  const geographic=['zones','items','tms','trainers'].includes(category);
  region.hidden=stage.hidden=!geographic;
  order.hidden=singleLabel.hidden=category!=='zones';
  const p=profile.getMissingProfile(),s=p.summary,z=explore.getMissingExplore(category==='trainers');
  const data={...p,...z,items:z.items.filter(r=>!r.key.startsWith('tm:')),tms:z.items.filter(r=>r.key.startsWith('tm:')),
   leagues:Object.keys(s.leagues).filter(k=>!s.leagues[k])};
  hint.hidden=!!profile.getTrainerIdentity()||s.overallComplete>0;
  total.textContent=t('remaining')+' · '+fmt(s.overallTotal-s.overallComplete);
  percent.textContent=fmt(s.overallComplete)+' / '+fmt(s.overallTotal)+' · '+s.overallPercent.toLocaleString(BB2_I18N.locale,{maximumFractionDigits:1})+' %';
  bar.max=s.overallTotal;bar.value=s.overallComplete;
  for(const id of Object.keys(labels)){
   choices[id].setAttribute('aria-pressed',String(category===id));
   counts[id].textContent=fmt(data[id].length);
  }
  if(category==='trainers'&&data.trainers.length&&!BB2Lazy.isLoaded('trainers')){
   lastRender='';list.replaceChildren();more.hidden=true;message.hidden=false;result.textContent=labels.trainers;
   if(failed){
    message.replaceChildren(button('cp-btn',t('retry'),()=>{failed=false;update();}));
   }else{message.textContent=t('loading');loadTrainers();}
   return;
  }
  if(['caught','forms','legendary'].includes(category)&&!dex)dex=new Map(BB2Core.getDex().mons.map(m=>[m.k,m]));
  rows=data[category].map(r=>{
   switch(category){
    case 'zones':return {id:r.i,phase:r.phaseId,left:r.left,name:r.name,detail:r.phase+' · '+(r.total-r.left)+' / '+r.total,open:()=>links.zoneOpen(r.i,true)};
    case 'items':case 'tms':return {id:r.key,name:r.name,places:r.places,icon:r.icon};
    case 'trainers':return {id:r.ref,phase:r.card?.dataset.phase,name:r.name||'#'+(r.ref+1),detail:r.place,open:()=>links.trainerOpen(r.card)};
    case 'badges':return {name:r.name,detail:regions[r.region]+' · '+r.leader,icon:window.BB2_BADGE_IMAGES?.[r.region]?.[r.i],open:()=>{
     go('profile');document.querySelector('.pf-badge-panel')?.scrollIntoView({block:'center'});
    }};
    case 'leagues':return {name:r==='unova'?regions.u:regions.j,detail:labels.leagues,open:()=>go('story-guide')};
    default:return pokemon(r);
   }
  });
  for(const row of rows)row.query=norm(row.name+' '+(row.detail||''));
  paint();
 }
 function paint(){
  const q=norm(search.value.trim()),matches=[];
  for(let row of rows){
   if(row.phase&&!matchesPhase(row.phase))continue;
   if(category==='zones'&&single.checked&&row.left!==1)continue;
   if(row.places){
    const places=row.places.filter(p=>matchesPhase(p.phase));
    if(!places.length)continue;
    const detail=places.map(p=>p.name).join(' · ');
    const target=places.find(p=>q&&norm(p.name).includes(q))||places[0];
    row={...row,detail,target:target.i,query:norm(row.name+' '+detail),open:()=>links.zoneOpen(target.i,true,row.id)};
   }
   if(!q||row.query.includes(q))matches.push(row);
  }
  if(category==='zones'&&order.value!=='all')matches.sort((a,b)=>(a.left-b.left)*(order.value==='less'?1:-1));
  result.textContent=labels[category]+' · '+fmt(matches.length);
  message.hidden=matches.length>0;
  message.textContent=rows.length?t('noMatches'):t('done');
  more.hidden=matches.length<=limit;
  // Unrelated Live Sync ticks must not reset focus or reload the visible sprites.
  const visible=matches.slice(0,limit);
  const stamp=JSON.stringify([category,...visible.map(r=>[r.id,r.name,r.detail,r.target])]);
  if(stamp===lastRender)return;
  lastRender=stamp;
  const frag=document.createDocumentFragment();
  for(const r of visible){
   const card=button('ms-entry','',r.open);
   if(r.icon){const img=el('img');img.alt='';img.loading='lazy';img.src=r.icon;card.append(img);}
   const info=el('span');info.append(el('strong','',r.name),el('small','',r.detail));
   card.append(info);frag.append(card);
  }
  list.replaceChildren(frag);
 }
 function schedule(){
  if(!root.hidden&&!frame)frame=requestAnimationFrame(()=>{frame=0;update();});
 }
 search.addEventListener('input',changeFilter);
 addEventListener('bb2:tab-active',e=>{if(e.detail.id==='missing')update();});
 addEventListener('bb2-profile-progress',schedule);
 update();
},{once:true});
})();
