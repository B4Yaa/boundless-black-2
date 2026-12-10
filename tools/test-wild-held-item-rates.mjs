// Exercise the real renderer with the verified BB2 catalogue, without downloading sprites.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const C=json('docs/data/wild-held-items.json'),D=json('docs/data/pokedex.json');
const renderer=read('docs/js/wild-held-items.js');
const normalize=s=>s.replace(/[\u00a0\u202f]/g,' ');
const cases=[['946-0',156,5,'rare'],['569-0',581,1,'very_rare'],['531-0',155,50,'common'],['143-0',234,100,'common_rare']];
for(const lang of ['fr','en','it','es']){
 const pack=json(`docs/i18n/${lang}/ui.json`),hooks=[],events={},cards=[];
 const t=k=>{assert(pack.messages[k],lang+' '+k);return pack.messages[k];};
 const expected=(key,n)=>normalize(`${t('wild_held.'+key)} · ${new Intl.NumberFormat(lang,{style:'percent'}).format(n/100)}`);
 const esc=s=>String(s).replace(/[&<>\"]/g,c=>'&#'+c.charCodeAt(0)+';');
 const card=id=>({dataset:{romItemId:String(id)},querySelector:()=>({insertAdjacentHTML:(where,html)=>{cards.push({id,html});}})});
 const existing=[...cases.map(([,id])=>card(id)),card(273),card(541)];
 const grid={append(){}};
 const filters={append(){},querySelector:()=>({textContent:''})};
 const controls={append(){}};
 const list={dataset:{},querySelectorAll:s=>s.includes('data-rom-item-id')?existing:[],querySelector:s=>s==='.item-filters'?filters:controls,append(){}};
 let dialog;
 const document={querySelectorAll:()=>[],querySelector:()=>null,addEventListener:(k,fn)=>{events[k]=fn;},body:{append(){}},createElement(tag){
  if(tag==='dialog')return dialog={setAttribute(){},querySelector:()=>({addEventListener(){}}),addEventListener(){},showModal(){}};
  return {dataset:{},setAttribute(){},querySelector:s=>s==='.kigrid'?grid:{insertAdjacentHTML(){}}};
 }};
 const context={document,BB2_LANG:lang,BB2_WILD_HELD:C,BB2Core:{getDex:()=>D,escapeHTML:esc},BB2_I18N:{t,locale:lang},BB2Lazy:{onMount:(id,fn)=>hooks.push(fn)}};
 context.window=context;vm.createContext(context);vm.runInContext(renderer,context);
 const api=context.BB2WildHeld;
 hooks[0]({querySelector:()=>list});
 for(const [k,id,n,key] of cases){
  const dex=normalize(api.renderDex(k));
  assert(dex.includes(expected(key,n)),`${lang} dex ${k}: ${expected(key,n)}`);
  assert(dex.includes(esc(t('wild_held.note'))),`${lang} missing ROM verification note`);
  const source=normalize(cards.find(c=>c.id===id).html);
  const sourceRow=source.match(new RegExp(`<li><div class="wh-mon"><a href="#dex/${k}">.*?</li>`))?.[0];
  assert(sourceRow?.includes(expected(key,n)),`${lang} item ${id} source ${k}`);
 }
 // Verify the same labels in encounter dialogs (including Explore Zone's delegated click).
 function encounter(k,method){
  dialog=undefined;
  const row={dataset:{romMethod:method},querySelector:()=>({dataset:{romPokedexKey:k}})};
  const button={hasAttribute:()=>false,closest:()=>row};
  events.click({target:{closest:()=>button},preventDefault(){}});
  return normalize(dialog?.innerHTML||'');
 }
 assert(encounter('569-0','darkGrass').includes(expected('very_rare',1)));
 assert(!encounter('569-0','grass').includes(expected('very_rare',1)));
 assert(encounter('946-0','grass').includes(expected('rare',5)));
 assert(encounter('531-0','grass').includes(expected('common',50)));
 assert(encounter('143-0','grass').includes(expected('common_rare',100)));
 assert(!encounter('143-0','grass').includes(expected('rare',5)));
 for(const [k,id] of [['426-0',541],['631-0',273]]){
  const label=esc(t('wild_held.nav_only'));
  assert(api.renderDex(k).includes(label));assert(encounter(k,'darkGrass').includes(label));assert(encounter(k,'grass').includes(label));assert.equal(encounter(k,'fish'),'');
  assert(api.aliases(k).includes(C.items[id].names[lang]));assert(cards.find(c=>c.id===id).html.includes(label));assert(cards.find(c=>c.id===id).html.includes(esc(t('wild_held.nav_sources'))+':'));
 }
 // Test the generic rule even if a future ROM gives a guaranteed item a third slot.
 C.byKey['__test__']=[234,234,541];assert.equal(api.slots('__test__',true).length,1);assert.equal(api.slots('__test__',true)[0][0],234);assert.equal(api.navItem('__test__'),234);assert.equal(api.displaySlots('__test__',true).length,1);delete C.byKey['__test__'];
 console.log(`OK ${lang}: classic rates and DexNav-only items in Pokédex, item sources and encounter dialogs.`);
}
