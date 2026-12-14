/* Wild held items: ROM personal records + exact documented wild encounters.
 * Informational only: never changes save data or completion objectives. */
(()=>{
 'use strict';
 const C=window.BB2_WILD_HELD,D=BB2Core.getDex(),by=new Map(D.mons.map(m=>[m.k,m]));
 const esc=BB2Core.escapeHTML,t=k=>BB2_I18N.t('wild_held.'+k),lang=BB2_LANG;
 const name=id=>C.items[id]?.names[lang]||(lang==='ja'?BB2_I18N.domain('items',C.items[id]?.names.en||String(id),C.items[id]?.names.fr):C.items[id]?.names.en)||String(id);
 const names=id=>[...Object.values(C.items[id]?.names||{}),name(id)].join(' ');
 const slots=(k,dark=true)=>{
  const a=C.byKey[k]||[];
  // The ROM returns immediately when the first two slots match, even if both are empty.
  if(a.length>=2&&a[0]===a[1])return a[0]?[[a[0],[0,1]]]:[];
  const out=new Map();for(let i=0;i<(dark?3:2);i++){const id=a[i];if(!id)continue;if(!out.has(id))out.set(id,[]);out.get(id).push(i);}return [...out];
 };
 // Rates checked against the held-item probability table and assignment routine in BB2 FR v1.0.9 (ARM9 overlay 36).
 const percent=new Intl.NumberFormat(lang,{style:'percent',maximumFractionDigits:0});
 const rateLabel=(key,rate)=>`${t(key)} · ${percent.format(rate/100)}`;
 const slotLabel=a=>a.includes(0)&&a.includes(1)?rateLabel('common_rare',100):a.map(i=>rateLabel(['common','rare','very_rare'][i],[50,5,1][i])).join(' · ');
 const navMethods=new Set(['grass','darkGrass','rustlingGrass','surf','ripplingSurf']);
 const navItem=k=>(C.byKey[k]||[]).find(Boolean)||0;
 const navFarm=C.navFarm||{};
 const sourceIds=[...new Set([...Object.keys(C.farm),...Object.keys(navFarm)])];
 const hasSource=(id,k)=>Boolean(C.farm[id]?.[k]||navFarm[id]?.[k]);
 const displaySlots=(k,dark=true,nav=true)=>{
  const list=slots(k,dark).map(([id,a])=>[id,a,false]),id=nav?navItem(k):0;
  if(id){const entry=list.find(e=>e[0]===id);if(entry)entry[2]=true;else list.push([id,[],true]);}
  return list;
 };
 const rarityLabel=(k,id,a,nav)=>{
  const labels=a.length?[slotLabel(a)]:[];
  if(nav)labels.push(t(slots(k,true).some(([i])=>i===id)?'nav_bonus':'nav_only'));
  return labels.join(' · ');
 };
 const aliases=(k,farmOnly=false)=>displaySlots(k).filter(([id])=>!farmOnly||hasSource(id,k)).map(([id])=>names(id)).join(' ');
 const encounterSlots=row=>row?.dataset.romMethod?displaySlots(row.querySelector('.name')?.dataset.romPokedexKey,row.dataset.romMethod==='darkGrass',navMethods.has(row.dataset.romMethod)):[];
 const encounterAliases=row=>encounterSlots(row).map(([id])=>names(id)).join(' ');
 const img=id=>C.items[id]?.icon?`<img class="wh-icon" src="${esc(C.items[id].icon)}" alt="" loading="lazy" width="24" height="24">`:'<span class="wh-icon wh-placeholder" aria-hidden="true">◇</span>';
 const itemLabel=(id,link=true)=>`${img(id)}${link&&sourceIds.includes(String(id))?`<button type="button" class="wh-link" data-wh-item="${id}" title="${esc(t('view_item'))}">${esc(name(id))}</button>`:`<span>${esc(name(id))}</span>`}`;
 const note=()=>`<p class="wh-note">${esc(t('note'))} ${esc(t('reference'))} ${esc(t('nav_note'))} <a href="#shiny-rates" data-wh-rates>${esc(t('nav_rates'))}</a></p>`;
 const renderList=(k,list)=>`<ul class="wh-list">${list.map(([id,a,nav])=>`<li><div class="wh-item-name">${itemLabel(id)}<small class="wh-rarity">${esc(rarityLabel(k,id,a,nav))}</small></div>${hasSource(id,k)?nav&&!navFarm[id]?.[k]?`<small class="wh-note">${esc(t('nav_unlisted'))}</small>`:'':`<small class="wh-note">${esc(t('unlisted'))}</small>`}</li>`).join('')}</ul>`;
 function renderDex(k){const list=displaySlots(k);return list.length?`<section class="wh-dex"><h4>${esc(t('title'))}</h4>${renderList(k,list)}${note()}</section>`:'';}
 // Only the verified ROM rows receive badges; clone-safe delegation also serves Explore Zone.
 function mountEncounters(scope=document.getElementById('wild')){
 if(!scope)return;
 for(const row of scope.querySelectorAll('.method ol > li')){
  if(row.querySelector('[data-wh-encounter]'))continue;
  const list=encounterSlots(row);if(!list.length)continue;
  const b=document.createElement('button');b.type='button';b.className='wh-badge';b.dataset.whEncounter='';
  b.title=t('badge')+': '+list.map(([id])=>name(id)).join(', ');b.setAttribute('aria-label',b.title);
  b.innerHTML=img(list[0][0])+`<span>${list.length}</span>`;
  row.insertBefore(b,row.querySelector('.lv'));
 }
 }
 function unmountEncounters(scope){
  for(const badge of scope.querySelectorAll('[data-wh-encounter]'))badge.remove();
 }
 function openEncounter(row){
  const k=row.querySelector('.name')?.dataset.romPokedexKey,list=encounterSlots(row);if(!list.length)return;
  const d=document.createElement('dialog');d.className='cp-dialog wh-dialog';d.setAttribute('aria-label',t('title'));
  d.innerHTML=`<div class="cp-dialog-head"><h2>${esc(by.get(k)?.n||k)} · ${esc(t('badge'))}</h2><button class="cp-btn" type="button" data-wh-close aria-label="${esc(BB2_I18N.t('companion.close'))}">✕</button></div>${renderList(k,list)}${note()}`;
  d.querySelector('[data-wh-close]').addEventListener('click',()=>d.close());d.addEventListener('close',()=>d.remove(),{once:true});
  d.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();d.close();}});
  document.body.append(d);d.showModal();
 }
 const routeEls=[...document.querySelectorAll('#wild .route')];
 const routeName=i=>routeEls[i]?.querySelector('header h2')?.textContent.trim()||String(i+1);
 function sourceHTML(id){
  const keys=[...new Set([...Object.keys(C.farm[id]||{}),...Object.keys(navFarm[id]||{})])].sort((a,b)=>(by.get(a)?.d||0)-(by.get(b)?.d||0)||a.localeCompare(b));
  const links=(k,rs)=>rs.filter(i=>routeEls[i]?.dataset.wlAlias===undefined).map(i=>`<a href="#wild" data-obtain-wild="${k}" data-obtain-route="${i}">${esc(routeName(i))}</a>`).join(' · ');
  return `<details class="item-source wh-source"><summary><span class="item-source-label">${esc(t('source'))}</span><span class="item-source-count">${keys.length}</span></summary><ul class="item-locations wh-sources">${keys.map(k=>{
   const normal=C.farm[id]?.[k]||[],nav=navFarm[id]?.[k]||[];
   const a=normal.length?(slots(k).find(([i])=>i===Number(id))?.[1]||[]):[];
   return `<li><div class="wh-mon"><a href="#dex/${k}">${esc(by.get(k)?.n||k)}</a><small class="wh-rarity">${esc(rarityLabel(k,Number(id),a,nav.length>0))}</small></div>${normal.length?`<div class="item-source-text wh-route-links">${esc(t('normal_sources'))}: ${links(k,normal)}</div>`:''}${nav.length?`<div class="item-source-text wh-route-links">${esc(t('nav_sources'))}: ${links(k,nav)}</div>`:''}</li>`;
  }).join('')}</ul>${note()}</details>`;
 }
 function attach(card,id){card.dataset.whSource=String(id);card.dataset.itemAliases=[card.dataset.itemAliases,names(id)].filter(Boolean).join(' ');card.querySelector('.item-sources').insertAdjacentHTML('beforeend',sourceHTML(id));}
 function mountItems(root){
  const list=root.querySelector('.item-catalog');if(!list||list.dataset.whMounted)return;list.dataset.whMounted='true';
  const present=new Set();for(const card of list.querySelectorAll('.item-card[data-rom-item-id]')){const id=card.dataset.romItemId;if(!sourceIds.includes(id))continue;attach(card,id);present.add(id);}
  const missing=sourceIds.filter(id=>!present.has(id)).sort((a,b)=>name(a).localeCompare(name(b),BB2_I18N.locale));
  if(missing.length){
   const section=document.createElement('section');section.className='keyitems kitable item-section';section.dataset.itemCategory='wild-held';
   section.innerHTML=`<h2>${esc(t('new_items'))} <span class="item-section-count">${missing.length}</span></h2><div class="kigrid"></div>`;
   const grid=section.querySelector('.kigrid');for(const id of missing){const card=document.createElement('article');card.className='kirow item-card';card.dataset.romItemId=id;
    card.innerHTML=`<div class="item-card-head"><span class="kicon">${img(id)}</span><div class="kiwhere"><b>${esc(name(id))}</b><span>${esc(t('filter'))}</span></div></div><div class="item-sources"></div>`;attach(card,id);grid.append(card);}
   list.append(section);
  }
  const filters=list.querySelector('.item-filters'),b=document.createElement('button');b.type='button';b.className='vchip item-filter';b.dataset.itemFilter='wild-held';b.setAttribute('aria-pressed','false');b.innerHTML=`${esc(t('filter'))}<span>${sourceIds.length}</span>`;filters.append(b);
  const count=list.querySelectorAll('.item-card').length;const all=filters.querySelector('[data-item-filter="Tous"] span');if(all)all.textContent=String(count);
  const tabBadge=document.querySelector('.tabs [data-tab="key-items"] span');if(tabBadge)tabBadge.textContent=String(count);
  const p=document.createElement('p');p.className='item-note wh-catalogue-note';p.textContent=t('catalogue_note');list.querySelector('.item-controls').append(p);
 }
 // Registered after item ID binding and before the existing item search builds its index.
 BB2Lazy.onMount('key-items',mountItems);
 async function openItem(id){
  document.querySelector('dialog.wh-dialog[open]')?.close();
  // Use the real tab event so an open Explore Zone is closed cleanly.
  document.querySelector('[data-tab="key-items"]')?.click();
  await BB2Lazy.ensure('key-items');const card=document.querySelector(`#key-items [data-wh-source="${Number(id)}"]`);if(!card)return;
  window.bb2OpenEvolutionItem(card.querySelector('.kiwhere b').textContent.trim());
  card.querySelector('.wh-source').open=true;card.scrollIntoView({block:'start'});
 }
 document.addEventListener('click',e=>{const b=e.target.closest('[data-wh-encounter],[data-wh-item],[data-wh-rates]');if(!b)return;e.preventDefault();if(b.hasAttribute('data-wh-rates')){document.querySelector('dialog.wh-dialog[open]')?.close();document.querySelector('[data-tab="shiny-rates"]')?.click();}else if(b.hasAttribute('data-wh-item'))openItem(b.dataset.whItem).catch(console.error);else openEncounter(b.closest('li'));});
 window.BB2WildHeld=Object.freeze({renderDex,aliases,encounterAliases,slots,navItem,displaySlots,openItem,mountEncounters,unmountEncounters});
})();
