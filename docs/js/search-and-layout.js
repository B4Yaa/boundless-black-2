
/* Recherches de la documentation FR : indépendantes des filtres d'origine. */
{
 const $=(root,sel)=>root.querySelector(sel), $$=(root,sel)=>Array.from(root.querySelectorAll(sel));
 const norm=value=>String(value||'').toLowerCase().normalize('NFKC').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/♀/g,' femelle ').replace(/♂/g,' male ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const text=(node,sel)=>$(node,sel)?.textContent||'';
 const words=value=>norm(value).split(/\s+/).filter(Boolean);
 // Fragments de mots acceptés ; un numéro de route doit correspondre en entier.
 const matches=(value,tokens)=>Number.isFinite(BB2Search.score(value,tokens.join(' ')));
 const showMatch=(node,on)=>node.toggleAttribute('data-doc-search-hidden',!on);
 const panels={};
 let remembered={};try{remembered=JSON.parse(localStorage.getItem('bb2-section-filters-v1')||'{}')||{};}catch{}
 function remember(p){try{remembered[p.id]={query:p.input.value,category:p.itemCategory,type:p.legendType,region:p.legendRegion,gen:p.legendGen,boss:p.id==='trainers'?bossOnly():undefined};localStorage.setItem('bb2-section-filters-v1',JSON.stringify(remembered));}catch{}}
 for(const id of ['wild','trainers','key-items','legendaries']){
  const main=document.getElementById(id),bar=document.getElementById('search-'+id);
  panels[id]={id,main,bar,input:$(bar,'input'),meta:$(bar,'.doc-search-meta'),status:$(bar,'[role="status"]'),all:$(bar,'[data-search-all]'),season:$(bar,'[data-search-season]')};
 }
 // Indexer les rencontres par route et par groupe (saison / événement), y compris
 // les méthodes renvoyant à une autre table (« Identique au Surf », etc.).
 panels.wild.routes=$$(panels.wild.main,'.route').map(node=>{
  const name=norm(text(node,'header h2')+' '+BB2Search.node($(node,'header h2'))),groups=[];
  let group={head:null,methods:[]};groups.push(group);
  for(const child of $(node,'.methods').children){
   if(child.classList.contains('season')){group={head:child,methods:[]};groups.push(group);continue;}
   if(!child.classList.contains('method'))continue;
   const rows=$$(child,'ol > li').map(el=>{
    // Preserve the original row references before the visual module merges methods.
    // Only expand multilingual aliases if a legacy text search actually needs them.
    const node=$(el,'.name'),key=node?.dataset.obtainKey;let cached;
    return {el,get name(){return cached??=norm((node?.textContent||'')+' '+BB2Search.node(node)+' '+BB2Search.aliases('pokemon',key).join(' ')+' '+window.BB2WildHeld.encounterAliases(el));}};
   });
   const label=norm($(child,'h3')?.dataset.bb2Fr||text(child,'h3')),same=norm($(child,'.same')?.dataset.bb2Fr||text(child,'.same'));
   let ref=null;
   if(same){const target=same.includes('hautes herbes')?'hautes herbes':same.includes('surf')?'surf':same.includes('peche')?'peche':'';
    ref=group.methods.slice().reverse().find(m=>m.label===target&&m.rows.length)||null;
   }
   group.methods.push({node:child,rows,label,ref});
  }
  return {node,name,groups};
 });
 panels.trainers.places=[];
 panels['key-items'].sections=[];
 panels.legendaries.cards=$$(panels.legendaries.main,'.legend').map(el=>({el,name:norm(text(el,'.lname')+' '+BB2Search.node($(el,'.lname'))+' '+($$(el,'.lfacts dd')[0]?.textContent||'')+' '+BB2Search.node($(el,'.lfacts dd')))}));
 function wild(p,tokens){
  let count=0,outside=0;const seasons=new Set();
  for(const r of p.routes){
   const exact=p.input.dataset.obtainKey;
   const whole=!exact&&matches(r.name,tokens);let any=false,active=false;
   for(const g of r.groups){
    let groupActive=false;
    for(const m of g.methods){
     m.any=false;m.active=false;
     for(const row of m.rows){
      const hit=exact
       ? row.el.querySelector('.name')?.dataset.obtainKey===exact
         && (!p.input.dataset.obtainRoute
         || r.node.dataset.obtainRoute===p.input.dataset.obtainRoute)
       : whole||matches(r.name+' '+row.name,tokens);
      showMatch(row.el,hit);
      if(hit){m.any=true;if(!row.el.hidden)m.active=true;
       else if(!whole&&!r.node.hidden&&row.el.dataset.seasons)for(const k of row.el.dataset.seasons.split(' '))seasons.add(k);
      }
     }
    }
    for(const m of g.methods){
     if(m.ref){m.any=m.ref.any;m.active=m.ref.active;}
     if(whole){m.any=true;m.active=true;}
     showMatch(m.node,m.active);groupActive||=m.active;any||=m.any;active||=m.active;
    }
    if(g.head)showMatch(g.head,groupActive);
   }
   showMatch(r.node,active);
   if(any&&r.node.hidden)outside++;
   if(active&&!r.node.hidden)count++;
  }
  return {count,outside,seasons:[...seasons],singular:'zone',plural:'zones',feminine:true};
 }
 function bossOnly(){
 return document.getElementById('boss-only')
  .getAttribute('aria-pressed')==='true';
}
function importantTrainer(el){
 const c=(el.querySelector('.tclass')?.dataset.bb2Fr||el.querySelector('.tclass')?.textContent||'').trim();
 const n=(el.querySelector('.tname')?.dataset.bb2Fr||el.querySelector('.tname')?.textContent||'').trim();
 const classes=[
  'Champion','Conseil 4','Maître de la Ligue',
  'Chef Métro','Major','GAME FREAK',
  'Homme Mystérieux','Danseuse en Kimono',
  'Mère Chimère','Dresseur Boss',
  '⒆⒇ Dresseur','Dresseur Pokémon','Admin',
  'Présidente de la Fondation Æther'
 ];
 return classes.includes(c)
  || /^(Boss|Admin) de la Team/.test(c)
  || (/^Team (Plasma|Flare)$/.test(c)&&n!=='Sbire');
}
function trainers(p,tokens){
  let count=0,outside=0;
  for(const place of p.places){let active=false;
   for(const card of place.cards){const hit=matches(place.name+' '+card.name,tokens)&&(!bossOnly()||importantTrainer(card.el));showMatch(card.el,hit);
    if(hit){if(!place.node.hidden&&!card.el.hidden){count++;active=true;}else outside++;}
   }
   showMatch(place.node,active);
  }
  return {count,outside,singular:'Dresseur',plural:'Dresseurs'};
 }
 function items(p,tokens){let count=0;
  const exact=p.input.dataset.evoItemExact;
  const category=p.itemCategory||'Tous';
  for(const s of p.sections){let sectionCount=0;
   const categoryHit=category==='Tous'||category==='wild-held'||s.node.dataset.itemCategory===category;
   for(const g of s.groups){let groupCount=0;
    for(const row of g.rows){
     const alias=norm(row.el.dataset.itemAliases||'');
     const hit=categoryHit&&(category!=='wild-held'||row.el.hasAttribute('data-wh-source'))&&(exact?(row.name===exact||(['es','ja'].includes(window.BB2_LANG)&&row.name===norm(BB2_I18N.domain('items',window.BB2_EN?.evoItemAliases?.[p.input.dataset.evoItemQuery]||p.input.dataset.evoItemQuery)))):matches(norm($$(row.el,'b,.item-source-text,.item-locations li,.item-source-label').map(el=>el.textContent).join(' ')+' '+alias+' '+BB2Search.label(text(row.el,'.kiwhere b'))),tokens));
     showMatch(row.el,hit);
     if(hit)groupCount++;
    }
    showMatch(g.grid,groupCount>0);if(g.head)showMatch(g.head,groupCount>0);sectionCount+=groupCount;
   }
   showMatch(s.node,sectionCount>0);count+=sectionCount;
  }
  return {count,singular:'objet',plural:'objets'};
 }
 function legends(p,tokens){
  let count=0;
  for(const c of p.cards){
   const d=c.el.dataset;
   const hit=matches(c.name,tokens)
    &&(p.legendType==='all'||d.legendKind.split(' ').includes(p.legendType))
    &&(p.legendRegion==='all'||d.legendRegion===p.legendRegion)
    &&(p.legendGen==='all'||d.legendGen===p.legendGen);
   showMatch(c.el,hit);if(hit)count++;
  }
  return {count,singular:'Pokémon',plural:'Pokémon'};
 }
 function legendActive(p){return p.legendType!=='all'||p.legendRegion!=='all'||p.legendGen!=='all';}
 const apply={wild,trainers,'key-items':items,legendaries:legends};
 const seasonNames=[BB2_T("printemps"),BB2_T("été"),BB2_T("automne"),BB2_T("hiver")];
 function filter(p,resetScroll=false){
  remember(p);
  if(window.BB2Lazy.isLazy(p.id)&&!window.BB2Lazy.isLoaded(p.id)&&!p.indexReady)return;
  if(p.id==='key-items'&&p.input.dataset.evoItemExact
      &&p.input.value!==p.input.dataset.evoItemQuery){
    delete p.input.dataset.evoItemExact;
    delete p.input.dataset.evoItemQuery;
  }
  if(p.id==='wild'&&p.input.dataset.obtainKey
      &&p.input.value!==p.input.dataset.obtainQuery){
    delete p.input.dataset.obtainKey;
    delete p.input.dataset.obtainRoute;
    delete p.input.dataset.obtainQuery;
   }
   const tokens=words(p.input.value);
  if(!tokens.length&&!(p.id==='trainers'&&bossOnly())&&!(p.id==='key-items'&&p.itemCategory&&p.itemCategory!=='Tous')&&!(p.id==='legendaries'&&legendActive(p))){$$(p.main,'[data-doc-search-hidden]').forEach(x=>showMatch(x,true));p.meta.hidden=true;p.status.textContent='';}
  else{
   const r=apply[p.id](p,tokens);
   let msg=r.count?BB2_I18N.t('search.found',{count:r.count,noun:BB2_T(r.count===1?r.singular:r.plural),agreement:(r.feminine?'trouvée':'trouvé')+(r.count===1?'':'s')}):BB2_I18N.t('search.none');
   if(r.outside)msg+=BB2_I18N.t(r.count?'search.outsideMore':'search.outsideOnly');
   if(r.seasons?.length)msg+=BB2_T(" Des rencontres existent aussi à une autre saison.");
   p.status.textContent=msg;p.meta.hidden=false;
   if(p.all)p.all.hidden=!r.outside;
   if(p.season){const k=r.seasons?.[0];p.season.hidden=k===undefined;p.season.dataset.searchSeason=k??'';if(k!==undefined)p.season.textContent=BB2_T("Afficher : ")+seasonNames[+k];}
  }
  if(resetScroll&&!p.main.hidden)p.main.scrollLeft=0;
 }
 for(const p of Object.values(panels)){
  p.input.addEventListener('input',e=>{
   if(p.id==='key-items'&&e.isTrusted){
     delete p.input.dataset.evoItemExact;
     delete p.input.dataset.evoItemQuery;
   }
   filter(p,true);
  });
  p.input.addEventListener('keydown',e=>{if(e.key==='Escape'&&p.input.value){e.preventDefault();p.input.value='';filter(p,true);}});
  p.all?.addEventListener('click',()=>{$(document,'[data-phase-pick="all"]').click();p.input.focus();});
  p.season?.addEventListener('click',()=>{season(p.season.dataset.searchSeason);filter(p,true);p.input.focus();});
 }

 const lp=panels.legendaries;
 const typeButtons=$$(lp.bar,'[data-legend-type]');
 const regionButtons=$$(lp.bar,'[data-legend-region]');
 const genSelect=$(lp.bar,'#legend-generation');
 function legendSet(type,region,gen){
  lp.legendType=type;lp.legendRegion=region;lp.legendGen=gen;
  typeButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.legendType===type)));
  regionButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.legendRegion===region)));
  genSelect.value=gen;
 }
 const savedLegend=remembered.legendaries||{};legendSet(typeButtons.some(b=>b.dataset.legendType===savedLegend.type)?savedLegend.type:'all',regionButtons.some(b=>b.dataset.legendRegion===savedLegend.region)?savedLegend.region:'all',[...genSelect.options].some(o=>o.value===savedLegend.gen)?savedLegend.gen:'all');
 typeButtons.forEach(b=>b.addEventListener('click',()=>{legendSet(b.dataset.legendType,lp.legendRegion,lp.legendGen);filter(lp,true);}));
 regionButtons.forEach(b=>b.addEventListener('click',()=>{legendSet(lp.legendType,b.dataset.legendRegion,lp.legendGen);filter(lp,true);}));
 genSelect.addEventListener('change',()=>{legendSet(lp.legendType,lp.legendRegion,genSelect.value);filter(lp,true);});
 window.bb2ResetLegendFilters=function(){
  legendSet('all','all','all');lp.input.value='';filter(lp,true);
 };
 $(lp.bar,'#legend-reset').addEventListener('click',window.bb2ResetLegendFilters);
 const itemPanel=panels['key-items'];
 let itemFilters=[];
 function itemCategory(value){
  itemPanel.itemCategory=value;
  for(const btn of itemFilters)btn.setAttribute('aria-pressed',String(btn.dataset.itemFilter===value));
 }
 window.BB2Lazy.onMount('trainers',()=>{
 panels.trainers.places=$$(panels.trainers.main,'.place').map(node=>({node,name:norm(text(node,'h2')+' '+BB2Search.node($(node,'h2'))),cards:$$(node,'.trainer').map(el=>({el,name:norm(text(el,'.tclass')+' '+text(el,'.tname')+' '+BB2Search.node($(el,'.tclass'))+' '+BB2Search.node($(el,'.tname')))}))}));
  panels.trainers.indexReady=true;
  filter(panels.trainers);
 });
 window.BB2Lazy.onMount('key-items',()=>{
 panels['key-items'].sections=$$(panels['key-items'].main,'.keyitems').map(node=>({node,groups:$$(node,'.kigrid').map(grid=>({grid,head:grid.previousElementSibling?.classList.contains('kigroup')?grid.previousElementSibling:null,rows:Array.from(grid.children).map(el=>({el,name:norm(text(el,'.kiwhere b')),items:$$(el,'.kiset li').map(li=>({li,name:norm(li.textContent)}))}))}))}));
  itemFilters=$$(itemPanel.main,'[data-item-filter]');
  itemCategory(itemFilters.some(b=>b.dataset.itemFilter===itemPanel.itemCategory)?itemPanel.itemCategory:'Tous');
  for(const btn of itemFilters)btn.addEventListener('click',()=>{
   itemCategory(btn.dataset.itemFilter);
   delete itemPanel.input.dataset.evoItemExact;
   delete itemPanel.input.dataset.evoItemQuery;
   filter(itemPanel,true);
  });
  itemPanel.indexReady=true;
  filter(itemPanel);
 });
 window.bb2OpenEvolutionItem=function(name){
  const p=panels['key-items'];
  itemCategory('Tous');
  show('key-items',true);
  p.input.value=name;
  p.input.dataset.evoItemQuery=name;
  p.input.dataset.evoItemExact=norm(name);
  if(p.indexReady)filter(p,true);
  scrollTo(0,0);
 };
 const bossButton=document.getElementById('boss-only');
 bossButton.setAttribute('aria-pressed',String(remembered.trainers?.boss===true));
 itemPanel.itemCategory=typeof remembered['key-items']?.category==='string'?remembered['key-items'].category:'Tous';
 for(const p of Object.values(panels)){p.input.value=typeof remembered[p.id]?.query==='string'?remembered[p.id].query.slice(0,200):'';filter(p);}
 bossButton.addEventListener('click',()=>{
  bossButton.setAttribute('aria-pressed',String(!bossOnly()));
  filter(panels.trainers,true);
 });
 // Les écouteurs d'origine ont déjà actualisé les attributs hidden.
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-phase-pick],[data-season-pick]'))for(const id of ['wild','trainers'])if(words(panels[id].input.value).length||(id==='trainers'&&bossOnly()))filter(panels[id]);
 });
}
// Un lien #onglet ou #dex/fiche (Précédent/Suivant, adresse tapée, nom de Pokémon) change d'onglet sans recharger la page.
function openEvolutionItemHash(){
 const prefix='#key-items/';
 if(!location.hash.startsWith(prefix))return false;
 try{
  const name=decodeURIComponent(location.hash.slice(prefix.length));
  if(!name)return false;
  window.bb2OpenEvolutionItem(name);
  return true;
 }catch(e){return false;}
}
addEventListener('bb2:ready',openEvolutionItemHash);
addEventListener('hashchange',()=>{if(openEvolutionItemHash())return;const [id,k]=location.hash.slice(1).split('/'),tab=document.querySelector(id?`[data-tab="${CSS.escape(id)}"]`:'.tabs [data-tab="wild"]');if(!tab)return;   // sans # : la page d’accueil du guide
 tab.click();   // l'onglet et son défilement horizontal mémorisé
 const r=id==='dex'&&k&&document.querySelector(`.dextable tr[data-k="${CSS.escape(k)}"]`);if(!r)return;
 if(r.getAttribute('aria-expanded')!=='true')r.click();else {const next=new URL('#dex/'+k,location.href).href;if(location.href!==next)history.replaceState(null,'',next);}
 const top=document.querySelector('.topbar'),off=getComputedStyle(top).position==='sticky'?top.offsetHeight:0;
 scrollTo(0,r.getBoundingClientRect().top+scrollY-off-8)});
