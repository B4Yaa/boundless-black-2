import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const file=p=>fs.readFileSync(new URL('../'+p,import.meta.url));
const D=JSON.parse(read('docs/data/pokedex.json')),data=D.mons;
const profile=read('docs/profile.js'),ctx=vm.createContext({data});
const map=profile.match(/const battleFormGemIds=new Map\(Object\.entries\((\{[^\n]+\})\)\);/)[0];
const typeMap=profile.slice(profile.indexOf('const typePlateIds='),profile.indexOf('function typeFormBase('));
const evidence=profile.slice(profile.indexOf('const separateFormSpecies='),profile.indexOf('let state=empty()'));
vm.runInContext(`const sid=k=>Number(k.split('-')[0]);${map}\n${typeMap}\n${evidence}\nglobalThis.confirm=dexConfirmsBase;`,ctx);
assert(ctx.confirm('133-0',new Set([133]))); // after evolution, no party/box Eevee required
assert(!ctx.confirm('133-0',new Set([134]))); // an evolved species alone is not proof
assert(!ctx.confirm('133-1',new Set([133]))); // Gigantamax remains a separate gem objective
assert(!ctx.confirm('37-0',new Set([37])));assert(!ctx.confirm('37-1',new Set([37]))); // regional ambiguity remains
assert(ctx.confirm('493-0',new Set([493])));assert(ctx.confirm('970-0',new Set([970])));assert(!ctx.confirm('493-17',new Set([493])));assert(ctx.confirm('25-0',new Set([25]))===false); // independently listed cap forms
assert(ctx.confirm('3-0',new Set([3])));assert(!ctx.confirm('3-1',new Set([3])));assert(!ctx.confirm('3-0',new Set()));
assert(profile.includes('||dexConfirmsBase(k,importCaught)'));
console.log('PASS: base species caught proof, Eevee after evolution, no Gmax/regional false positives or rollback union.');
const live=vm.createContext({});vm.runInContext(read('docs/live-sync-adapter.js'),live);vm.runInContext(read('docs/item-auto.js'),live);
const z=n=>'00'.repeat(n),id=Buffer.alloc(20);id.writeUInt16LE(65,0);
const make=(layout,changes={})=>({status:'live',layout,session:'fixture',seq:1,standard:z(0x4de),regional:z(0x180),regionalWork:z(0x240),flags:z(0x80),extendedWork:z(0x100),misc:z(0xf0),position:z(0xa8),identity:id.toString('hex'),gender:0,dex:z(0x9a),vanillaDex:Array(5).fill(z(82)),seenDex:Array(4).fill(z(0x9a)),party:[],boxes:[],eggs:[],boxesRead:40,partyComplete:true,itemBagIds:[],tmBagIds:[],extraTmIds:[],...changes});
vm.runInContext(read('docs/profile-save-reader.js'),live);const reader={...live.BB2SaveReader,readLiveMon:()=>{throw Error('unexpected mon')}};const decode=x=>live.BB2LiveAdapter.profile(x,new Set(),reader),auto=(x,k)=>live.BB2ItemAuto.isCollected(decode(x),k),layout='bb2-110-layout-v1';
assert(auto(make(layout,{bag:{380:1}}),'tm:CT53'));assert(!auto(make(layout,{bag:{380:0}}),'tm:CT53'));assert(!auto(make(layout,{bag:{380:'1'}}),'tm:CT53'));assert(!auto(make(layout,{bag:{381:1}}),'tm:CT53'));assert(auto(make(layout,{tmBagIds:[380]}),'tm:CT53'));
const bits=Buffer.alloc(64);bits[(1112-1024)>>3]|=1<<((1112-1024)&7);assert(auto(make(layout,{extraTm:bits.toString('hex')}),'tm:CT184'));assert(!auto(make('bb2-1010-layout-v1',{extraTm:bits.toString('hex'),extraTmIds:[1112]}),'tm:CT184'));assert(!auto(make(layout),'tm:CT184'));assert(!auto(make(layout),'tm:CT53'));
const zones=JSON.parse(read('docs/data/explore-zones.json'));const ground=new Set(zones.flatMap(z=>z.tms.filter(t=>t.method==='Objet au sol').map(t=>t.key)));assert.equal(ground.size,53);assert(!ground.has('tm:CT18')&&ground.has('tm:CT171'));for(const k of ground)assert(live.BB2ItemAuto.keys.includes(k),k);
console.log('PASS: all 53 ground TM objectives mapped; live bag and bitmap evidence, ownership removal, layout bounds. Synthetic only.');
const pokedex=read('docs/js/pokedex.js'),note=pokedex.slice(pokedex.indexOf(' const kubfuScrollNote='),pokedex.indexOf(' function details(m)'));
for(const lang of ['fr','en','it','es','ja']){const c=vm.createContext({window:{BB2_LANG:lang},e:s=>s});const cat=read('docs/js/items-catalogue.js');vm.runInContext(cat.slice(cat.indexOf(' const scrollLocale='),cat.indexOf(' function bindItems(root)')),c);vm.runInContext(note+'\nglobalThis.note=kubfuEvolutionNote;',c);assert(c.note({k:'1069-0'}).length>0);assert(c.note({k:'962-0'}).length>0);assert(c.note({k:'962-1'}).length>0);assert.equal(c.note({k:'1-0'}),'');}assert(pokedex.includes('+kubfuEvolutionNote(m)'));
console.log('PASS: Kubfu evolution acquisition note, five languages, no unrelated entry affected.');
const rows=new Map([...read('docs/fragments/dex.html').matchAll(/<tr\b[^>]*\bdata-k="([\d-]+)"[^>]*>[\s\S]*?<\/tr>/g)].map(r=>[r[1],r[0].match(/<img\b[^>]*\bsrc="([^"]+)"/)[1]]));
const team=read('docs/team.js'),spriteCode=team.slice(team.indexOf('const arceusType='),team.indexOf('// Noms d\'objets'));
const sctx=vm.createContext({mons:new Map(data.map(m=>[m.k,m])),dex:D,dexImg:k=>rows.get(k)||''});vm.runInContext(spriteCode+'\nglobalThis.test={sprite,species};',sctx);
const hashes=new Set();for(let i=0;i<18;i++)for(const shiny of [false,true]){const k='493-'+i,src=sctx.test.sprite({key:k,shiny});const b=file('docs/'+src);assert(b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])));hashes.add(createHash('sha256').update(b).digest('hex'));assert.deepEqual([...sctx.test.species(k).t],[i]);}assert.equal(hashes.size,36);
console.log('PASS: 18 Arceus types × normal/shiny = 36 distinct local files; exact team/OBS paths and types.');
const css=read('docs/explore-zones.css');assert(css.includes('minmax(min(230px,100%),320px)'));assert(css.includes('max-height:240px;aspect-ratio:auto;object-fit:contain'));
console.log('PASS: zone legendary card and screenshot size constraints; visual check pending.');
