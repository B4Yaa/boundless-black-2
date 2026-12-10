// V2: exercise the real language controller with a minimal DOM test double.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
for(const lang of ['fr','en','it','es']){
 const make=(id,value)=>({dataset:{bb2I18n:String(id)},firstChild:{nodeType:3,nodeValue:value}});
 const head=make(1,'Titre'),row=make(2,'Pokémon'),table={contains:n=>n===row,querySelectorAll:()=>[row]};
 const document={documentElement:{},querySelectorAll:()=>[head,row],querySelector:s=>s==='.dextable tbody'?table:null,getElementById:()=>null};
 const c={document,navigator:{language:lang},location:{href:'https://example.test/docs/?lang='+lang},localStorage:{getItem:()=>null,setItem(){}},URL,Intl,Node:{TEXT_NODE:3}};
 c.window=c;c.BB2_DEX={mons:[]};c.BB2_EN={dex:c.BB2_DEX,patches:{1:{text:'Header '+lang},2:{text:'Row '+lang}}};
 let syncs=0;c.BB2Core={getDex:()=>c.BB2_DEX};c.BB2DexCatalogue={syncRows:(doc,dex)=>{assert.equal(doc,document);assert.equal(dex,c.BB2_DEX);syncs++;}};
 vm.createContext(c);vm.runInContext(read('bb2-i18n.js'),c);
 const languages=['fr','en','it','es'].map(id=>({id,enabled:true,locale:id,base:id==='fr'?'fr':'en',ui:{path:id}}));
 await c.BB2_I18N.load({entry:async entry=>entry.path==='registry'?{schema:1,languages,default:'en'}:{messages:{}}},{path:'registry'});
 c.BB2_applyLanguage();
 assert.equal(syncs,0,'Unexpected eager Pokédex sync');
 assert.equal(row.firstChild.nodeValue,'Pokémon');
 assert.equal(head.firstChild.nodeValue,lang==='fr'?'Titre':'Header '+lang);
 c.BB2_prepareDexRows();
 assert.equal(syncs,1);
 assert.equal(row.firstChild.nodeValue,lang==='fr'?'Pokémon':'Row '+lang);
 c.BB2_prepareDexRows();assert.equal(syncs,1,'Duplicate synchronization');
 console.log('OK '+lang+': hidden dex untouched; first use translates/synchronizes once.');
}
const navigation=read('js/navigation.js'),dex=read('js/pokedex.js');
assert.match(navigation,/function show\(id,quiet\)\{\s*if\(id==='dex'\)window\.BB2_prepareDexRows\?\.\(\);/);
assert.match(dex,/function prepareSearch\(\)\{if\(searchReady\)return;window\.BB2_prepareDexRows\?\.\(\);/);
// Evaluate the actual lazy encounter index row factory in isolation.
const wild=read('js/search-and-layout.js');
const factory=wild.match(/const rows=\$\$\(child,'ol > li'\)\.map\((el=>\{[\s\S]*?\n   \})\);/)[1];
let calls=0;const node={textContent:'Heatmor',dataset:{obtainKey:'631-0'}};
const ctx={node,$:()=>node,norm:s=>s.toLowerCase(),BB2Search:{node:()=>{calls++;return 'Aflamanoir';},aliases:()=>['Heatmor']},window:{BB2WildHeld:{encounterAliases:()=>{calls++;return 'Flame Orb';}}}};
vm.createContext(ctx);
const record=vm.runInContext('('+factory+')({})',ctx);
assert.equal(calls,0);assert.equal(record.name,'heatmor aflamanoir heatmor flame orb');assert.equal(calls,2);assert.equal(record.name,'heatmor aflamanoir heatmor flame orb');assert.equal(calls,2);
console.log('OK: encounter aliases are evaluated only on demand and cached.');
const shiny=read('shiny-hunt.js');
const shinyFactory=shiny.match(/const entries=mons\.map\((m=>\{[\s\S]*?\n \})\);/)[1];
const sh={m:{k:'631-0',n:'Heatmor',d:631,frName:'Aflamanoir'},other:new Map(),norm:s=>s.toLowerCase(),BB2Search:{aliases:()=>{calls++;return ['Heatmor'];}}};
vm.createContext(sh);const entry=vm.runInContext('('+shinyFactory+')(m)',sh);
assert.equal(calls,2);assert.equal(entry.terms,'heatmor aflamanoir heatmor 631 #631');assert.equal(calls,3);assert.equal(entry.terms,'heatmor aflamanoir heatmor 631 #631');assert.equal(calls,3);
console.log('OK: Shiny Hunt search terms are lazy and cached; keys/names available immediately.');

const coreContext={URL};vm.createContext(coreContext);vm.runInContext(read('js/core.js'),coreContext);
let fetches=0;
const store=coreContext.BB2Core.createDataStore(new URL('https://example.test/docs/'),async()=>{fetches++;return {ok:true,text:async()=>'<p>test</p>',json:async()=>({ok:true})};});
const rec={path:'fragment.html',sha256:'abc'};
const a=store.entry(rec,'text'),b=store.entry(rec);await Promise.all([a,b]);
assert.equal(fetches,2);assert.equal(store.entry(rec,'text'),a);
assert.equal(store.release(rec),true);assert.equal(store.entry(rec),b);
assert.notEqual(store.entry(rec,'text'),a);await store.entry(rec,'text');assert.equal(fetches,3);
console.log('OK: mounted raw HTML can be released without invalidating JSON or versioned requests.');
