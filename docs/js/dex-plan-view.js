'use strict';
/* Only loaded on demand, after the localized encounter catalogue is ready. */
window.BB2PlanView=function(host,{el,button,go,profile,links,explore,norm,lang,t,caption}){
const text={
 all:'Conseils|Suggestions|Consigli|Consejos|おすすめ',
 evo:'Évolutions|Evolutions|Evoluzioni|Evoluciones|進化',
 breed:'Œufs|Eggs|Uova|Huevos|タマゴ',
 wild:'Captures|Catches|Catture|Capturas|捕獲',
 route:'Itinéraire|Route planner|Itinerario|Itinerario|周回ルート',
 options:'Filtres et protections|Filters and safeguards|Filtri e protezioni|Filtros y protecciones|絞り込みと保護',
 shiny:'Protéger les shiny|Protect shinies|Proteggi i cromatici|Proteger variocolor|色違いを保護',
 favorites:'Protéger les favoris|Protect favorites|Proteggi i preferiti|Proteger favoritos|お気に入りを保護',
 rare:'Protéger les autres formes|Protect alternate forms|Proteggi le forme alternative|Proteger formas alternativas|別フォルムを保護',
 event:'Protéger les rencontres fatidiques|Protect fateful encounters|Proteggi gli incontri fatidici|Proteger encuentros fatídicos|運命的な出会いを保護',
 party:'Préserver l’équipe|Protect party|Proteggi la squadra|Proteger equipo|手持ちを保護',
 owned:'Équipe et PC uniquement|Party and boxes only|Solo squadra e box|Solo equipo y cajas|手持ちとボックスのみ',
 limit:'5 niveaux maximum|At most 5 levels|Al massimo 5 livelli|Máximo 5 niveles|5レベル以内',
 noBreed:'Sans reproduction|No breeding|Senza allevamento|Sin crianza|育て屋を除く',
 noTrade:'Sans échange|No trades|Senza scambi|Sin intercambios|交換を除く',
 noItems:'Sans objet requis|No item required|Senza strumenti|Sin objetos|道具不要',
 access:'Zones déjà visitées et équipement détecté|Visited areas with detected gear|Aree visitate con strumenti rilevati|Zonas visitadas con equipo detectado|訪問記録と必要な道具あり',
 season:'Toutes saisons|All seasons|Tutte le stagioni|Todas las estaciones|全季節',
 reset:'Réinitialiser|Reset|Ripristina|Restablecer|リセット',
 source:'Équipe|Party|Squadra|Equipo|手持ち',
 pc:'Boîte|Box|Box|Caja|ボックス',
 level:'Niv.|Lv.|Liv.|Nv.|Lv.',
 easy:'Prêt maintenant|Ready now|Pronto ora|Disponible ahora|今すぐ',
 check:'Condition à vérifier|Check condition|Verifica condizione|Comprobar condición|条件を確認',
 friendship:'Bonheur|Friendship|Amicizia|Amistad|なつき度',
 missing:'Objet à obtenir|Item needed|Strumento mancante|Objeto necesario|要入手',
 bag:'Dans le sac|In bag|Nella borsa|En la bolsa|バッグ内',
 held:'Tenu|Held|Tenuto|Equipado|所持',
 remove:'Retirer|Remove|Rimuovi|Quitar|外す',
 partner:'Partenaire à trouver|Partner needed|Serve un partner|Falta una pareja|相手が必要',
 pair:'Partenaire compatible ou Métamorph|Compatible partner or Ditto|Partner compatibile o Ditto|Pareja compatible o Ditto|相性のよい相手かメタモン',
 breedWith:'Pension|Day Care|Pensione|Guardería|育て屋',
 egg:'Œuf à éclore|Hatch this egg|Fai schiudere|Eclosionar|ふかさせる',
 none:'Aucune rencontre sauvage répertoriée|No listed wild encounter|Nessun incontro selvatico noto|Sin encuentro salvaje registrado|野生出現の記録なし',
 regional:'Forme du petit à vérifier|Check offspring form|Verifica la forma del piccolo|Comprobar forma de la cría|子のフォルムを確認',
 random:'Résultat aléatoire|Random offspring|Risultato casuale|Resultado aleatorio|生まれる種類はランダム',
 lock:'Progression à vérifier|Check story progress|Verifica i progressi|Revisa el progreso|進行度を確認',
 gear:'Équipement à vérifier|Check gear|Verifica strumenti|Revisa el equipo|必要な道具を確認',
 alt:'Autres possibilités|Alternatives|Alternative|Alternativas|別の方法',
 left:'Autres entrées à examiner|Other entries to check|Altre voci da verificare|Otras entradas por revisar|その他の未登録',
 import:'Importer une sauvegarde|Import a save|Importa un salvataggio|Importar partida|セーブを読み込む',
 partial:'Données partielles. Réimporte ta sauvegarde pour le Living Dex et les œufs.|Partial data. Reimport your save for Living Dex and eggs.|Dati parziali. Reimporta il salvataggio per il Living Dex e le uova.|Datos parciales. Vuelve a importar para el Living Dex y los huevos.|データ不足です。リビング図鑑とタマゴには再読み込みが必要です。',
 protect:'Seuls les doublons peuvent évoluer. Garde un exemplaire de chaque espèce.|Only duplicates can evolve. Keep one of each species.|Evolvi solo i doppioni. Conserva ogni specie.|Evoluciona solo duplicados. Conserva uno de cada especie.|各種を1匹残すため、重複した個体のみ進化候補になります。',
 how:'Par effort estimé. Chaque conseil est indépendant. Une victoire ou un objet ramassé sert d’indice de visite.|By estimated effort. Each tip is independent. A win or pickup suggests a visit.|Per impegno stimato. Consigli indipendenti. Vittorie e raccolte indicano una visita.|Por esfuerzo estimado. Consejos independientes. Una victoria o recogida indica una visita.|手間の目安順。各候補は独立です。勝利・道具の入手から訪問を推定します。',
 stops:'Zones classées par gain estimé, sans compter deux fois une capture. Les évolutions possibles sont indiquées à part.|Areas ranked by expected gain. Each catch counts once. Possible evolutions are separate.|Aree per rendimento. Catture uniche ed evoluzioni potenziali separate.|Zonas por rendimiento. Cada captura cuenta una vez. Evoluciones posibles aparte.|効率順。捕獲の重複を除き、進化候補は別に表示します。',
 found:'Espèces avec une piste|Species with a suggestion|Specie con suggerimenti|Especies con sugerencias|候補のある種',
 target:'Prochain niveau|Next level|Prossimo livello|Próximo nivel|次のレベル',
 hold:'Faire tenir|Give to parent|Da far tenere|Dar al progenitor|親に持たせる',
 available:'Objets disponibles uniquement|Available items only|Solo strumenti disponibili|Solo objetos disponibles|入手済みの道具のみ',
 noWild:'Œufs sans rencontre sauvage connue|Eggs with no listed wild encounter|Uova senza incontri selvatici noti|Huevos sin encuentro salvaje conocido|野生出現記録のないタマゴ',
 unique:'Dernier exemplaire|Last copy|Ultimo esemplare|Último ejemplar|最後の1匹',
};
const tr=k=>text[k].split('|')[lang<0?1:lang];
const dex=BB2Core.getDex(),wild=[],routes=document.querySelectorAll('#wild .route');
for(const m of dex.mons)for(const r of bb2Obtention.locations(m.k)){
 if(r.kind!=='wild')continue;
 const row=r.el.dataset,i=Number(r.route);
 wild.push({key:m.k,i,phase:routes[i]?.dataset.phase||'',phaseName:r.phase,
  method:row.romMethod||'',methodName:r.method,odds:r.odds,rate:parseFloat(r.odds.replace(',','.'))||0,
  seasons:(row.seasons||'').split(' ').filter(Boolean).map(Number),seasonName:r.seasons,label:r.label,level:r.level});
}
const {by,level,run}=BB2DexPlan.create(dex,wild);
const info=BB2PlanData,held=window.BB2_WILD_HELD;
const base=k=>k.split('-')[0]+'-0',name=k=>by.get(k)?.n||by.get(base(k))?.n||k;
const incense=new Set(Object.values(info.incense).map(r=>r[0]));
const item=id=>{
 if(incense.has(id))return BB2_I18N.t('obtention.incense_item_'+id);
 const [fr,en]=info.items[id]||[];
 return held?.items[id]?.names?.[BB2_LANG]||(lang===0?fr:lang===1?en:BB2_I18N.domain('items',en,en))||en||String(id);
};
const btn=(label,fn)=>button('dp-link',label,fn);
const line=(...parts)=>el('p','',parts.filter(Boolean).join(' · '));
const badge=(label,cls='')=>el('span','dp-tag '+cls,label);
const defaults={shiny:true,event:true,favorites:true,rare:true,season:''};
let pref={...defaults},tab='all',limit=24,model,snapshot,stamp='',terrain,counts;
const top=el('div','dp-bar'),modes=el('div','dp-row'),stats=el('strong','dp-stats');
const tabs=el('div','dp-tabs'),filters=el('details','dp-filters'),opts=el('div','ms-options');
const search=el('input'),note=el('div'),result=el('div','dp-list');
const more=button('cp-btn ms-more',t('more'),()=>{limit+=24;draw();});
const extra=el('details','dp-extra');
search.type='search';search.placeholder=t('search');search.setAttribute('aria-label',t('search'));
search.oninput=()=>{limit=24;draw();};
stats.setAttribute('aria-live','polite');
top.append(el('h2','',caption),modes,stats);
const bar=el('div','dp-bar');bar.append(tabs,search);
filters.append(el('summary','',tr('options')),opts);
host.append(top,bar,filters,note,result,more,extra);
const options=['shiny','favorites','event','rare','party','noBreed','noItems','noTrade','limit','owned','access','available','noWild'];
for(const k of options){
 const l=el('label'),c=el('input');c.type='checkbox';c.checked=!!pref[k];c.name=k;
 c.onchange=()=>{pref[k]=c.checked;rebuild();};l.append(c,el('span','',tr(k)));opts.append(l);
}
const season=el('select');season.setAttribute('aria-label',tr('season'));
season.add(new Option(tr('season'),''));
['Printemps','Été','Automne','Hiver'].forEach((s,i)=>season.add(new Option(BB2_T(s),String(i))));
season.onchange=()=>{pref.season=season.value;rebuild();};
opts.append(season,btn(tr('reset'),()=>{
 pref={...defaults,living:pref.living};season.value=search.value='';
 for(const c of opts.querySelectorAll('input'))c.checked=!!pref[c.name];
 rebuild();
}));
function mode(label,living){
 const b=button('dp-pick',label,()=>{pref.living=living;rebuild();});modes.append(b);return b;
}
const regular=mode('Pokédex',false),living=mode('Living Dex',true);
const buttons={};
for(const k of ['all','evo','breed','wild','route']){
 const b=button('dp-pick',tr(k),()=>{tab=k;limit=24;draw();});tabs.append(b);buttons[k]=b;
}
function fits(r,k){return k==='all'||r.kind===k||k==='breed'&&['egg','partner'].includes(r.kind);}
function matches(r,q){
 return !q||norm([name(r.key),by.get(r.key)?.d,r.label,r.methodName,r.m&&name(r.m.key),r.mate&&name(r.mate.key),
  ...r.items?.map(item)||[],...r.chain?.map(e=>e.label)||[]].join(' ')).includes(q);
}
function refresh(){
 const inv=profile.getPlanInventory(),store=profile.getStorageView();
 if(!inv){stamp='';host.querySelectorAll(':scope > *').forEach(n=>n.hidden=n!==note);
  note.replaceChildren(line(t('hint')),button('cp-btn',tr('import'),()=>go('profile')));return;}
 const mons=[...store.boxMons,...(profile.getTeam()||[]).map(m=>({...m,box:-1}))];
 const missing=profile.getMissingProfile().caught;
 const progress=explore.getMissingExplore(),unclaimed=new Set(progress.items.map(r=>r.key));
 const visited=new Set();
 terrain=new Map();
 ((BB2_I18N.usesEnglishData&&window.BB2_EN?.zones)||window.BB2_EXPLORE_ZONES||[]).forEach((z,i)=>{
  if(z.trainers.some(r=>explore.getTrainerState(r.key)?.done))visited.add(i);
  for(const r of z.items){
   if(!r.pickup&&!r.key.includes(':flag:'))continue;
   if(profile.isItemCollected(r.key))visited.add(i);
   const id=r.pickup?.itemId||info.flags[Number(r.key.split(':flag:')[1])];
   if(!id||!unclaimed.has(r.key))continue;
   if(!terrain.has(id))terrain.set(id,[]);
   terrain.get(id).push({i,key:r.key,label:routes[i]?.querySelector('header h2')?.textContent.trim()||z.name});
  }
 });
 let fav=[];
 try{fav=JSON.parse(localStorage.getItem('bb2-shiny-favorites-v1:'+store.identity)||'[]');}catch{}
 const current=JSON.stringify([inv,missing,mons,fav,[...visited],[...terrain]]);
 if(current===stamp)return;
 snapshot={...inv,mons,missing,visited,favorites:new Set(Array.isArray(fav)?fav:[])};
 counts=new Map();
 for(const m of mons)counts.set(base(m.key),(counts.get(base(m.key))||0)+1);
 for(const n of host.children)n.hidden=false;
 if(!inv.complete||!inv.fresh)pref.living=false;
 living.disabled=!inv.complete||!inv.fresh;
 rebuild();stamp=current;
}
function rebuild(){
 model=run(snapshot,pref);limit=24;
 regular.setAttribute('aria-pressed',String(!pref.living));living.setAttribute('aria-pressed',String(!!pref.living));
 stats.textContent=tr('found')+' · '+model.plans.size+' / '+model.targets.size;
 for(const [k,b] of Object.entries(buttons)){
  const n=k==='route'?model.route.length:[...model.plans.values()].filter(rs=>rs.some(r=>fits(r,k))).length;
  b.textContent=tr(k)+' · '+n;
 }
 draw();
}
function pokemon(k){
 const m=by.get(k),b=btn('',()=>links.dexOpen(k)),pic=profile.getNormalSprite(k);
 if(pic){const img=el('img');img.src=pic;img.alt='';img.loading='lazy';b.append(img);}
 b.classList.add('dp-mon');b.append(el('strong','',name(k)),el('small','','#'+m?.d));return b;
}
function location(m){
 const n=level(m);
 return [(m.box<0?tr('source'):tr('pc')+' '+(m.box+1))+' · #'+(m.slot+1),
  n&&tr('level')+' '+n,m.gender===1?'♀':m.gender===0?'♂':'',m.shiny?'✦':''].filter(Boolean).join(' · ');
}
function itemLine(id,r){
 const row=el('div','dp-item'),carrier=model.carriers.get(id);
 const isHeld=r.m.heldItem===id||r.mate?.heldItem===id||(!snapshot.bag?.includes(id)&&!!carrier);
 const absent=r.lacks.includes(id);
 const sources=held?.farm[id]||{},nav=held?.navFarm?.[id]||{};
 const keys=[...new Set([...Object.keys(sources),...Object.keys(nav)])];
 const inList=window.BB2_ITEMS_GAME?.items?.some(x=>x.itemId===id);
 const open=async()=>{
  if(keys.length)return BB2WildHeld.openItem(id);
  go('key-items');await BB2Lazy.ensure('key-items');
  const card=document.querySelector('#key-items [data-rom-item-id="'+id+'"]');
  window.bb2OpenEvolutionItem(card?.querySelector('.kiwhere b')?.textContent.trim()||item(id));
 };
 row.append(badge(absent?(snapshot.bag?tr('missing'):tr('check')):isHeld?tr('held'):tr('bag'),absent?'warn':'ok'),
  keys.length||inList?btn(item(id),()=>open().catch(console.warn)):el('strong','',item(id)));
 if(isHeld&&carrier&&r.m.heldItem!==id&&r.mate?.heldItem!==id)row.append(line(name(carrier.key),location(carrier)));
 if(incense.has(id)){
  row.append(badge(tr('hold')));
  if(absent)row.append(line(BB2_I18N.t('obtention.incense_shop')));
 }
 if(absent){
  const pickup=terrain.get(id)?.[0];
  if(pickup)row.append(btn('↗ '+pickup.label,()=>links.zoneOpen(pickup.i,true,pickup.key)));
  const k=keys[0];
  if(k){
   const slots=sources[k]?BB2WildHeld.displaySlots(k).find(v=>v[0]===id)?.[1]||[]:[];
   const rates=slots.includes(0)&&slots.includes(1)?['100%']:slots.map(s=>[50,5,1][s]+'%');
   if(nav[k])rates.push('DexNav');
   row.append(btn(name(k)+' · '+rates.join(' / '),()=>open().catch(console.warn)));
  }
 }
 return row;
}
function describe(r,compact=false){
 const block=el('div','dp-way'),m=r.m;
 if(r.kind==='wild'){
  block.append(btn('↗ '+r.label,()=>links.zoneOpen(r.i)),line(r.methodName,r.odds,r.level,r.seasonName,r.phaseName));
  if(r.locked)block.append(badge(tr('lock'),'warn'));
  if(r.gear)block.append(badge(tr('gear'),'warn'));
 }else if(r.kind==='egg'){
  block.append(badge(tr('egg'),'ok'),line(location(m)));
 }else if(r.kind==='breed'||r.kind==='partner'){
  block.append(badge(tr('breedWith')),line(name(m.key),location(m)));
  if(r.mate)block.append(line('+ '+name(r.mate.key),location(r.mate)));
  else block.append(btn('↗ '+(m.gender===1?tr('pair'):name('132-0')),()=>links.dexOpen('132-0')));
  if(r.remove)block.append(line(tr('remove'),item(r.remove)));
  if(r.noWild)block.append(badge(tr('none'),'ok'));
  if(r.regional)block.append(badge(tr('regional'),'warn'));
  if(r.random)block.append(badge(tr('random'),'warn'));
 }else{
  const path=[name(m.key),...r.chain.map(e=>name(e.b))];
  block.append(el('strong','',path.join(' → ')),line(location(m)));
  for(const e of r.chain){
   const friendly=[1,3,36,37,39,42].includes(e.method);
   const label=e.method===4&&e.next&&e.next>e.param?tr('target')+' · '+tr('level')+' '+e.next:e.label;
   block.append(line(label,friendly&&m.friendship!=null&&tr('friendship')+' '+m.friendship,
    e.method===21&&m.moves?.includes(e.param)&&'✓'));
  }
  if(m.heldItem===229)block.append(line(tr('remove'),item(229)));
  if(r.steps)block.append(badge('+'+r.steps+' '+tr('level'),r.steps<=5?'ok':''));
  if(r.condition)block.append(badge(tr('check'),'warn'));
  if(!r.condition&&!r.lacks.length&&!r.steps)block.append(badge(tr('easy'),'ok'));
  if(counts.get(base(m.key))===1)block.append(badge(tr('unique'),'warn'));
  if(r.gain>1)block.append(badge('+'+r.gain+' Pokédex','ok'));
 }
 for(const id of new Set(r.items||[]))block.append(itemLine(id,r));
 if(compact)block.prepend(badge(tr(r.kind)));
 return block;
}
function card(rows){
 const r=rows[0],node=el('article','dp-card'),hd=el('div','dp-row');
 hd.append(pokemon(r.key),badge(tr(r.kind)));node.append(hd,describe(r));
 if(rows.length>1){
  const alt=el('details');alt.append(el('summary','',tr('alt')+' · '+(rows.length-1)));
  alt.ontoggle=()=>{
   if(alt.open&&alt.childElementCount===1)for(const other of rows.slice(1))alt.append(describe(other,true));
  };
  node.append(alt);
 }
 return node;
}
function stop(s,n){
 const node=el('article','dp-card'),hd=el('div','dp-row');
 hd.append(btn((n+1)+' · '+s.encounters[0].label,()=>links.zoneOpen(s.i)),badge('+'+s.encounters.length,'ok'));
 if(s.extra)hd.append(badge(tr('evo')+' ≤ '+s.extra));
 node.append(hd);
 for(const w of s.encounters){
  const row=el('div','dp-stop');row.append(pokemon(w.key),line(w.methodName,w.odds,w.level,w.seasonName,w.phaseName,w.locked&&tr('lock'),w.gear&&tr('gear')));node.append(row);
 }
 return node;
}
function draw(){
 const q=norm(search.value.trim()),itinerary=tab==='route';
 for(const [k,b] of Object.entries(buttons))b.setAttribute('aria-pressed',String(tab===k));
 note.replaceChildren(line(tr(itinerary?'stops':'how')));
 if(pref.living)note.append(line(tr('protect')));
 if(living.disabled)note.append(line(tr('partial')),btn(tr('import'),()=>go('profile')));
 const rows=itinerary?model.route.filter(s=>s.encounters.some(r=>matches(r,q))):
  [...model.plans.values()].map(rs=>rs.filter(r=>fits(r,tab)&&matches(r,q))).filter(rs=>rs.length)
  .sort(([a],[b])=>a.score-b.score||(b.gain||1)-(a.gain||1)||name(a.key).localeCompare(name(b.key),BB2_I18N.locale));
 result.classList.toggle('dp-route',itinerary);
 result.replaceChildren(...rows.slice(0,limit).map(itinerary?stop:card));
 more.hidden=limit>=rows.length;
 if(!rows.length)result.append(line(t(model.targets.size?'empty':'done')));
 const left=[...model.targets].filter(k=>!model.plans.has(k)&&matches({key:k},q));
 extra.hidden=tab!=='all'||!left.length;
 extra.open=false;
 extra.replaceChildren(el('summary','',tr('left')+' · '+left.length));
 extra.ontoggle=()=>{
  if(extra.open&&extra.childElementCount===1)for(const k of left)extra.append(pokemon(k));
 };
}
return refresh;
};
