// Pass optional read-only save paths, with the CT119 before/after pair first.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const ctx=vm.createContext({Uint8Array});
for(const f of ['profile-save-reader.js','live-sync-adapter.js','item-auto.js'])vm.runInContext(read(f),ctx);
const {BB2SaveReader:reader,BB2LiveAdapter:adapter,BB2ItemAuto:auto}=ctx;
const known=new Set(JSON.parse(read('data/dex-game.json')).mons.map(m=>Number(m.k.split('-')[0])));
const machines=JSON.parse(read('data/items-game.json')).machines;
const rules=Array.from(auto.keys).filter(k=>k.startsWith('tm:')).sort();
const tracked=new Set(JSON.parse(read('data/explore-zones.json')).flatMap(zone=>zone.tms.map(t=>t.key)));
const additions=read('explore-zones.js').split('const zoneTmAdditions=[')[1].split('];')[0];
for(const m of additions.matchAll(/\['(CT\d+)'/g))tracked.add('tm:'+m[1]);
assert.equal(machines.length,201);
assert.equal(tracked.size,133);
assert(!tracked.has('tm:CT18')&&tracked.has('tm:CT171'));
assert.equal(rules.length,142);
for(const k of tracked)assert(rules.includes(k),k);
const zero=n=>'00'.repeat(n);
const fixture={
 status:'live',layout:'bb2-110-layout-v1',session:'test',seq:1,
 identity:'4100'+zero(18),gender:0,misc:zero(0xf0),position:zero(0xa8),
 standard:zero(0x4de),flags:zero(0x80),extendedWork:zero(0x100),
 regional:zero(0x180),regionalWork:zero(0x240),dex:zero(0x9a),
 vanillaDex:Array(5).fill(zero(82)),seenDex:Array(4).fill(zero(0x9a)),
 party:[],boxes:[],eggs:[],boxesRead:40,partyComplete:true,
 extraTm:zero(64),extraTmIds:[],tmBagIds:[],itemBagIds:[],bag:{}
};
const live=x=>adapter.profile({...fixture,...x},known,reader);
const collected=d=>rules.filter(k=>auto.isCollected(d,k));
const expectOnly=(x,keys)=>{
 for(const layout of ['bb2-110-layout-v1','bb2-111-layout-v1'])
  assert.deepEqual(collected(live({layout,...x})),keys);
};
function setBit(bytes,i){
 const b=Buffer.alloc(bytes);
 b[i>>3]|=1<<(i&7);
 return b.toString('hex');
}
expectOnly({},[]);
for(const {code,itemId:id} of machines){
 const key='tm:'+code.replace('TM','CT').replace('HM','CS');
 const expected=rules.includes(key)?[key]:[];
 const saved={itemReadRevision:auto.revision};
 if(id>=1024&&id<=1122)saved.extraTmIds=[id];
 else saved.tmBagIds=[id];
 assert.deepEqual(collected(saved),expected,key);
 expectOnly({bag:{[id]:1}},expected);
 expectOnly({bag:{[id]:0}},[]);
 if(id>=1024&&id<=1122){
  expectOnly({extraTm:setBit(64,id-1024)},expected);
  expectOnly({extraTmIds:[id]},expected);
 }else expectOnly({tmBagIds:[id]},expected);
}
console.log('PASS: 201 catalogue IDs, 142 machine rules, 133 distinct zone objectives.');
const gifts={CT54:0x1d5,CS06:0x19e,CT97:0x34ba,CT101:0x34c2,CT104:0x3537,
 CT107:0x3473,CT110:0x34da,CT119:0x34ab};
function flag(id){
 return id>=0x3400?{regional:setBit(0x180,id-0x3400)}:{standard:setBit(0x4de,8*0x35e+id)};
}
for(const [code,id] of Object.entries(gifts)){
 const key='tm:'+code;
 expectOnly(flag(id),[key]);
 expectOnly({...flag(id),layout:'bb2-1010-layout-v1'},[]);
 assert(!auto.isCollected({itemReadRevision:auto.revision,itemEventFlags:[id]},key));
 for(const adjacent of [id-1,id+1])assert(!auto.isCollected(live(flag(adjacent)),key));
}
// Old saves may have picked up Rain Dance before this ball became Whirlpool.
expectOnly(flag(0x3834),[]);
expectOnly({...flag(0x3834),tmBagIds:[345]},['tm:CT18']);
expectOnly({...flag(0x3834),extraTmIds:[1099]},['tm:CT171']);
expectOnly({},[]);
console.log('PASS: eight gift flags without inventory, neighbouring flags, old layout and Slowpoke Well.');
const saves=process.argv.slice(2).map(path=>{
 const b=fs.readFileSync(path),d=reader.read(b,known);
 const region=b.indexOf('RGNF',d.slot),tm=b.indexOf('TMHM',d.slot),ev=b.indexOf('EVNT',d.slot);
 const fusn=ev+0x188;
 const extended=b.toString('ascii',fusn,fusn+4)==='FUSN'&&b.readUInt16LE(fusn+4)===2&&b.readUInt16LE(fusn+6)===0x118;
 assert(ev>d.slot&&tm===fusn+(extended?0x120:0)&&region===tm+0x48&&region+0x188<=d.slot+0x20000);
 const hex=(start,n)=>b.subarray(start,start+n).toString('hex');
 const x={standard:hex(0x1ff00,0x4de),flags:hex(ev+8,0x80),regional:hex(region+8,0x180),
  tmBagIds:d.tmBagIds,extraTm:hex(tm+8,64)};
 assert.deepEqual(collected(live(x)),collected(d));
 return {d,x};
});
if(saves.length>=2){
 const [before,after]=saves;
 const key='tm:CT119';
 assert(!auto.isCollected(before.d,key)&&auto.isCollected(after.d,key));
 assert(!before.d.extraTmIds.includes(1047)&&after.d.extraTmIds.includes(1047));
 // Replay the new regional events while all ownership data is still stale.
 const delayed=live({...before.x,regional:after.x.regional});
 assert.deepEqual(collected(delayed).filter(k=>!auto.isCollected(before.d,k)),[key]);
 assert.deepEqual(collected(delayed),collected(after.d));
 assert(!auto.isCollected(live(before.x),key));
 console.log('PASS: CT119 before, after, delayed ownership and rollback.');
}
if(saves.length)console.log('PASS: Auto and simulated Live agree on all machine rules across',saves.length,'files.');