// Noms de Pokémon (routes, Dresseurs, légendaires, Ultra-Exploration) : lien vers leur fiche.
{const by=new Map(BB2Core.getDex().mons.map(m=>[m.n,m.k]));
 const find=n=>{const w=n.split(' ');while(w.length){const k=by.get(w.join(' '));if(k)return k;w.pop()}};   // « Vivaldaim Forme Été », « … chromatique » : fiche de l'espèce
 function linkify(root){for(const el of root.querySelectorAll('#wild .name,.pname,.lname,.wrmons li>span:last-child')){
  const t=el.firstChild;if(!t||t.nodeType!==3)continue;
  const n=t.textContent.trim(),k=n&&find(n);if(!k)continue;
  const a=document.createElement('a');a.className='dexlink';a.href='#dex/'+k;a.textContent=n;
  t.textContent=t.textContent.slice(t.textContent.indexOf(n)+n.length);el.insertBefore(a,t)}}
 linkify(document);
 for(const id of ['trainers','venues','key-items','level-caps','natures'])window.BB2Lazy.onMount(id,linkify);
}
// Mobile : menu déroulant des onglets, groupé comme la barre.
{const nav=document.querySelector('.tabs'),sel=document.createElement('select');sel.className='tabselect';sel.setAttribute('aria-label',BB2_I18N.t('navigation.guide_section'));
 for(const g of nav.querySelectorAll('.tabgroup')){const og=document.createElement('optgroup');og.label=g.firstElementChild.textContent;
  for(const b of g.querySelectorAll('[data-tab]:not([data-tab="profile"])'))og.append(new Option(b.firstChild.textContent,b.dataset.tab));if(og.children.length)sel.append(og)}   // FR : le Profil est dans l'en-tête, pas dans le menu du guide
 nav.after(sel);sel.addEventListener('change',()=>{nav.querySelector(`[data-tab="${sel.value}"]`).click()});
 // Vertical position is restored by navigation.js for each tab.
 const sync=()=>{const b=nav.querySelector('[aria-selected="true"]');if(b)sel.value=b.dataset.tab};
 const show0=show;show=(...a)=>{show0(...a);sync()};sync()}
