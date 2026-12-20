import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import crypto from 'node:crypto';
// All inputs here are UTF-8 text. Compare LF bytes on Windows as on GitHub Pages.
const read=p=>Buffer.from(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8').replace(/\r\n/g,'\n'));
const json=p=>JSON.parse(read(p));
const sha=p=>crypto.createHash('sha256').update(read(p)).digest('hex');
const source=read('docs/js/pokemon-locations.js').toString();
const base=json('docs/data/pokedex.json');
const rules=[
 [298,254,183,[183,184]],[360,255,202,[202]],[439,314,122,[122]],
 [438,315,185,[185]],[446,316,143,[143]],[458,317,226,[226]],
 [406,318,315,[315,407]],[440,319,113,[113,242]],[433,320,358,[358]]
];
const langs=json('docs/i18n/languages.json');
assert.equal(json('docs/data/manifest.json').data.languages.sha256,sha('docs/i18n/languages.json'));
assert.equal(json('docs/data/manifest.json').data.languages.bytes,read('docs/i18n/languages.json').length);
for(const page of ['docs/index.html','docs/profile/index.html']){
 const matches=[...read(page).toString().matchAll(/pokemon-locations\.js\?v=([a-f0-9]+)/g)];
 assert.equal(matches.length,2);
 for(const m of matches)assert.equal(m[1],sha('docs/js/pokemon-locations.js').slice(0,16));
}
for(const lang of langs.languages){
 const l=lang.id, path='docs/'+lang.ui.path, ui=json(path);
 assert.equal(lang.ui.sha256,sha(path));assert.equal(lang.ui.bytes,read(path).length);
 const names=json('docs/i18n/'+l+'/dex.json').pokemon;
 const D={...base,mons:base.mons.map(m=>({...m,frName:m.n,n:names[m.k]||m.n}))};
 const by=new Map(D.mons.map(m=>[m.k,m]));
 const tr=(key,params={})=>{
   assert.ok(Object.hasOwn(ui.messages,key),`${l}: missing ${key}`);
   return ui.messages[key].replace(/\{(\w+)\}/g,(_,k)=>{assert.ok(Object.hasOwn(params,k));return params[k]});
 };
 function setup(directKeys){
   const rows=directKeys.map(k=>{
     const mon={dataset:{romPokedexKey:k},textContent:by.get(k).n};
     const method={querySelector:()=>({textContent:'Grass'})};
     return {dataset:{},querySelector:s=>s==='.name'?mon:null,closest:()=>method};
   });
   const route={dataset:{phase:'pre'},querySelector:()=>({textContent:'Test route'}),querySelectorAll:()=>rows};
   const document={querySelectorAll:s=>s==='#wild .route'?[route]:[],getElementById:()=>({addEventListener(){}}),addEventListener(){}};
   const window={};
   vm.runInNewContext(source,{BB2Core:{getDex:()=>D},BB2_T:s=>s,BB2_I18N:{t:tr},document,window});
   return k=>window.bb2Obtention.render(by.get(k));
 }
 for(const direct of [false,true]){
   const render=setup(['25-0',...(direct?rules.map(r=>r[0]+'-0'):[])]);
   for(const [baby,item,fallback,parents] of rules){
     const html=render(baby+'-0');
     assert.ok(html.includes('<strong>'+tr('obtention.incense_item_'+item)+'</strong>'),`${l} ${baby}: item`);
     assert.ok(html.includes(tr('obtention.incense_shop')));
     assert.ok(html.includes(tr('obtention.incense_without',{name:by.get(fallback+'-0').n})));
     for(const parent of parents)assert.ok(html.includes('data-dex="'+parent+'-0"'),`${l} ${baby}: parent`);
     assert.equal(html.includes(tr('obtention.incense_no_direct')),!direct);
     assert.equal(html.includes('data-obtain-wild="'+baby+'-0"'),direct);
     assert.ok(!html.includes('Piste d’obtention'));
     assert.equal((html.match(/<strong>/g)||[]).length,1);
   }
   const pichu=render('172-0');
   assert.ok(pichu.includes('data-dex="25-0"'));
   assert.ok(!pichu.includes(tr('obtention.incense_required')));
   for(const k of ['173-0','174-0','175-0','447-0','236-0','238-0','239-0','240-0','458-0']){
     if(k==='458-0')continue;
     assert.ok(!render(k).includes(tr('obtention.incense_required')),`${l} ${k}: unrelated baby`);
   }
 }
 console.log(`PASS ${l}: 9 incense rules, direct encounters preserved, ordinary breeding unchanged.`);
}
console.log('PASS: language metadata and both entry-point cache fingerprints.');
