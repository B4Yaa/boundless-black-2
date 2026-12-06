/* V5.4: apply verified wild encounter levels and numeric species references
 * before the existing filters, Pokédex location index and progression boot.
 * Preserve historic names, order, sprites, phase, seasons and probabilities.
 */
(() => {
 'use strict';
 const norm=s=>String(s??'').normalize('NFC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
 const must=(ok,msg)=>{if(!ok)throw Error('Wild catalogue: '+msg);};
 function prepare(root,catalogue,manifest,game){
  must(catalogue?.schema===1&&Array.isArray(catalogue.routes),'unsupported schema');
  must(catalogue.fragmentSha256===manifest.sections.wild.sha256&&catalogue.translationSha256===manifest.data.englishRuntime.sha256&&catalogue.zonesSha256===manifest.data.exploreZones.sha256,'source revision mismatch');
  must(catalogue.source?.rom?.sha256===game.source?.rom?.sha256,'ROM revision mismatch');
  const routes=[...root.querySelectorAll(':scope > .route')],keys=new Set(game.mons.map(m=>m.k));
  must(routes.length===catalogue.routes.length,'route count mismatch');
  const plan=[],seen=new Set();
  for(const [ri,route] of catalogue.routes.entries()){
   const el=routes[ri];must(route.index===ri&&norm(el.querySelector('header h2')?.textContent)===route.nameFr,'route identity mismatch '+ri);
   const methods=[...el.querySelectorAll('.method')];
   for(const method of route.methods){
    const target=methods[method.index];
    must(target&&!target.classList.contains('grotto')&&norm(target.querySelector('h3')?.textContent)===method.nameFr,'method identity mismatch '+ri+':'+method.index);
    const rows=[...target.querySelectorAll('ol > li')];
    must(rows.length===method.rows.length,'row count mismatch');
    for(const [i,r] of method.rows.entries()){
     const row=rows[i],name=row.querySelector('.name'),lv=row.querySelector('.lv'),small=lv?.querySelector('small'),odds=row.querySelector('.odds'),id=ri+':'+method.index+':'+i;
     must(!seen.has(id),'duplicate row '+id);seen.add(id);
     must(r.index===i&&name&&lv&&small&&odds&&keys.has(r.key),'invalid encounter row '+id);
     const levelText=[...lv.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('');
     must(norm(name.textContent)===r.nameFr&&norm(levelText)===r.levelText&&norm(odds.textContent)===r.odds,'historical row mismatch '+id);
     must(Array.isArray(r.variants)&&r.variants.length&&r.variants.every(v=>Array.isArray(v)&&v.length===6&&Number.isInteger(v[1])&&v[1]>0&&Number.isInteger(v[2])&&v[2]>=0&&Number.isInteger(v[3])&&Number.isInteger(v[4])&&v[3]>=1&&v[4]<=100&&v[3]<=v[4]&&v[3]===r.variants[0][3]&&v[4]===r.variants[0][4]),'invalid ROM levels '+id);
     plan.push({row,name,lv,small,r,method});
    }
   }
  }
  return plan;
 }
 function render(plan){
  for(const {row,name,lv,small,r,method} of plan){
   const [,species,form,min,max]=r.variants[0];
   name.dataset.romPokedexKey=r.key;
   row.dataset.romSpeciesId=String(species);
   if(r.variants.every(v=>v[2]===form))row.dataset.romForm=String(form);
   row.dataset.romMinLevel=String(min);row.dataset.romMaxLevel=String(max);
   row.dataset.romMethod=method.kind;
   // Preserve the label node (and its i18n slot), replacing only the level tail.
   const display=min===max?String(min):`${min}–${max}`;
   if(display!==r.levelText){
    for(const n of [...lv.childNodes])if(n.nodeType===3)n.remove();
    small.after(lv.ownerDocument.createTextNode(' '+display));
   }
  }
 }
 window.BB2WildCatalogue=Object.freeze({prepare,render});
})();
