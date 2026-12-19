// Exercise the real Profile state builder against the shipped catalogue in all
// five languages. Optionally pass a local .sav/.dsv to verify its counters.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=path=>fs.readFileSync(new URL('../docs/'+path,import.meta.url),'utf8');
const json=path=>JSON.parse(read(path));
const source=read('profile.js');
const boundary="const root=document.getElementById('pf-root')";
const summaryStart='const overallRunFallbackTotals=';
const summaryEnd='function openShiny()';
const filterStart='let filter=',filterEnd='const bar=el(';
assert(source.includes(boundary)&&source.includes(summaryStart)&&source.includes(summaryEnd));
const manifest=json('data/manifest.json');
const registry=json(manifest.data.languages.path);
const fr=json(manifest.data.dexFr.path),en=json(manifest.data.dexEn.path),game=json(manifest.data.dexGame.path);
const catalogContext={window:{}};vm.createContext(catalogContext);vm.runInContext(read('js/dex-catalogue.js'),catalogContext);
const catalogue=catalogContext.window.BB2DexCatalogue;
const cards=[...read('fragments/legendaries.html').matchAll(/<article\b[^>]*data-legend-kind="([^"]+)"[^>]*>([\s\S]*?)<\/article>/g)].map(([,kind,html])=>{
 const m=html.match(/<span class="lname" data-bb2-fr="([^"]+)"(?: data-bb2-i18n="(\d+)")?[^>]*>([^<]+)<\/span>/);
 assert(m,'Missing canonical name on legendary card');return {kind,name:m[1],slot:m[2]};
});
assert.equal(cards.length,108); // includes Eternal Flower Floette (not a special capture)
const basePatches=json(manifest.data.englishRuntime.path).patches;
const save=(fields={})=>({trainer:'Test',trainerId:1,caught:[],seen:[],present:[],confirmed:[],shinySpecies:[],...fields});
const ids=[144,145,146,1008];
let realResult;
for(const lang of registry.languages.filter(l=>l.enabled)){
 const dex=catalogue.create(game,lang.base==='fr'?fr:en,fr,lang.catalogue?json(lang.catalogue.path):null);
 const patches=lang.sections?.core?json(lang.sections.core.path):{};
 const messages=json(lang.ui.path).messages;
 const context={BB2Core:{getDex:()=>dex},q:{value:''},dex:{scrollTop:0},buttons:new Map(['owned','seen','all','missing'].map(k=>[k,{focus:()=>{}}])),applyFilter:()=>{},BB2_T:s=>s,BB2_I18N:{t:(k,params={})=>messages[k].replace(/\{(\w+)\}/g,(_,p)=>params[p]??p)},localStorage:{getItem:()=>null},window:{scrollTo:()=>{}},document:{querySelector:()=>({click:()=>{}}),getElementById:()=>({textContent:JSON.stringify(dex)}),querySelectorAll:()=>cards.map(({kind,name,slot})=>({dataset:{legendKind:kind},querySelector:()=>({dataset:{bb2Fr:name},textContent:lang.base==='fr'?name:(patches[slot]?.text??basePatches[slot]?.text??name)})}))}};
 vm.createContext(context);
 vm.runInContext(source.slice(0,source.indexOf(boundary))+source.slice(source.indexOf(filterStart),source.indexOf(filterEnd))+'\nconst badgeValue=()=>false,badgeDefs={u:Array(8).fill([]),j:Array(8).fill([])};\n'+source.slice(source.indexOf('function getMissingProfile()'),source.indexOf('window.bb2Profile={'))+source.slice(source.indexOf(summaryStart),source.indexOf(summaryEnd))+`
 const genSelect={options:[{value:'all'},{value:'1'},{value:'2'}]},formSelect={options:[{value:'all'},{value:'base'}]};
 globalThis.testNavigation=()=>{
  state={...empty(),imported:{caught:[1,144],seen:[1,144,4]}};build();refreshProfileRows();
  const snapshot=()=>({filter,legendOnly,keys:data.filter(m=>matches({dataset:{k:m.k}})).map(m=>m.k)});
  selectDexFilter('all');legendOnly=false;toggleLegendFilter();const direct=snapshot();
  generation='1';const genOne=snapshot();generation='all';
  openProfileDex('legend');const legend=snapshot();selectDexFilter('all');const allLegend=snapshot();
  selectDexFilter('missing');const missingLegend=snapshot();selectDexFilter('owned');const ownedLegend=snapshot();
  toggleLegendFilter();const reset=snapshot();
  openProfileDex('seen');const seen=snapshot();openProfileDex('caught');const caught=snapshot();
  selectDexFilter('missing');toggleLegendFilter();
  let saved=null;localStorage.setItem=(k,v)=>{saved=v;};localStorage.getItem=()=>saved;
  rememberDexFilters();filter='all';legendOnly=false;restoreDexFilters();const restored=snapshot();
  localStorage.getItem=()=>null;localStorage.setItem=()=>{};
  return {direct,genOne,legend,allLegend,missingLegend,ownedLegend,reset,seen,caught,restored};
 };
 globalThis.test=(imported,manual={},huntClaims={})=>{
  state={...empty(),imported,manual,huntClaims};build();refreshProfileRows();
  const caught=getSpecialCaught();
  const keys=['1008-0','1008-1','1008-2','1008-3'];
  const select=(f,shiny=false,legend=false,sourceKeys=keys)=>{filter=f;shinyFilter=shiny;legendOnly=legend;return sourceKeys.filter(k=>matches({dataset:{k}}));};
  const allKeys=data.map(m=>m.k);
  return {remaining:getMissingProfile(),perfect:completed('1008-4'),route42:isLegendCaught('1008-3'),dragonDen:isLegendCaught('1008-2'),route42Status:status('1008-3',true),checked:keys.filter(completed),actual:keys.filter(owned),shinyRows:keys.filter(k=>shinyRows.has(k)),notes:keys.map(linkedCaptureNote),capturedFilter:select('owned'),missingFilter:select('missing'),shinyFilter:select('owned',true),special:[...caught],shiny:[...shinyIds],national:[...(imported?importCaught:speciesOwned)],total:allSpecials.size,groups:Object.fromEntries(Object.entries(specials).map(([k,ids])=>[k,countSpecialCaught(ids,caught)])),summary:getRunSummary(),legendRows:select('owned',false,true,allKeys),allLegend:select('all',false,true,allKeys),missingLegend:select('missing',false,true,allKeys),scopeObjectives:[...allSpecials].map(String).sort(),scopeRowObjectives:[...legendScopeRows].map(k=>String(specialObjective(k))).sort(),allCaptured:select('owned',false,false,allKeys),allSeen:select('seen',false,false,allKeys)};
 };
})();`,context);
 const legendLabel=messages['wild.legendaries'];assert(legendLabel,lang.id);
 const buttonCode=source.slice(source.indexOf('const legendButton=button('),source.indexOf('const shinyButton=button('));
 const syncCode=source.slice(source.indexOf('function applyFilter(){'),source.indexOf('const trainerMap='));
 const uiContext={BB2_I18N:context.BB2_I18N,BB2_T:context.BB2_T,fmt:String,allSpecials:new Set(Array.from({length:107},(_,i)=>i)),legendOnly:false,filter:'all',generation:'all',formFilter:'all',shinyFilter:false,buttons:new Map(),shinyButton:{setAttribute(){}},genSelect:{},formSelect:{},dex:{hidden:true},rememberDexFilters(){},dexFilterPending:false,button(text,cls){return {text,cls,attrs:{},setAttribute(k,v){this.attrs[k]=v;},addEventListener(k,f){this[k]=f;}};},filters:{append(b){this.b=b;}},toggleLegendFilter(){uiContext.legendOnly=!uiContext.legendOnly;vm.runInContext('applyFilter()',uiContext);}};
 vm.createContext(uiContext);vm.runInContext(buttonCode+'\n'+syncCode,uiContext);
 assert.equal(uiContext.filters.b.text,legendLabel+' (107)');assert.equal(uiContext.filters.b.attrs['aria-pressed'],'false');
 uiContext.filters.b.click();assert.equal(uiContext.filters.b.attrs['aria-pressed'],'true');uiContext.filters.b.click();assert.equal(uiContext.filters.b.attrs['aria-pressed'],'false');
 const test=(...args)=>{
  const result=JSON.parse(JSON.stringify(context.test(...args)));
  const left=result.remaining,s=left.summary;
  assert.equal(left.caught.length,s.caughtTotal-s.caught);
  assert.equal(left.forms.length,s.formTotal-s.forms);
  assert.equal(left.legendary.length,s.legendTotal-s.legendary);
  assert.equal(left.badges.length,16-s.badges);
  assert(left.legendary.every(r=>dex.mons.some(m=>m.k===r.key)));
  assert.equal(result.allLegend.length,107,lang.id+' scope size');
  assert.equal(new Set(result.allLegend).size,107,lang.id+' scope unique rows');
  assert.deepEqual(result.scopeRowObjectives,result.scopeObjectives,lang.id+' scope objective identities');
  assert.equal(result.legendRows.length,result.special.length,lang.id+' caught scope matches Profile');
  assert.equal(result.missingLegend.length,107-result.special.length,lang.id+' missing scope matches Profile');
  assert(!result.missingLegend.some(k=>result.legendRows.includes(k)),lang.id+' disjoint capture filters');
  assert.deepEqual([...result.legendRows,...result.missingLegend].sort(),[...result.allLegend].sort(),lang.id+' partition');
  return result;
 };
 const nav=JSON.parse(JSON.stringify(context.testNavigation()));assert.equal(nav.legend.filter,'owned');assert(nav.legend.legendOnly);assert.deepEqual(nav.legend.keys,['144-0']);assert.deepEqual(nav.direct.keys,nav.allLegend.keys);assert(nav.direct.legendOnly);assert(nav.genOne.keys.includes('144-0'));assert(!nav.genOne.keys.includes('249-0'));assert.deepEqual(nav.restored.keys,nav.missingLegend.keys);assert(nav.restored.legendOnly);assert.equal(nav.restored.filter,'missing');assert.equal(nav.allLegend.filter,'all');assert(nav.allLegend.legendOnly);assert.equal(nav.allLegend.keys.length,107);assert.equal(nav.missingLegend.filter,'missing');assert(nav.missingLegend.legendOnly);assert.equal(nav.missingLegend.keys.length,106);assert.deepEqual(nav.ownedLegend.keys,nav.legend.keys);assert.equal(nav.reset.filter,'owned');assert(!nav.reset.legendOnly);assert(nav.reset.keys.includes('1-0'));assert.equal(nav.seen.filter,'seen');assert(!nav.seen.legendOnly);assert(nav.seen.keys.includes('4-0'));assert.equal(nav.caught.filter,'owned');assert(!nav.caught.legendOnly);assert.deepEqual(nav.caught.keys,nav.reset.keys);
 const expect=(result,keys)=>assert.deepEqual(result.special.map(String).sort(),keys.map(String).sort(),lang.id);
 const empty=test(save());assert.deepEqual(empty.legendRows,[]);assert.deepEqual(empty.allCaptured,[]);assert.deepEqual(empty.allSeen,[]);assert.equal(empty.total,107,lang.id);assert.equal(empty.allLegend.length,107);assert.equal(empty.missingLegend.length,107);assert(!empty.allLegend.includes('1-0'));assert(empty.allLegend.includes('144-0'));assert(empty.allLegend.includes('144-1'));assert(empty.allLegend.includes('1008-1'));assert(empty.allLegend.includes('1008-2'));assert(!empty.allLegend.includes('1008-4'));assert(!empty.allLegend.includes('1008-5'));assert.equal(empty.summary.legendTotal,107);
 const scoped=test(save({caught:[1,144],seen:[1,144,4]}));assert.deepEqual(scoped.legendRows,["144-0"]);assert(scoped.allCaptured.includes("1-0"));assert(scoped.allSeen.includes("4-0"));assert(!scoped.allCaptured.includes("4-0"));
 const complete=test(save({present:dex.mons.map(m=>m.k)}));assert.equal(complete.special.length,107,lang.id);assert.equal(complete.missingLegend.length,0);assert.equal(complete.summary.legendary,107);
 expect(test(save({caught:[144],shinySpecies:[150]})),[144,150]);
 assert.deepEqual(test(save({caught:[144],shinySpecies:[150]})).national,[144]);
 for(const id of ids){
  const forms=id===1008?['1008-3','1008-2']:[id+'-0',id+'-1'];
  const unknown=test(save({caught:[id]}));expect(unknown,[id]);assert.equal(unknown.groups.legendaire,1);
  for(const key of forms){const one=test(save({caught:[id],present:[key],shinySpecies:[id]}));expect(one,[key]);assert.equal(one.groups.legendaire,1);}
  const two=test(save({caught:[id],confirmed:forms,present:forms,shinySpecies:[id]}));expect(two,forms);assert.equal(two.groups.legendaire,2);assert.equal(two.summary.legendary,2);assert.equal(two.summary.legendTotal,107);
  assert.equal(two.summary.overallTotal,empty.summary.overallTotal);
  assert.equal(two.summary.overallComplete,2+1+forms.filter(k=>!k.endsWith('-0')).length+(id===1008?1:0));
 }
 expect(test(save({caught:[1008],confirmed:['1008-1','1008-3']})),['1008-3']);
 expect(test(save({caught:[1008],confirmed:['1008-0','1008-2']})),['1008-2']);
 expect(test(save({caught:[1008],confirmed:['1008-4','1008-5']})),[1008]);
 expect(test(save({caught:[1008],confirmed:['1008-1','1008-2','1008-4','1008-5']})),['1008-2','1008-3']);
 expect(test(save({shinyFormsConfirmed:['144-1','1008-1'],shinyConfirmed:[144,1008]})),['144-1','1008-3']);
 expect(test(save({shinyConfirmed:[150]})),[150]);
 expect(test(save({confirmed:['151-0','1018-0','25-0'],shinyConfirmed:[1006,25,9999]})),[151,1006,1018]);
 assert.deepEqual(test(save({confirmed:['151-0','1018-0'],shinyConfirmed:[1006]})).groups,{legendaire:1,fabuleux:1,paradoxe:1,ultra:1});
 const pending=test(save(),{}, {hunt:{key:'144-1',trainer:null,status:'pending'}});assert.deepEqual(pending.shiny,[144]);expect(pending,[]);
 expect(test(save(),{'150-0':true}),[]);expect(test(null,{'150-0':true}),[150]);
 expect(test(null,{'144-0':true,'144-1':true,'1008-1':true,'1008-3':true}),['144-0','144-1','1008-3']);
 expect(test(save({caught:[150],shinySpecies:[150],confirmed:['150-0','150-1']})),[150]);
 // Linked forms are completed only with their corresponding exact source, never
 // from a species-only dex flag, an unrelated form or a provisional shiny claim.
 const zygardeKeys=['1008-0','1008-1','1008-2','1008-3'];
 const z10=test(save({caught:[1008],present:['1008-1'],shinySpecies:[1008],shinyForms:['1008-1']}));
 assert.deepEqual(z10.checked,['1008-1','1008-3']);assert.deepEqual(z10.actual,['1008-1']);
 assert.deepEqual(z10.shinyRows,['1008-1']);assert.deepEqual(z10.shinyFilter,['1008-1']);
 assert.deepEqual(z10.capturedFilter,z10.checked);assert.deepEqual(z10.missingFilter,['1008-0','1008-2']);
 assert.equal(z10.summary.forms,3);assert(z10.perfect);assert(z10.route42);assert(!z10.dragonDen);assert.equal(z10.route42Status,"Déjà obtenu");assert.equal(z10.summary.formTotal,292);assert.equal(z10.summary.legendary,1);
 const z50=test(save({caught:[1008],confirmed:['1008-2'],shinySpecies:[1008],shinyForms:['1008-2']}));
 assert.deepEqual(z50.checked,['1008-0','1008-2']);assert.deepEqual(z50.actual,['1008-2']);
 assert.deepEqual(z50.shinyRows,['1008-2']);assert.equal(z50.summary.forms,2);assert(z50.perfect);assert(!z50.route42);assert(z50.dragonDen);assert.equal(z50.summary.legendary,1);
 const both=test(save({caught:[1008],seen:[1008],confirmed:['1008-1','1008-2'],shinySpecies:[1008],shinyForms:['1008-1','1008-2']}));
 assert.deepEqual(both.checked,zygardeKeys);assert.deepEqual(both.actual,['1008-1','1008-2']);
 assert.deepEqual(both.shinyRows,['1008-1','1008-2']);assert.deepEqual(both.shinyFilter,both.shinyRows);
 assert.deepEqual(both.legendRows.sort(),["1008-1","1008-2"]);assert.equal(both.allCaptured.length,5);assert.equal(both.allSeen.length,5);assert.equal(both.summary.forms,4);assert.equal(both.summary.legendary,2);assert.equal(both.summary.overallComplete,7);assert(both.perfect&&both.route42&&both.dragonDen);assert(!empty.perfect&&!empty.route42);const unknownZ=test(save({caught:[1008]}));assert(unknownZ.perfect&&!unknownZ.route42&&!unknownZ.dragonDen);assert(!test(null,{'1008-4':true}).perfect);
 assert.equal(both.summary.overallTotal,empty.summary.overallTotal);
 assert.deepEqual(test(save({caught:[1008]})).checked,[]);
 assert.deepEqual(test(save({confirmed:['1008-4','1008-5']})).checked,[]);
 assert.deepEqual(test(save(),{}, {hunt:{key:'1008-1',trainer:null,status:'pending'}}).checked,[]);
 assert.deepEqual(test(null,{'1008-0':true,'1008-3':true}).checked,[]);
 assert.deepEqual(test(null,{'1008-1':true,'1008-3':false}).checked,['1008-1','1008-3']);
 assert.deepEqual(test(null,{'1008-2':true,'1008-0':false}).checked,['1008-0','1008-2']);
 assert.deepEqual(test(save({confirmed:['1008-3']})).checked,['1008-3']); // real evidence still retained
 assert(both.notes[0].includes(dex.mons.find(m=>m.k==='1008-2').n));
 assert(both.notes[3].includes(dex.mons.find(m=>m.k==='1008-1').n));
 assert.equal(both.notes[1],'');assert.equal(both.notes[2],'');
 // Exercise the real acquisition panel's early return for these two forms.
 const locations=read('js/pokemon-locations.js');
 const panelStart=locations.indexOf(' function render(m){'),panelEnd=locations.indexOf(' window.bb2Obtention=',panelStart);
 assert(panelStart>=0&&panelEnd>panelStart);
 const panelContext={BB2_T:s=>s,BB2_I18N:context.BB2_I18N,window:{bb2Profile:{linkedCaptureForm:k=>({'1008-0':'1008-2','1008-3':'1008-1'})[k]}},by:new Map(dex.mons.map(m=>[m.k,m])),esc:s=>s,dexLink:k=>'<a data-dex="'+k+'">link</a>'};
 vm.createContext(panelContext);vm.runInContext(locations.slice(panelStart,panelEnd),panelContext);
 for(const [k,linked] of [['1008-0','1008-2'],['1008-3','1008-1']]){
  const html=panelContext.render({k});assert(html.includes(messages['profile.unobtainable_form']));assert(html.includes('data-dex="'+linked+'"'));assert(html.includes(dex.mons.find(m=>m.k===linked).n));
 }

 if(process.argv[2]){
  const readerContext={};vm.createContext(readerContext);vm.runInContext(read('profile-save-reader.js'),readerContext);
  const known=new Set(dex.mons.filter(m=>m.k.endsWith('-0')).map(m=>Number(m.k.split('-')[0])));
  const bytes=fs.readFileSync(process.argv[2]);readerContext.bytes=Array.from(bytes);readerContext.ids=[...known];
  vm.runInContext('globalThis.decoded=BB2SaveReader.read(Uint8Array.from(bytes),new Set(ids))',readerContext);
  const decoded=readerContext.decoded;
  const result=test(decoded);assert.equal(result.legendRows.length,result.special.length);const stats={legendary:result.special.length,total:result.total,shiny:result.shiny.length,national:result.national.length,groups:result.groups,forms:result.summary.forms,checked:result.checked,shinyRows:result.shinyRows};
  if(realResult)assert.deepEqual(stats,realResult,lang.id);else realResult=stats;
  console.log(`OK ${lang.id}: local save ${stats.legendary}/${stats.total} special captures, ${stats.shiny} shiny species, ${stats.national} national species, ${stats.forms}/292 alternate forms; Zygarde checked: ${stats.checked.join(", ")}; shiny rows: ${stats.shinyRows.join(", ")}; Perfect=${result.perfect}; Route42=${result.route42}; DragonDen=${result.dragonDen}.`);
 }
 console.log(`OK ${lang.id}: 107 special objectives; regional birds, Zygarde variants, deduplication, historical/unknown forms, manual and pending hunts, group totals, linked Zygarde completion, shiny isolation, filters, acquisition labels and run summary.`);
}
assert(source.includes('const legendaryCount=getSpecialCaught().size;'));
assert(source.includes('stats.legend.n.textContent=specialCaught.size'));
assert(source.includes('specialRows.forEach(x=>updateRow(x,specialCaught,countSpecialCaught))'));
