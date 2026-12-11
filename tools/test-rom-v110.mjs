// Isolated regression for the v1.0.10 documentation additions. No ROM/save is distributed.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const code=read('docs/js/items-catalogue.js');
const locations=read('docs/js/pokemon-locations.js');
const start=code.indexOf(' function injectShardCheat('),end=code.indexOf(' function bindItems(',start);
assert(start>=0&&end>start);
class Node {
 constructor(doc,tag='div'){this.ownerDocument=doc;this.tagName=tag;this.children=[];this.dataset={};this.textContent='';this.className='';}
 append(...nodes){this.children.push(...nodes);}
 querySelectorAll(sel){const out=[];const match=n=>sel==='.item-card'?n.className.split(' ').includes('item-card'):sel==='[data-bb2-shard-cheat]'?n.dataset.bb2ShardCheat!==undefined:sel==='[data-bb2-shard-cheat-source]'?n.dataset.bb2ShardCheatSource!==undefined:false;const visit=n=>{for(const child of n.children){if(match(child))out.push(child);visit(child);}};visit(this);return out;}
 querySelector(sel){return this.querySelectorAll(sel)[0]??null;}
}
const dex=json('docs/data/pokedex.json');
for(const lang of ['fr','en','it','es']){
 const doc={createElement:t=>new Node(doc,t),querySelector:()=>tab};
 const root=new Node(doc),sec=new Node(doc),grid=new Node(doc),counts=[new Node(doc),new Node(doc),new Node(doc)],tab=new Node(doc),shards=new Map();
 root.append(sec);sec.append(grid);sec.querySelector=s=>s==='.kigrid'?grid:s==='.item-section-count'?counts[0]:null;
 for(let i=0;i<6;i++){const card=new Node(doc);card.className='item-card';grid.append(card);}
 for(const id of [72,73,74,75]){const card=new Node(doc),sources=new Node(doc);card.className='item-card';card.append(sources);root.append(card);shards.set(id,sources);}
 root.querySelector=s=>s.startsWith('section.keyitems')?sec:s.includes('Codes de triche')?counts[1]:s.includes('Tous')?counts[2]:shards.get(Number(s.match(/data-rom-item-id="(\d+)"/)?.[1]))??null;
 const c={URL,Intl,navigator:{language:lang},location:{href:`https://example.test/docs/?lang=${lang}`},localStorage:{getItem:()=>null,setItem(){}},document:doc,root};c.window=c;vm.createContext(c);
 vm.runInContext(read('docs/bb2-i18n.js'),c);
 await c.BB2_I18N.load({entry:async e=>json('docs/'+e.path)},{path:'i18n/languages.json'});
 vm.runInContext('const translate=BB2_I18N.t;'+code.slice(start,end)+'\ninjectShardCheat(root);injectShardCheat(root);',c);
 const messages=json(`docs/i18n/${lang}/ui.json`).messages;
 assert.equal(grid.children.length,7);assert.equal(root.querySelectorAll('[data-bb2-shard-cheat]').length,1);assert.equal(root.querySelectorAll('[data-bb2-shard-cheat-source]').length,5);
 const card=grid.children[6];assert.equal(card.children[0].children[1].children[0].textContent,messages['items.shard_cheat_name']);assert.equal(card.children[1].children[0].children[1].textContent,messages['items.shard_cheat_description']);assert.equal(card.dataset.romItemId,undefined);
 for(const n of shards.values())assert.equal(n.children[0].children[1].textContent,messages['items.shard_cheat_description']);
 assert.equal(counts[0].textContent,'7');assert.equal(counts[1].textContent,'7');assert.equal(counts[2].textContent,'11');assert.equal(tab.textContent,'11');
 // Exercise the real acquisition renderer with a minimal document and the existing evolution graph.
 const labels=json(`docs/i18n/${lang}/dex.json`).pokemon;
 const D={...dex,mons:dex.mons.map(m=>({...m,frName:m.n,n:labels[m.k]||m.n}))};
 const d={querySelectorAll:()=>[],getElementById:()=>({addEventListener(){}}),addEventListener(){}};
 const ctx={window:{},document:d,BB2Core:{getDex:()=>D},BB2_T:x=>x,BB2_I18N:c.BB2_I18N,addEventListener(){}};vm.createContext(ctx);vm.runInContext(locations,ctx);
 for(const [parent,offspring] of [['954-0','624-0'],['853-0','215-1']]){
  const names=[parent,offspring].map(k=>D.mons.find(m=>m.k===k).n);
  for(const k of [parent,offspring]){const html=ctx.window.bb2Obtention.render(D.mons.find(m=>m.k===k));assert(html.includes('1.0.10'));assert(names.every(n=>html.includes(n)));assert(!html.includes('obtention.breeding_v110'));}
 }
 assert.equal(c.BB2_I18N.missing.length,0);
 console.log('OK:',lang,'Wii card, four shard sources, counts, idempotency, breeding examples, translations');
}
// Optional real save: use the same production reader and Adventure Guide as the browser.
if(process.argv[2]){
 const b=fs.readFileSync(process.argv[2]),before=createHash('sha256').update(b).digest('hex');
 const c={window:{},Uint8Array,DataView,ArrayBuffer,Set,Map,TextDecoder,atob};vm.createContext(c);
 vm.runInContext(read('docs/profile-save-reader.js'),c);vm.runInContext(read('docs/story-guide-browser.js'),c);
 const known=new Set(json('docs/data/dex-game.json').mons.filter(x=>x.k.endsWith('-0')).map(x=>+x.k.split('-')[0]));
 const s=c.window.BB2SaveReader.read(b,known),g=c.window.BB2StoryGuide.inspectBytes(b);
 const profile=read('docs/profile.js'),gemStart=profile.indexOf('const battleFormGemIds='),gemEnd=profile.indexOf('const validKeys=',gemStart);
 assert(gemStart>=0&&gemEnd>gemStart);
 vm.runInContext(profile.slice(gemStart,gemEnd)+'\nwindow.testGems=readBattleFormGems;',c);
 vm.runInContext(read('docs/item-auto.js'),c);
 const gems=c.window.testGems(s),itemAuto=c.window.BB2ItemAuto;
 assert.equal(s.itemReadRevision,itemAuto.revision);
 const trainerStart=profile.indexOf('const trainerMap=new Map('),trainerEnd=profile.indexOf('window.bb2Profile=',trainerStart);
 const tc={state:{imported:s}};vm.createContext(tc);vm.runInContext(profile.slice(trainerStart,trainerEnd)+'\nglobalThis.testTrainers={trainerMap,isTrainerDefeated};',tc);
 const trainers=[...tc.testTrainers.trainerMap.keys()].filter(tc.testTrainers.isTrainerDefeated).length;
 const items=itemAuto.keys.filter(k=>itemAuto.isCollected(s,k)).length;
 console.log('INFO: real save automatic evidence:',JSON.stringify({gemForms:gems.keys.size,gemInventoryComplete:gems.complete,trainerWins:trainers,itemObjectives:items}));
 assert.equal(createHash('sha256').update(b).digest('hex'),before);assert(Array.isArray(s.caught));assert(Array.isArray(g.rows));
 console.log('OK: real save decoded read-only:',JSON.stringify({seen:s.seen.length,caught:s.caught.length,unovaBadges:s.unysBadges,johtoBadges:s.johtoBadges,partyRead:s.partyRead,party:s.partyMons.length,boxesRead:s.boxesRead,box:s.boxMons.length,unrecognized:s.unrecognized,itemBagRead:s.itemBagRead,guide:g.status,highVars:g.highVars}));
}
