/* V5.2 — one gameplay catalogue, localized labels, legacy shape adapter.
 * No translated name is used as a gameplay identifier. */
(() => {
 'use strict';
 const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
 const text=(obj,key,fallback)=>own(obj,key)&&typeof obj[key]==='string'&&obj[key].length?obj[key]:fallback;
 const must=(condition,message)=>{if(!condition)throw Error('Pokédex catalogue: '+message);};
 function create(game,labels,fr,overlay=null){
  must(game?.schema===1&&labels?.schema===1&&fr?.schema===1,'unsupported schema');
  if(overlay)must(overlay.schema===1,'unsupported translation schema');
  must(Array.isArray(game.mons)&&Array.isArray(game.edges)&&Array.isArray(game.abilities),'invalid game data');
  must(game.mons.length===1317,'invalid species/form count');
  const types=labels.types.map((v,i)=>text(overlay?.types,i,v));
  const cats=labels.cats.map((v,i)=>text(overlay?.cats,i,v));
  const moves={},abilities={};
  for(const [id,name] of Object.entries(labels.moves)){
   const v=game.moves[id];
   must(Array.isArray(v)&&v.length===6,'unknown move '+id);
   moves[id]=[text(overlay?.moves,id,name),...v];
  }
  for(const [id,a] of Object.entries(labels.abilities)){
   must(game.abilities.includes(Number(id))&&Array.isArray(a)&&a.length===2,'unknown ability '+id);
   const entry=overlay?.abilities?.[id];
   const patch=Array.isArray(entry)?{name:entry[0],description:entry[1]}:entry;
   abilities[id]=[text(patch,'name',a[0]),text(patch,'description',a[1])];
  }
  const keys=new Set();
  const mons=game.mons.map(source=>{
   const {k,d,t,s,a,h,tag,same,lv,tm,egg}=source;
   must(!keys.has(k)&&own(labels.pokemon,k)&&own(fr.pokemon,k),'unknown or duplicate key '+k);keys.add(k);
   const m={k,n:text(overlay?.pokemon,k,labels.pokemon[k]),d,t,s,a};
   if(labels!==fr||overlay)m.frName=fr.pokemon[k];
   if(overlay)m.enName=labels.pokemon[k];
   if(h)m.h=h;if(tag)m.tag=tag;if(same)m.same=same;
   if(lv)m.lv=lv;
   if(tm)m.tm=tm.map(([code,id])=>{
    const prefix=code.slice(0,2);
    return [text(overlay?.tmPrefix,prefix,labels.tmPrefix[prefix])+code.slice(2),id];
   });
   if(egg)m.egg=egg;
   must(m.a.every(id=>own(abilities,id))&&(!h||own(abilities,h)),'unlocalized ability '+k);
   must([...(lv||[]).map(x=>x[1]),...(tm||[]).map(x=>x[1]),...(egg||[])].every(id=>own(moves,id)),'unlocalized move '+k);
   return m;
  });
  const edges=game.edges.map(([a,b],i)=>{
   must(keys.has(a)&&keys.has(b)&&typeof labels.evolutions[i]==='string','invalid evolution '+i);
   return [a,b,text(overlay?.evolutions,i,labels.evolutions[i])];
  });
  for(const m of mons)must(!m.same||keys.has(m.same),'invalid inheritance '+m.k);
  return {types,colours:game.colours,cats,moves,edges,mons,abilities};
 }
 // Keep the existing table, sprite markup, profile selectors and i18n slots.
 // Only sync data-backed cells, with no change to the row keys or layout.
 function syncRows(root,dex){
  const by=new Map(dex.mons.map(m=>[m.k,m]));
  const rows=root.querySelectorAll('.dextable tbody tr[data-k]');
  must(rows.length===by.size,'row count does not match');
  const seen=new Set();
  for(const row of rows){
   const m=by.get(row.dataset.k);must(m&&!seen.has(m.k),'unexpected row '+row.dataset.k);seen.add(m.k);
   const name=row.querySelector('.dnm');
   if(name.firstChild?.nodeType===3){if(name.firstChild.nodeValue!==m.n)name.firstChild.nodeValue=m.n;}
   else name.insertBefore(root.createTextNode(m.n),name.firstChild);
   const stats=row.querySelectorAll('.dst');
   must(stats.length===m.s.length,'invalid stats cells '+m.k);
   stats.forEach((cell,i)=>{const v=String(m.s[i]);if(cell.textContent!==v)cell.textContent=v;});
   const total=String(m.s.reduce((a,b)=>a+b,0)), totalCell=row.querySelector('.dbs');
   if(totalCell.textContent!==total)totalCell.textContent=total;
   const cell=row.querySelector('.dty'), chips=cell.querySelectorAll('.type');
   if(chips.length!==m.t.length){
    cell.replaceChildren();
    for(const [i,t] of m.t.entries()){
     if(i)cell.append(' ');
     const chip=root.createElement('span');chip.className='type';chip.style.setProperty('--t',dex.colours[t]);chip.textContent=dex.types[t];cell.append(chip);
    }
   }else chips.forEach((chip,i)=>{
    const t=m.t[i];
    if(chip.textContent!==dex.types[t])chip.textContent=dex.types[t];
    if(chip.style.getPropertyValue('--t')!==dex.colours[t])chip.style.setProperty('--t',dex.colours[t]);
   });
   // Existing FR/EN search aliases are preserved, and localized names appended.
   row.dataset.q+=' '+[m.n,m.frName,m.enName,...m.t.map(t=>dex.types[t])].filter(Boolean).join(' ').toLowerCase();
  }
 }
 window.BB2DexCatalogue=Object.freeze({create,syncRows});
})();
