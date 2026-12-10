// Verify catalogue references and the real renderer without requiring a ROM or browser.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');const json=p=>JSON.parse(read(p));const hash=p=>createHash('sha256').update(read(p).replace(/\r\n/g,'\n')).digest('hex');
const C=json('docs/data/wild-held-items.json'),D=json('docs/data/pokedex.json'),game=json('docs/data/dex-game.json'),wild=json('docs/data/wild-game.json'),manifest=json('docs/data/manifest.json'),mapping=json('tools/rom-data/pokedex-mapping.json');
assert.equal(C.source.rom,game.source.rom.sha256);assert.equal(C.source.wildSha256,hash('docs/data/wild-game.json'));assert.equal(C.source.mappingSha256,hash('tools/rom-data/pokedex-mapping.json'));assert.equal(manifest.data.wildHeldItems.sha256,hash('docs/data/wild-held-items.json'));
const keys=new Map(mapping.map(m=>[m.key,m.personalId]));const allIds=new Set();
for(const [k,slots] of Object.entries(C.byKey)){assert.equal(C.personalIds[k],keys.get(k));assert.equal(slots.length,3);assert(slots.some(Boolean));for(const i of slots){assert(Number.isInteger(i)&&i>=0);if(i){assert(C.items[i]);allIds.add(String(i));}}}
assert.deepEqual([...allIds].sort(),Object.keys(C.items).sort());
for(const [id,item] of Object.entries(C.items)){for(const l of ['fr','en','it','es'])assert(item.names[l]?.trim(),id+' '+l);assert(item.icon,`Missing wild held-item sprite: ${id}`);const icon=fs.readFileSync(new URL('../docs/'+item.icon,import.meta.url));assert(icon.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),`Invalid PNG: ${item.icon}`);}
// Independently reconstruct the reverse index from documented encounter rows.
const expected={};for(const z of wild.routes)for(const m of z.methods)for(const row of m.rows){for(const [i,id] of (C.byKey[row.key]||[]).entries()){if(!id||(i===2&&m.kind!=='darkGrass'))continue;const rs=((expected[id]??={})[row.key]??=[]);if(!rs.includes(z.index))rs.push(z.index);}}
assert.deepEqual(C.farm,expected);assert.deepEqual(C.byKey['25-0'],[0,236,0]);assert.deepEqual(C.byKey['143-0'],[234,234,0]);assert.deepEqual(C.byKey['426-0'],[0,0,541]);assert(!C.farm[541]);
// Minimal DOM fixtures exercise the production badge and detail rendering in every language.
function row(k,method){const name={dataset:{romPokedexKey:k}};return {dataset:{romMethod:method},badges:[],querySelector:s=>s==='.name'?name:{},insertBefore(b){this.badges.push(b);}};}
for(const lang of ['fr','en','it','es']){
 const pack=json(`docs/i18n/${lang}/ui.json`),rows=[row('25-0','grass'),row('426-0','grass'),row('426-0','darkGrass'),row('143-0','grass'),row('25-0',undefined)],hooks=[];
 const document={querySelectorAll:s=>s==='#wild .method ol > li'?rows:[],createElement:()=>({dataset:{},setAttribute(){}}),addEventListener(){}};
 const context={document,BB2_LANG:lang,BB2_WILD_HELD:C,BB2Core:{getDex:()=>D,escapeHTML:s=>String(s).replace(/[&<>\"]/g,c=>'&#'+c.charCodeAt(0)+';')},BB2_I18N:{t:k=>{assert(pack.messages[k],lang+' '+k);return pack.messages[k];}},BB2Lazy:{onMount:(id,fn)=>hooks.push([id,fn])}};context.window=context;vm.createContext(context);vm.runInContext(read('docs/js/wild-held-items.js'),context);
 const api=context.BB2WildHeld;assert.equal(hooks[0][0],'key-items');assert.deepEqual(rows.map(r=>r.badges.length),[1,0,1,1,0]);assert(rows[0].badges[0].title.includes(C.items[236].names[lang]));assert(api.renderDex('25-0').includes(C.items[236].names[lang]));assert(api.renderDex('25-0').includes(pack.messages['wild_held.note']));assert(api.renderDex('143-0').includes(pack.messages['wild_held.common_rare']));assert.equal(api.renderDex('1-0'),'');assert(api.encounterAliases(rows[2]).includes(C.items[541].names[lang]));assert.equal(api.encounterAliases(rows[1]),'');assert.equal(api.aliases('426-0',true),'');assert(api.aliases('25-0',true).includes(C.items[236].names[lang]));
 // Actual source mounting: fixture for one existing item and the new card grid.
 const existing={dataset:{romItemId:'236'},querySelector:()=>({insertAdjacentHTML:(where,html)=>{existing.source=html;}})};
 const grid={children:[],append(n){this.children.push(n);}};const filter={append(n){this.button=n;},querySelector:()=>({textContent:''})};const controls={append(){}};
 const list={dataset:{},querySelectorAll:s=>s.includes('data-rom-item-id')?[existing]:[existing,...grid.children],querySelector:s=>s==='.item-filters'?filter:controls,append(n){this.section=n;}};
 document.createElement=()=>({dataset:{},setAttribute(){},querySelector:s=>s==='.kigrid'?grid:{insertAdjacentHTML(){}}});document.querySelector=()=>null;
 hooks[0][1]({querySelector:()=>list});assert.equal(existing.dataset.whSource,'236');assert(existing.source.includes('#dex/25-0'));assert(existing.source.includes('data-obtain-route="18"'));assert.equal(grid.children.length,Object.keys(C.farm).length-1);assert.equal(filter.button.dataset.itemFilter,'wild-held');
}
console.log(`OK: ${keys.size} mapped forms, ${Object.keys(C.byKey).length} held-item forms, ${allIds.size} items, ${Object.keys(C.farm).length} reverse-index items; four-language badge, detail and item mounting fixtures.`);
