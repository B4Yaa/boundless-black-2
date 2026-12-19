// Register before navigation takes its snapshot. Build lists only while this tab is open.
(()=>{
'use strict';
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
 let category='zones',limit=48,rows=[],dex,frame=0,waiting=false,failed=false,lastRender='';
 const choices={};
 for(const [id,label] of Object.entries(labels)){
  const b=button('ms-choice',label,()=>{
   if(category!==id){category=id;search.value='';limit=48;}
   update();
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
    case 'zones':return {id:r.i,name:r.name,detail:r.phase+' · '+(r.total-r.left)+' / '+r.total,open:()=>links.zoneOpen(r.i,true)};
    case 'items':case 'tms':return {id:r.key,name:r.name,detail:r.places.map(p=>p.name).join(' · '),icon:r.icon,open:()=>links.zoneOpen(r.places[0].i,true,r.key)};
    case 'trainers':return {id:r.ref,name:r.name||'#'+(r.ref+1),detail:r.place,open:()=>links.trainerOpen(r.card)};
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
  const q=norm(search.value.trim()),matches=q?rows.filter(r=>r.query.includes(q)):rows;
  result.textContent=labels[category]+' · '+fmt(matches.length);
  message.hidden=matches.length>0;
  message.textContent=rows.length?t('empty'):t('done');
  more.hidden=matches.length<=limit;
  // Unrelated Live Sync ticks must not reset focus or reload the visible sprites.
  const visible=matches.slice(0,limit);
  const stamp=JSON.stringify([category,...visible.map(r=>[r.id,r.name,r.detail])]);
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
 search.addEventListener('input',()=>{
  limit=48;
  if(category!=='trainers'||BB2Lazy.isLoaded('trainers'))paint();
 });
 addEventListener('bb2:tab-active',e=>{if(e.detail.id==='missing')update();});
 addEventListener('bb2-profile-progress',schedule);
 update();
},{once:true});
})();
