import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({});
for(const f of ['docs/live-sync-adapter.js','docs/item-auto.js'])vm.runInContext(read(f),ctx);
const z=n=>'00'.repeat(n),id=Buffer.alloc(20);id.writeUInt16LE(65,0);
const fixture=(extra={})=>({status:'live',layout:'bb2-110-layout-v1',session:'fixture',seq:1,standard:z(0x4de),regional:z(0x180),regionalWork:z(0x240),flags:z(0x80),extendedWork:z(0x100),misc:z(0xf0),position:z(0xa8),identity:id.toString('hex'),gender:0,dex:z(0x9a),vanillaDex:Array(5).fill(z(82)),seenDex:Array(4).fill(z(0x9a)),party:[],boxes:[],eggs:[],boxesRead:40,partyComplete:true,itemBagIds:[],tmBagIds:[],extraTmIds:[],...extra});
const decode=x=>ctx.BB2LiveAdapter.profile(x,new Set(),{readLiveMon:()=>{throw Error('unexpected mon')}});
const auto=(x,k)=>ctx.BB2ItemAuto.isCollected(decode(fixture(x)),k);
const zone=JSON.parse(read('docs/data/explore-zones.json')).find(z=>z.id==='route-9-1');
const keys=['tm:CT15','tm:CT68',...zone.tms.map(x=>x.key)];
assert.equal(keys.length,46);
const machines=JSON.parse(read('docs/data/items-game.json')).machines;
const idFor=k=>machines.find(m=>m.code===k.replace('tm:CT','TM')).itemId;
for(const k of keys){
 const id=idFor(k);assert(Number.isInteger(id),k);assert(!auto({},k),k+' falsely collected');
 assert(auto({bag:{[id]:1}},k),k+' bag evidence');assert(!auto({bag:{[id]:0}},k),k+' zero qty');
 if(id>=1024){const bits=Buffer.alloc(64);bits[(id-1024)>>3]|=1<<((id-1024)&7);assert(auto({extraTm:bits.toString('hex')},k),k+' bitmap evidence');assert(auto({extraTmIds:[id]},k),k+' list evidence');
 for(const other of keys.filter(x=>x!==k))assert(!auto({extraTm:bits.toString('hex')},other),k+' false positive '+other);
 }else assert(auto({tmBagIds:[id]},k),k+' standard TM pocket');
}
console.log('PASS: all 46 Route 9 TM objectives recognize their exact ownership evidence; no unrelated TM is checked (synthetic snapshots, not a shop purchase test).');
