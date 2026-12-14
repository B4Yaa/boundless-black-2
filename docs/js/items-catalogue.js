/* V5.5: verified machine identities and shard-tutor catalogue.
 * Existing item cards, translations and acquisition/progression keys stay intact. */
(() => {
 'use strict';
 const C=window.BB2_ITEMS_GAME, D=BB2Core.getDex();
 const translate=BB2_I18N.t;
 const T=(key,params)=>translate('tutors.'+key,params);
 const must=(ok,why)=>{if(!ok)throw Error('Items catalogue: '+why);};
 must(C?.schema===1,'invalid schema');
 const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const byKey=new Map(D.mons.map(m=>[m.k,m]));
 const byMove=new Map(), compat=new Map(), specialByKey=new Map();
 const special=window.BB2_SPECIAL_TUTORS;
 must(special?.schema===1&&special.moves.length===9,'invalid special tutors');
 const groups=[...C.groups,{color:'special',id:5,moves:special.moves}];
 for(const group of groups)for(const m of group.moves){
  must(!byMove.has(m.moveId)&&D.moves[m.moveId],'invalid tutor move');
  byMove.set(m.moveId,{...m,color:group.color});compat.set(m.moveId,[]);
 }
 for(const [key,ids] of Object.entries(C.monTutors)){
  must(byKey.has(key),'unknown Pokemon '+key);
  for(const id of ids){must(compat.has(id),'unknown tutor '+id);compat.get(id).push(key);}
 }
 for(const move of special.moves){
  must(['meloetta','opelucid','keldeo','pwt'].includes(move.location),'unknown special tutor location');
  must(Array.isArray(move.compatibleKeys)&&new Set(move.compatibleKeys).size===move.compatibleKeys.length,'duplicate special tutor keys');
  for(const key of move.compatibleKeys){
   must(byKey.has(key),'unknown special tutor Pokemon '+key);
   compat.get(move.moveId).push(key);
   if(!specialByKey.has(key))specialByKey.set(key,[]);
   specialByKey.get(key).push(move.moveId);
  }
 }
 const machines=new Map(C.machines.map(m=>[m.code,m]));
 must(machines.size===201,'machine count');
 function bindMachines(){
  must(C.fragmentHashes.tms===BB2_ITEMS_MANIFEST.tms.sha256,'TM reference mismatch');
  const rows=document.querySelectorAll('#tms .tm-row');must(rows.length===machines.size,'TM row count');
  for(const row of rows){
   const code=row.dataset.code.replace(/^CT/,'TM').replace(/^CS/,'HM'),m=machines.get(code);
   must(m&&D.moves[m.moveId],'unknown machine '+code);
   row.dataset.romItemId=String(m.itemId);row.dataset.romMoveId=String(m.moveId);
   // Preserve the historic source and code markup; move name/type now come from the shared catalogue.
   const heading=row.querySelector('.tm-name b'),name=heading.textContent;
   const prefix=name.match(/^\S+/)?.[0]||row.dataset.code;
   heading.textContent=prefix+' '+D.moves[m.moveId][0];
   row.querySelector('.tm-name > span').textContent=D.types[D.moves[m.moveId][1]];
  }
 }
 function injectCharmKeyItems(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Objets clés"]');
  const grid=sec?.querySelector('.kigrid');
  if(!sec||!grid||sec.dataset.bb2Charms==='1')return;
  sec.dataset.bb2Charms='1';
  const catLabel=translate('items.cat_key_items');
  const exclLabel=translate('items.excluded');
  const charms=[
   {
    id:'631',
    img:'img/Bag_Oval_Charm_SV_Sprite.png',
    nameKey:'items.oval_charm_name',
    descKey:'items.oval_charm_desc',
    exclKey:'items.oval_charm_excluded',
    aliases:'Oval Charm Charme Ovale Ovamuleto'
   },
   {
    id:'632',
    img:'img/Bag_Shiny_Charm_SV_Sprite.png',
    nameKey:'items.shiny_charm_name',
    descKey:'items.shiny_charm_desc',
    exclKey:'items.shiny_charm_excluded',
    aliases:'Shiny Charm Charme Chroma Cromamuleto'
   }
  ];
  const doc=root.ownerDocument;
  for(const ch of charms){
   const art=doc.createElement('article');
   art.className='kirow item-card';
   art.dataset.itemAliases=ch.aliases;
   art.dataset.romItemId=ch.id;
   const head=doc.createElement('div');head.className='item-card-head';
   const kicon=doc.createElement('span');kicon.className='kicon';
   const im=doc.createElement('img');im.alt='';im.width=28;im.height=28;im.loading='lazy';im.src=ch.img;
   kicon.append(im);
   const kiwhere=doc.createElement('div');kiwhere.className='kiwhere';
   const b=doc.createElement('b');b.textContent=translate(ch.nameKey);
   const catSp=doc.createElement('span');catSp.textContent=catLabel;
   kiwhere.append(b,catSp);
   head.append(kicon,kiwhere);
   const sources=doc.createElement('div');sources.className='item-sources';
   const src=doc.createElement('div');src.className='item-source';
   const srcTxt=doc.createElement('span');srcTxt.className='item-source-text';srcTxt.textContent=translate(ch.descKey);
   src.append(srcTxt);
   const det=doc.createElement('details');det.className='item-source';
   const sum=doc.createElement('summary');
   const sumLbl=doc.createElement('span');sumLbl.className='item-source-label';sumLbl.textContent=exclLabel;
   sum.append(sumLbl);
   const exclP=doc.createElement('div');exclP.className='item-source-text';exclP.style.padding='4px 0 2px';exclP.textContent=translate(ch.exclKey);
   det.append(sum,exclP);
   sources.append(src,det);
   art.append(head,sources);
   grid.append(art);
  }
  const secCnt=sec.querySelector('h2 .item-section-count');
  if(secCnt)secCnt.textContent=String(grid.querySelectorAll('.item-card').length);
  const keyBtn=root.querySelector('.item-filter[data-item-filter="Objets clés"] span');
  if(keyBtn)keyBtn.textContent=String(grid.querySelectorAll('.item-card').length);
  const allBtn=root.querySelector('.item-filter[data-item-filter="Tous"] span');
  if(allBtn)allBtn.textContent=String(root.querySelectorAll('.item-card').length);
  const tabBadge=document.querySelector('.tabs [data-tab="key-items"] span');
  if(tabBadge)tabBadge.textContent=String(root.querySelectorAll('.item-card').length);
 }
 function injectAmuletCoin(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Combat"]'),grid=sec?.querySelector('.kigrid');
  if(!grid||grid.querySelector('[data-rom-item-id="223"]'))return;
  const doc=root.ownerDocument;
  const make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const art=make('article','kirow item-card');art.dataset.romItemId='223';art.dataset.itemAliases='Pièce Rune Amulet Coin Monetamuleto Moneda Amuleto';
  const head=make('div','item-card-head'),icon=make('span','kicon'),img=make('img');
  img.src='img/items-rom/amulet-coin.png';img.alt='';img.width=32;img.height=32;img.loading='lazy';img.decoding='async';icon.append(img);
  const where=make('div','kiwhere');where.append(make('b','',translate('items.amulet_coin_name')),make('span','',translate('items.amulet_coin_category')));head.append(icon,where);
  const sources=make('div','item-sources');
  for(const [label,description] of [[translate('items.amulet_coin_gift'),translate('items.amulet_coin_castelia')],[translate('items.amulet_coin_ground'),translate('items.amulet_coin_goldenrod')]]){
   const src=make('div','item-source');src.append(make('span','item-source-label',label),make('span','item-source-text',description));sources.append(src);
  }
  art.append(head,sources);grid.append(art);
  const count=grid.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
  for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector('.item-filter[data-item-filter="Combat"] span'),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
 }
 // ROM v1.0.10: the Wii's Shards option is repeatable, not an Explore Area objective.
 function injectShardCheat(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Codes de triche"]'),grid=sec?.querySelector('.kigrid');
  if(!grid||grid.querySelector('[data-bb2-shard-cheat]'))return;
  const doc=root.ownerDocument;
  const make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const label=translate('items.shard_cheat_label'),description=translate('items.shard_cheat_description');
  const source=()=>{const src=make('div','item-source');src.dataset.bb2ShardCheatSource='1';src.append(make('span','item-source-label',label),make('span','item-source-text',description));return src;};
  const art=make('article','kirow item-card');art.dataset.bb2ShardCheat='1';art.dataset.itemAliases='Tessons Shards Cocci Partes Wii 999';
  const head=make('div','item-card-head'),icon=make('span','kicon'),img=make('img');
  img.src='img/items-rom/item-0072.png';img.alt='';img.width=32;img.height=32;img.loading='lazy';img.decoding='async';icon.append(img);
  const where=make('div','kiwhere');where.append(make('b','',translate('items.shard_cheat_name')),make('span','',label));head.append(icon,where);
  const sources=make('div','item-sources');sources.append(source());art.append(head,sources);grid.append(art);
  for(const id of [72,73,74,75]){
   const target=root.querySelector(`.item-card[data-rom-item-id="${id}"] .item-sources`);
   if(target&&!target.querySelector('[data-bb2-shard-cheat-source]'))target.append(source());
  }
  const count=grid.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
  for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector('.item-filter[data-item-filter="Codes de triche"] span'),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
 }
 function injectV110Items(root){
  const doc=root.ownerDocument;
  const make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const entries=[{category:'Codes de triche',cat:'items.cat_v110_cheat',kind:'egg_move_cheat',alias:'Egg Move Relearner Wii capacités Œuf Mirror Herb Herbe Miroir Erba Specchio Hierba Copia'}];
  for(const entry of entries){
   const sec=root.querySelector(`section.keyitems[data-item-category="${entry.category}"]`),grid=sec?.querySelector('.kigrid');
   if(!grid||grid.querySelector(`[data-v110-item="${entry.kind}"]`))continue;
   const art=make('article','kirow item-card');art.dataset.v110Item=entry.kind;art.dataset.itemAliases=entry.alias;
   if(entry.id)art.dataset.romItemId=String(entry.id);
   const head=make('div','item-card-head'),icon=make('span','kicon'),where=make('div','kiwhere');
   const img=make('img');img.src='img/f50fcb7bb91c5dc3.png';img.alt='';img.width=28;img.height=32;img.loading='lazy';img.decoding='async';icon.append(img);
   where.append(make('b','',translate('items.'+entry.kind+'_name')),make('span','',translate(entry.cat)));head.append(icon,where);
   const sources=make('div','item-sources'),src=make('div','item-source');src.append(make('span','item-source-text',translate('items.'+entry.kind+'_description')));sources.append(src);
   if(!entry.id){const state=make('span','item-source-label');state.dataset.v110Event='eggMoveCheat';state.hidden=true;sources.append(state);}
   art.append(head,sources);grid.append(art);
   const count=grid.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
   for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector(`.item-filter[data-item-filter="${entry.category}"] span`),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
  }
  refreshV110Events();
 }
 function refreshV110Events(){
  const state=window.bb2Profile?.getV110EventState?.();
  for(const node of document.querySelectorAll('[data-v110-event]')){
   const k=node.dataset.v110Event,v=state?.[k];
   node.hidden=v==null;
   node.textContent=v==null?'':translate(k==='starter'?(v?'events.v110_obtained':'events.v110_not_obtained'):(v?'events.v110_on':'events.v110_off'));
  }
 }
 window.addEventListener?.('bb2-profile-progress',refreshV110Events);
 window.addEventListener?.('bb2-save-applied',refreshV110Events);
 window.addEventListener?.('bb2:ready',refreshV110Events);
 // Evolution scrolls: the acquisition event is informational, not an Explore Area objective.
 const scrollLocale=Object.freeze({
  fr:{names:['Rouleau des Ténèbres','Rouleau de l’Eau'],category:'Évolution',obtain:'Parler à Goyah dans sa maison à Amaillide une fois le bonheur de Wushours au maximum, avec Wushours dans l’équipe. Il proposera un choix entre les deux rouleaux.',uses:['Permet de faire évoluer Wushours en Shifours (Style Poing Final, Combat/Ténèbres).','Permet de faire évoluer Wushours en Shifours (Style Mille Poings, Combat/Eau).']},
  en:{names:['Scroll of Darkness','Scroll of Waters'],category:'Evolution',obtain:'Speak to Alder at his house in Floccesy Town once Kubfu has maximum friendship, with Kubfu in your party. He will offer a choice between the two scrolls.',uses:['Evolves Kubfu into Single Strike Urshifu (Fighting/Dark).','Evolves Kubfu into Rapid Strike Urshifu (Fighting/Water).']},
  it:{names:['Rotolo del Buio','Rotolo dell’Acqua'],category:'Evoluzione',obtain:'Parla con Nardo nella sua casa a Venturia quando Kubfu ha raggiunto il massimo dell’amicizia, tenendolo in squadra. Ti proporrà di scegliere uno dei due rotoli.',uses:['Fa evolvere Kubfu in Urshifu Singolcolpo (Lotta/Buio).','Fa evolvere Kubfu in Urshifu Pluricolpo (Lotta/Acqua).']},
  es:{names:['Rollo de las Sombras','Rollo de las Aguas'],category:'Evolución',obtain:'Habla con Mirto en su casa de Pueblo Ocre cuando Kubfu tenga la amistad al máximo y esté en tu equipo. Te ofrecerá elegir uno de los dos rollos.',uses:['Evoluciona a Kubfu en Urshifu Estilo Brusco (Lucha/Siniestro).','Evoluciona a Kubfu en Urshifu Estilo Fluido (Lucha/Agua).']},
  ja:{names:['あくのかけじく','みずのかけじく'],category:'進化',obtain:'ダクマのなつき度を最大にし、手持ちに入れた状態でサンギタウンの家にいるアデクに話しかけます。2種類の掛け軸のうち、どちらか1つを選べます。',uses:['ダクマをウーラオス（いちげきのかた、かくとう・あく）に進化させる。','ダクマをウーラオス（れんげきのかた、かくとう・みず）に進化させる。']}
 });
 const scrollKeys=['962-0','962-1'];
 const scrollImages=['scroll-of-darkness','scroll-of-waters'];
 const scrollText=()=>scrollLocale[(window.BB2_LANG||window.BB2_I18N?.locale||'en').split('-')[0]]||scrollLocale.en;
 const scrollIndex=(a,b)=>a==='1069-0'?scrollKeys.indexOf(b):-1;
 window.BB2EvolutionScrolls=Object.freeze({text:scrollText,index:scrollIndex});
 function injectEvolutionScrolls(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Évolution"]'),grid=sec?.querySelector('.kigrid');
  must(grid,'evolution category missing');
  const doc=root.ownerDocument,local=scrollText();
  const make=(tag,cls,value)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  for(const [i,id] of scrollImages.entries()){
   if(grid.querySelector(`[data-evolution-scroll="${id}"]`))continue;
   const art=make('article','kirow item-card');art.dataset.evolutionScroll=id;
   art.dataset.itemAliases=Object.values(scrollLocale).map(l=>l.names[i]).join(' ')+(i===0?' Darkness Scroll Rouleau Tenebres':' Water Scroll Rouleau Eau');
   const head=make('div','item-card-head'),icon=make('span','kicon'),img=make('img');
   img.src='img/items-rom/'+id+'.png';img.alt='';img.width=32;img.height=32;img.loading='lazy';img.decoding='async';icon.append(img);
   const where=make('div','kiwhere');where.append(make('b','',local.names[i]),make('span','',local.category));head.append(icon,where);
   const sources=make('div','item-sources');
   for(const desc of [local.obtain,local.uses[i]]){const src=make('div','item-source');src.append(make('span','item-source-text',desc));sources.append(src);}
   art.append(head,sources);grid.append(art);
  }
  const count=sec.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
  for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector('.item-filter[data-item-filter="Évolution"] span'),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
 }

 // Super Rod: Renouet/Nuvema Town gift location confirmed in BB2 v1.1.0 by the player.
 const superRodLocale=Object.freeze({
  fr:['Méga Canne','Objets clés','Après la Ligue d’Unys','Renouet — parler à Spruce Keteleeria, le père de la Professeure Keteleeria, dans son laboratoire.'],
  en:['Super Rod','Key Items','After the Unova League','Nuvema Town — speak to Cedric Juniper, Professor Juniper’s father, in her laboratory.'],
  it:['Super Amo','Strumenti base','Dopo la Lega di Unima','Soffiolieve — parla con il padre della Professoressa Aralia nel suo laboratorio.'],
  es:['Supercaña','Objetos clave','Después de la Liga de Teselia','Pueblo Arcilla — habla con el padre de la Profesora Encina en su laboratorio.'],
  ja:['すごいつりざお','たいせつなもの','イッシュリーグクリア後','カノコタウン — アララギ博士の研究所で、博士の父親に話しかける。']
 });
 function injectSuperRod(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Objets clés"]'),grid=sec?.querySelector('.kigrid');
  if(!grid||grid.querySelector('[data-rom-item-id="447"]'))return;
  const doc=root.ownerDocument,local=superRodLocale[(window.BB2_LANG||window.BB2_I18N?.locale||'en').split('-')[0]]||superRodLocale.en;
  const make=(tag,cls,value)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n;};
  const art=make('article','kirow item-card');art.dataset.romItemId='447';art.dataset.itemAliases='Méga Canne Mega Canne Super Rod Super Amo Supercaña すごいつりざお';
  const head=make('div','item-card-head'),icon=make('span','kicon'),img=make('img');
  img.src='img/items-rom/item-0447.png';img.alt='';img.width=30;img.height=30;img.loading='lazy';img.decoding='async';icon.append(img);
  const where=make('div','kiwhere');where.append(make('b','',local[0]),make('span','',local[1]));head.append(icon,where);
  const sources=make('div','item-sources'),src=make('div','item-source');src.append(make('span','item-source-label',local[2]),make('span','item-source-text',local[3]));sources.append(src);
  art.append(head,sources);grid.append(art);
  const count=grid.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
  for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector('.item-filter[data-item-filter="Objets clés"] span'),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
 }

 function bindItems(root){
  must(C.fragmentHashes['key-items']===BB2_ITEMS_MANIFEST['key-items'].sha256,'item reference mismatch');
  const rows=root.querySelectorAll('.item-card');must(rows.length===C.items.length,'item row count');
  C.items.forEach((m,i)=>{
   must(m.index===i,'item order');
   if(m.itemId!==null)rows[i].dataset.romItemId=String(m.itemId);
   else rows[i].dataset.romItemStatus='unresolved';
  });
  injectCharmKeyItems(root);
  injectAmuletCoin(root);
  injectShardCheat(root);
  injectV110Items(root);
  injectEvolutionScrolls(root);
  injectSuperRod(root);
 }
 // Existing evolution links and item search work against the original DOM.
 bindMachines();BB2Lazy.onMount('key-items',bindItems);
 function listFor(key){return [...(C.monTutors[key]||[]),...(specialByKey.get(key)||[])].map(id=>[byMove.get(id),id]);}
 const labelFor=m=>m.color==='special'?T('special.'+m.location):T(m.color)+' · '+m.cost;
 window.BB2ItemCatalogue=Object.freeze({
  tutorsFor:key=>listFor(key).map(([m,id])=>[labelFor(m),id]),
  getMachine:code=>machines.get(code),
  compatibleKeys:id=>[...(compat.get(id)||[])]
 });
 const root=document.getElementById('tutors'),tab=document.querySelector('[data-tab=tutors]');
 // Keep the number element and change only the label.
 if(tab.firstChild?.nodeType===3)tab.firstChild.nodeValue=T('title');
 tab.querySelector('span').textContent=String(byMove.size);
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const h=el('h2','',T('title')),note=el('p','tutor-note',T('note'));
 const controls=el('div','tutor-controls');
 const input=el('input');input.type='search';input.placeholder=T('search');input.setAttribute('aria-label',T('search'));
 const filter=el('select');filter.setAttribute('aria-label',T('all'));
 filter.append(new Option(T('all'),''));
 for(const g of groups)filter.append(new Option(T(g.color),g.color));
 const count=el('span','tutor-count');count.setAttribute('role','status');
 controls.append(input,filter,count);
 const listing=el('div','tutor-list'),empty=el('p','tutor-note',T('empty'));empty.hidden=true;
 const shardNote=el('p','tutor-note',T('shard_cheat_note'));
 root.append(h,note,shardNote,controls,listing,empty);
 const rendered=[];
 const tutorMonSearch=new Map(D.mons.map(m=>[m.k,[m.n,m.frName,m.enName,...BB2Search.aliases('pokemon',m.k),m.d].filter(Boolean).join(' ')]));
 let tutorMatches=new Map();
 function monMatches(k,tokens){const query=tokens.join(' ');if(!query)return true;if(!tutorMatches.has(query))tutorMatches.set(query,new Map());const cache=tutorMatches.get(query);if(!cache.has(k))cache.set(k,Number.isFinite(BB2Search.score(tutorMonSearch.get(k),query)));return cache.get(k);}
 function appendPokemon(list,id,tokens){
  const keys=compat.get(id)||[];
  const matching=keys.filter(k=>monMatches(k,tokens));
  list.replaceChildren();
  for(const k of matching){
   const a=el('a','',byKey.get(k).n);a.href='#dex/'+k;
   // Hash navigation reuses the existing Pokédex deep-link handler.
   list.append(a);
  }
  return matching.length;
 }
 for(const g of groups){
  const group=el('section','tutor-group'),title=el('h3','',T(g.color)+' — '+T('location.'+g.color));
  group.append(title);listing.append(group);
  const cards=[];
  for(const m of g.moves){
   const v=D.moves[m.moveId],card=el('article','tutor-card'),head=el('div','tutor-card-head');
   const name=el('b','',v[0]),type=el('span','type',D.types[v[1]]);type.style.setProperty('--t',D.colours[v[1]]);
   const cost=el('span','tutor-cost',g.color==='special'?T('special.'+m.location):T('cost')+' : '+m.cost);
   head.append(name,type,cost);
   const detail=el('details'),summary=el('summary','',T('compatible',{count:compat.get(m.moveId).length})),list=el('div','tutor-pokemon');
   detail.append(summary,list);card.append(head,detail);group.append(card);
   const row={card,detail,summary,list,id:m.moveId,search:norm([v[0],...BB2Search.aliases('moves',m.moveId),T(g.color),T('location.'+g.color),g.color==='special'?T('special.'+m.location):''].join(' ')),tokens:[]};
   detail.addEventListener('toggle',()=>{if(detail.open)appendPokemon(list,row.id,row.tokens);else list.replaceChildren();});
   cards.push(row);
  }
  rendered.push({group,color:g.color,cards});
 }
 try{const x=JSON.parse(localStorage.getItem('bb2-tutor-filters-v1')||'{}');input.value=typeof x.q==='string'?x.q.slice(0,200):'';if([...filter.options].some(o=>o.value===x.filter))filter.value=x.filter;}catch{}
 function update(){
  try{localStorage.setItem('bb2-tutor-filters-v1',JSON.stringify({q:input.value,filter:filter.value}));}catch{}
  tutorMatches=new Map();
  const tokens=norm(input.value.trim()).split(/\s+/).filter(Boolean);let n=0;
  for(const g of rendered){
   let any=false;
   for(const r of g.cards){
    const remaining=tokens.filter(t=>!Number.isFinite(BB2Search.score(r.search,t)));
    const direct=!remaining.length;
    const hit=direct?compat.get(r.id).length:compat.get(r.id).filter(k=>monMatches(k,remaining)).length;
    r.tokens=direct?[]:remaining;
    const visible=(!filter.value||filter.value===g.color)&&(direct||hit>0);
    r.card.hidden=!visible;
    r.summary.textContent=T('compatible',{count:hit});
    if(r.detail.open&&visible)appendPokemon(r.list,r.id,r.tokens);
    if(visible){n++;any=true;}
   }
   g.group.hidden=!any;
  }
  count.textContent=T('count',{count:n,total:byMove.size});empty.hidden=n!==0;
 }
 input.addEventListener('input',update);filter.addEventListener('change',update);update();
 // Clicking a compatible Pokemon uses the existing Dex detail renderer; no page reload.
 root.addEventListener('click',ev=>{
  const a=ev.target.closest('.tutor-pokemon a');if(!a)return;
  const key=a.getAttribute('href').slice(5),row=document.querySelector('.dextable tr[data-k="'+key+'"]');
  if(!row)return;
  ev.preventDefault();window.bb2Profile?.resetFilter();
  const q=document.getElementById('dexq');if(q){q.value='';q.dispatchEvent(new Event('input'));}
  document.querySelector('[data-tab=dex]').click();
  if(row.getAttribute('aria-expanded')!=='true')row.click();
  row.scrollIntoView({block:'center'});
 });
})();
