/* ROM moveset audit v2 — all displayed trainer and facility Pokémon.
 * Verify the unchanged historical FR markup before localization; never change
 * card structure, variants, levels, held items or tracker IDs.
 */
(() => {
 'use strict';
 const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const must=(ok,message)=>{if(!ok)throw Error('Trainer catalogue: '+message);};
 function prepare(root,id,catalogue,fragment,translation){
  const section=catalogue?.sections?.[id];
  must(catalogue?.schema===2&&section,'unsupported section '+id);
  must(section.fragmentSha256===fragment.sha256&&section.translationSha256===translation.sha256,'source revision mismatch');
  const articles=[...root.querySelectorAll('article.trainer')];
  must(articles.length===section.articleCount,'article count mismatch');
  const plan=[],seen=new Set();
  for(const entry of section.grids){
   const key=entry.article+':'+entry.grid;
   must(!seen.has(key),'duplicate grid '+key);seen.add(key);
   const grid=articles[entry.article]?.querySelectorAll('.party-grid')[entry.grid];
   must(grid,'unexpected grid '+key);
   const pokes=[...grid.querySelectorAll('.poke')];
   must(pokes.length===entry.members.length,'party size mismatch '+key);
   for(const [slot,row] of entry.members.entries()){
    const [label,levelText,rawLevel,delta,variant,oldNames,oldIds,ids,source,identity]=row;
    const poke=pokes[slot],name=poke.querySelector('.pname'),level=poke.querySelector('.plv');
    must(name&&level,'missing member '+key+':'+slot);
    const copy=name.cloneNode(true);copy.querySelector('.plv')?.remove();
    const variantNode=poke.closest('.vcard');
    must(norm(copy.textContent)===label&&norm(level.textContent)===levelText&&
     (level.getAttribute('data-lv')===null||Number(level.dataset.lv)===rawLevel)&&
     level.getAttribute('data-dl')===delta&&(variantNode?.getAttribute('data-v')??null)===variant,
     'identity, variant or level mismatch '+key+':'+slot);
    const list=poke.querySelector('.pmoves'),old=[...(list?.querySelectorAll('li')??[])].map(li=>norm(li.textContent));
    must(same(old,oldNames),'legacy moves mismatch '+key+':'+slot);
    must(['explicit-rom-slots','facility-explicit','level-up-derived'].includes(source)&&Array.isArray(ids)&&ids.length>0&&ids.length<=4&&ids.every(n=>Number.isSafeInteger(n)&&n>0),'invalid slots '+key+':'+slot);
    if(source==='level-up-derived')must(same(oldIds,ids),'derived moves disagree '+key+':'+slot);
    else must(list,'missing move list '+key+':'+slot);
    plan.push({poke,list,oldIds,ids,source,identity});
   }
  }
  must(seen.size===root.querySelectorAll('article.trainer .party-grid').length&&plan.length===root.querySelectorAll('article.trainer .party-grid .poke').length,'incomplete catalogue coverage');
  return {plan,extra:catalogue.extraMoves};
 }
 function render(prepared,dex){
  const {plan,extra}=prepared;
  const en=window.BB2_I18N.usesEnglishData;
  function label(id){
   const v=dex.moves[id],fallback=extra[id];
   if(v)return [v[0],v[1]];
   if(fallback)return [en?fallback.en:fallback.fr,fallback.type];
   throw Error('Trainer catalogue: missing localized move '+id);
  }
  for(const {ids,source} of plan)if(source!=='level-up-derived')for(const id of ids){
   const [name,type]=label(id);must(typeof name==='string'&&dex.types[type]&&dex.colours[type],'invalid localized move '+id);
  }
  for(const {poke,list,oldIds,ids,source,identity} of plan){
   const [trainerIds,species,form,romSlot]=identity;
   if(romSlot!==null)poke.dataset.romPartySlot=String(romSlot);
   if(trainerIds.length===1)poke.dataset.romTrainerId=String(trainerIds[0]);
   // Multiple matching records may agree on moves without sharing a trainer ID.
   poke.dataset.romSpeciesId=String(species);poke.dataset.romForm=String(form);
   poke.dataset.romMovesSource=source;
   poke.dataset.romMovesStatus=source==='level-up-derived'?'preserved-derived':same(oldIds,ids)?'same':'different';
   if(source==='level-up-derived')continue;
   const doc=poke.ownerDocument;
   const nodes=ids.map(id=>{
    const [name,type]=label(id);
    const li=doc.createElement('li');li.dataset.romMoveId=String(id);
    const dot=doc.createElement('span');dot.className='dot';dot.style.setProperty('--t',dex.colours[type]);dot.title=dex.types[type];
    li.append(dot,doc.createTextNode(name));return li;
   });
   list.replaceChildren(...nodes);
  }
 }
 window.BB2TrainerCatalogue=Object.freeze({prepare,render});
})();
