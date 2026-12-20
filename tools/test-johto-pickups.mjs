// Optional arguments: private events directories from export_all.mjs and/or save files.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {maps,extract} from './extract-johto-pickups.mjs';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const zones=JSON.parse(read('data/explore-zones.json'));
const rows=zones=>zones.flatMap(z=>z.items.filter(r=>r.pickup).map(r=>({zone:z.id,...r})));
const items=rows(zones);
const expected=items.map(({zone,quantity,pickup})=>({zone,quantity,pickup})).sort((a,b)=>a.pickup.flag-b.pickup.flag);
const numbered=items.filter(r=>/^route-\d+-1$/.test(r.zone));
assert.equal(Object.keys(maps).length,66);
assert.equal(items.length,288);
assert.equal(items.filter(r=>r.pickup.hidden).length,118);
assert.equal(new Set(items.map(r=>r.pickup.flag)).size,288);
assert.equal(new Set(items.map(r=>r.key)).size,288);
assert.equal(numbered.length,68);
assert.equal(numbered.filter(r=>r.pickup.hidden).length,29);
for(let n=26;n<=48;n++){
 const id='route-'+n+'-1';
 assert(maps[id]);
 assert.equal(numbered.some(r=>r.zone===id),![33,37].includes(n),id);
}
assert.equal(items.filter(r=>r.zone==='route-41-1'&&r.pickup.itemId===90).length,4);
const it=JSON.parse(read('i18n/it/ui.json')).domains;
for(const file of ['en-runtime','en','en-core','es/runtime','ja/runtime']){
 const localized=JSON.parse(read('i18n/'+file+'.json')).zones;
 const translated=rows(localized);
 assert.deepEqual(translated.map(r=>[r.zone,r.key,r.pickup]),items.map(r=>[r.zone,r.key,r.pickup]));
 for(const r of translated){
  assert(r.title&&r.icon&&!r.optional&&maps[r.zone].includes(r.pickup.map));
  assert.equal(r.method,localized[1].items[r.pickup.hidden?0:1].method);
  if(file==='en-runtime')assert(it.items[r.title]&&it.methods[r.method],r.title);
 }
}
for(const r of items)assert(fs.existsSync(new URL('../docs/'+r.icon,import.meta.url)),r.icon);
const ctx=vm.createContext({Uint8Array});
for(const p of ['profile-save-reader.js','live-sync-adapter.js','item-auto.js'])vm.runInContext(read(p),ctx);
const known=new Set(JSON.parse(read('data/dex-game.json')).mons.map(m=>Number(m.k.split('-')[0])));
const {BB2SaveReader:reader,BB2LiveAdapter:adapter,BB2ItemAuto:auto}=ctx;
const collected=d=>items.filter(r=>auto.isCollected(d,r.key)).map(r=>r.key);
const allIds=items.map(r=>r.pickup.itemId);
assert.deepEqual(collected({itemReadRevision:auto.revision,itemBagIds:allIds,heldItemIds:allIds,live:true,liveBagIds:allIds}),[]);
const zeros=n=>'00'.repeat(n);
function replay(b,d){
 const hex=(k,n)=>b.subarray(k,k+n).toString('hex');
 const ev=b.indexOf('EVNT',d.slot),rg=b.indexOf('RGNF',d.slot),rw=b.indexOf('RGNV',d.slot);
 assert(ev>d.slot&&rw>rg&&rg>ev&&rw<d.slot+0x20000);
 return {layout:'bb2-110-layout-v1',status:'live',session:'test',seq:1,
  tower:hex(0x25804,20)+hex(0x2581d,1)+hex(0x2581f,2),
  standard:hex(0x1ff00,0x4de),regional:hex(rg+8,0x180),regionalWork:hex(rw+8,0x240),
  flags:hex(ev+8,0x80),extendedWork:hex(ev+0x88,0x100),misc:hex(0x21100,0xf0),
  highWork:hex(rw+0x250,0x80),position:hex(0x19500,0xa8),identity:hex(0x19404,20),gender:d.gender,
  dex:zeros(0x9a),vanillaDex:Array(5).fill(zeros(82)),seenDex:Array(4).fill(zeros(0x9a)),
  party:[],boxes:[],eggs:[],boxesRead:40,partyComplete:true};
}
// Build a small synthetic pair of save extensions. Slot B is newer.
const raw=Buffer.alloc(0x100000),starts=[0x80000,0xa0000];
for(const [idx,base] of starts.entries()){
 raw.write('B2DEXEXT',base);
 raw.writeUInt16LE(1,base+8);raw.writeUInt16LE(0x80,base+10);
 raw.writeUInt32LE(4096,base+16);raw.writeUInt32LE(idx+1,base+20);
 let pos=base+0xa80;
 for(const [tag,n] of [['EVNT',0x180],['TMHM',64],['RGNF',0x180],['RGNV',0x240],['HVAR',0x80]]){
  raw.write(tag,pos);raw.writeUInt16LE(1,pos+4);raw.writeUInt16LE(n,pos+6);pos+=8+n;
 }
 raw.writeUInt32LE(pos-base-0x80,base+12);
}
raw.writeUInt16LE(65,0x19404);
function compare(b,only){
 const d=reader.read(b,known),l=adapter.profile({...replay(b,d),gender:d.gender??0},known,reader);
 const keys=collected(d);
 assert.deepEqual(collected(l),keys);
 if(only)assert.deepEqual(keys,only);
 return keys.length;
}
compare(raw,[]);
for(const {key,pickup:{flag}} of items){
 const regional=flag>=0x3400;
 const index=flag-(regional?0x3400:0x3000);
 const offset=raw.indexOf(regional?'RGNF':'EVNT',starts[1])+8+(index>>3);
 raw[offset]=1<<(index&7);
 compare(raw,[key]);
 raw[offset]=0;
}
console.log('PASS: 288 independent Johto pickup flags in saves and replayed live data, 68 on numbered routes.');
for(const path of process.argv.slice(2)){
 if(fs.statSync(path).isDirectory()){
  assert.deepEqual(extract(path),expected);
  console.log('PASS: all locations, item IDs, quantities and flags match extracted events.');
 }else console.log('PASS: private save and replay agree on',compare(fs.readFileSync(path)),'collected items.');
}
