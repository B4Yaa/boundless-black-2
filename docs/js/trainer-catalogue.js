/* V5.3 — render verified ROM movesets in the existing trainer cards.
 * No tracker keys, difficulty attributes, card order or historical variant markup is changed.
 * Prepare against the original FR fragment, then render with the localized V5.2 catalogue.
 */
(() => {
 'use strict';
 const norm=s=>String(s??'').normalize('NFC').replace(/\s+/g,' ').trim();
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const must=(ok,message)=>{if(!ok)throw Error('Trainer catalogue: '+message);};
 function prepare(root,id,catalogue,fragment,translation){
  const section=catalogue?.sections?.[id];
  must(catalogue?.schema===1&&section,'unsupported section '+id);
  must(section.fragmentSha256===fragment.sha256&&section.translationSha256===translation.sha256,'source revision mismatch');
  const articles=[...root.querySelectorAll('article.trainer')];
  must(articles.length===section.articleCount,'article count mismatch');
  const plan=[],seen=new Set();
  for(const party of section.parties){
   const key=party.articleIndex+':'+party.gridIndex;
   must(!seen.has(key),'duplicate party '+key);seen.add(key);
   const article=articles[party.articleIndex],grid=article?.querySelectorAll('.party-grid')[party.gridIndex];
   must(grid&&!grid.querySelector('.vcard'),'unexpected party '+key);
   const pokes=[...grid.querySelectorAll('.poke')];
   must(pokes.length===party.members.length,'party size mismatch '+key);
   for(const [slot,m] of party.members.entries()){
    const poke=pokes[slot],name=poke.querySelector('.pname'),level=poke.querySelector('.plv');
    must(name&&level&&m.slot===slot,'missing member '+key+':'+slot);
    const copy=name.cloneNode(true);copy.querySelector('.plv')?.remove();
    must(norm(copy.textContent)===m.guideNameFr&&norm(level.textContent)===m.guideLevelText&&
     (level.getAttribute('data-lv')===null||Number(level.dataset.lv)===m.rawLevel)&&
     level.getAttribute('data-dl')===m.guideDifficultyDelta,'identity or level mismatch '+key+':'+slot);
    const list=poke.querySelector('.pmoves'),old=[...(list?.querySelectorAll('li')??[])].map(li=>norm(li.textContent));
    must(same(old,m.guideMoveNamesFr),'legacy moves mismatch '+key+':'+slot);
    if(m.status==='same'||m.status==='different'){
     must(list&&m.movesSource==='explicit-rom-slots'&&Array.isArray(m.moveSlots)&&m.moveSlots.length===4&&
      same(m.moveSlots.filter(Boolean),m.moveIds),'invalid explicit slots '+key+':'+slot);
    }
    plan.push({poke,list,member:m,trainerId:party.trainerId});
   }
  }
  return plan;
 }
 function render(plan,dex){
  // Validate all moves before changing any card.
  for(const {member:m} of plan)if(m.status==='same'||m.status==='different'){
   must(m.moveIds.every(id=>Array.isArray(dex.moves[id])&&typeof dex.moves[id][0]==='string'&&
    dex.types[dex.moves[id][1]]&&dex.colours[dex.moves[id][1]]),'missing localized move');
  }
  for(const {poke,list,member:m,trainerId} of plan){
   poke.dataset.romTrainerId=String(trainerId);poke.dataset.romPartySlot=String(m.slot);
   poke.dataset.romSpeciesId=String(m.speciesId);poke.dataset.romForm=String(m.form);
   poke.dataset.romMovesStatus=m.status;
   if(m.status!=='same'&&m.status!=='different')continue;
   const doc=poke.ownerDocument;
   const nodes=m.moveIds.map(id=>{
    const [label,type]=dex.moves[id];
    const li=doc.createElement('li');li.dataset.romMoveId=String(id);
    const dot=doc.createElement('span');dot.className='dot';dot.style.setProperty('--t',dex.colours[type]);dot.title=dex.types[type];
    li.append(dot,doc.createTextNode(label));return li;
   });
   list.replaceChildren(...nodes);
  }
 }
 window.BB2TrainerCatalogue=Object.freeze({prepare,render});
})();
