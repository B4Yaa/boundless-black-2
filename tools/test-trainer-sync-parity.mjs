// Optional local .sav/.dsv arguments are read-only. Replaying a save as a
// bridge payload checks both JS readers without requiring a running emulator.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const profile=read('profile.js'),explore=read('explore-zones.js');
const ctx=vm.createContext({state:{imported:null},Uint8Array});
for(const p of ['profile-save-reader.js','live-sync-adapter.js'])vm.runInContext(read(p),ctx);
vm.runInContext(profile.slice(profile.indexOf('const trainerMap='),profile.indexOf('window.bb2Profile='))+
 '\nglobalThis.rules={isTrainerCompleted,trainerMap,bossRules,workerQuestFlags};',ctx);
const {isTrainerCompleted,trainerMap,bossRules,workerQuestFlags}=ctx.rules;
const known=new Set(JSON.parse(read('data/dex-game.json')).mons.map(m=>Number(m.k.split('-')[0])));
const extra=JSON.parse(explore.match(/const extraTrainerRefs=Object\.freeze\((\{[^\n]*\})\);/)[1]);
const allies=new Set(JSON.parse(explore.match(/const allyTrainerRefs=new Set\((\[[^\n]*\])\);/)[1]));
const zones=JSON.parse(read('data/explore-zones.json'));
const tracked=[...new Set([...zones.flatMap(z=>z.trainers.filter(t=>!t.optional&&!allies.has(t.ref)).map(t=>t.key)),...Object.values(extra)])];
const results=data=>{ctx.state.imported=data;return tracked.filter(isTrainerCompleted);};
const decode=x=>ctx.BB2LiveAdapter.profile(x,known,ctx.BB2SaveReader);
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
assert.equal(tracked.length,769);
const grids=JSON.parse(read('data/trainers-verified.json')).sections.trainers.grids;
const refs=new Map(zones.flatMap(z=>z.trainers.map(t=>[t.key,t.ref])));
for(const [ref,key] of Object.entries(extra))refs.set(key,Number(ref));
for(const [key,{id,region}] of trainerMap){
 const ids=grids.filter(g=>g.article===refs.get(key)).flatMap(g=>g.members.flatMap(m=>m[9]?.[0]||[]));
 assert(ids.includes(id),key);
 assert.equal(region,id>=1000?'johto':'unys',key);
}
console.log('PASS:',trainerMap.size,'direct trainer mappings checked against the catalogue.');
// Every objective must have a rule. The two scripted Colress encounters
// have catalogue IDs but use event evidence instead of regular victory bits.
const special=vm.runInContext('({towerBosses,eventTrainerCompletion,gymBadgeFallback,storyBadgeFallback})',ctx);
for(const key of tracked)assert(trainerMap.has(key)||bossRules.has(key)||workerQuestFlags.has(key)||
 Object.values(special).some(map=>map.has(key)),key);
const roomKeys=['rematchAnis','rematchPieris','rematchKunz','rematchPercila'];
const rematch=ctx.BB2SaveReader.unovaRematch;
const flags={0x352b:true,0x967:true,0x968:true,0x969:true,0x96a:true};
const count=r=>Object.values(r).filter(Boolean).length;
assert.equal(count(rematch(false,flags,144)),0);
assert.equal(count(rematch(true,flags,427,2)),0);
assert.equal(count(rematch(true,flags,144,2)),4);
assert.equal(count(rematch(true,flags,427,3)),5);
assert.equal(count(rematch(true,flags,427,null)),0);
assert.equal(count(rematch(true,{...flags,0x352b:false},427,2)),5);
assert.equal(count(rematch(true,{...flags,0x967:false},427,3)),0);
assert.equal(count(rematch(true,flags,136)),0);
assert.equal(count(rematch(true,flags,144)),4);
assert.equal(count(rematch(true,flags,145)),5);
assert.equal(count(rematch(false,flags,145)),0);
for(let i=0;i<4;i++){
 const one={[0x967+i]:true};
 assert.equal(count(rematch(true,one,140+i)),0,'room flag precedes victory');
 assert.equal(rematch(true,one,137)[roomKeys[i]],true);
}
console.log('PASS: first title, pre-battle rooms, Johto, Iris and Hall of Fame.');
// Build a small synthetic pair of save extensions. Slot B is newer. All
// regional victories are varied independently of the standard trainer bits.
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
const at=raw.indexOf('RGNV',starts[1])+8+0x200;
const readWins=b=>ctx.BB2SaveReader.read(b,known);
// P2 Lab. No ordinary trainer win bit, including after a v1.1.0 migration.
for(const stage of [0,1,2,3,4,5,4,2]){
 const snapshot=Buffer.from(raw);
 snapshot.writeUInt16LE(stage,0x1ff00+2*(0x408f-0x4000));
 checksumEvents(snapshot);
 const saved=readWins(snapshot);
 const payload=replay(snapshot,{...saved,gender:0});
 for(const imported of [saved,decode(payload),decode({...payload,layout:'bb2-111-layout-v1'})]){
  assert.equal(imported.trainerEventVars[0x408f],stage);
  ctx.state.imported=imported;
  assert.equal(isTrainerCompleted('trainer:labo-p2:scientifique-benoit:1'),stage===3||stage===4);
 }
}
console.log('PASS: P2 Lab, legacy reward, four drives and rollback, file and live.');
for(const ids of [[1028,1029,1030,1031,1047,1048,1049,1050,1051,1052,1053,1054],
 ...Array.from({length:9},(_,i)=>Array.from({length:272},(_,n)=>n+1000).filter(id=>id%9===i))]){
 raw.fill(0,at,at+64);
 for(const id of ids)raw[at+((id-1000)>>3)]|=1<<(id&7);
 const d=readWins(raw),x=replay(raw,{...d,gender:0}),live=decode(x);
 assert.equal(d.slot,starts[1]);
 assert.deepEqual([...d.trainerWinsJohto],ids);
 assert.deepEqual([...live.trainerWinsJohto],ids);
 for(const [key,r] of trainerMap)if(r.region==='johto'){
  ctx.state.imported=d;const saved=isTrainerCompleted(key);
  ctx.state.imported=live;assert.equal(isTrainerCompleted(key),saved,key);
 }
}
console.log('PASS: both readers agree on all 272 Johto IDs and active slot selection.');
// Dance Theater: a clean slot, an ordinary single win, then the end-of-chain
// word alone. A partial set of key items must not grant the whole group.
const dancers=tracked.filter(k=>k.startsWith('trainer:rosalia:danseuse-en-kimono-'));
assert.equal(dancers.length,5);
assert.deepEqual(dancers.map(k=>trainerMap.get(k).id).sort(),[1267,1268,1269,1270,1271]);
const kimono=data=>results(data).filter(k=>dancers.includes(k));
for(const d of [{},{itemBagIds:[474]},{itemBagIds:[482]},{heldItemIds:[474,482]},
 {itemBagIds:[474,482],itemBagRead:false},{caught:[250]},{itemEventVars:{0x5198:2}},
 {live:true,liveBagIds:[474],itemBagIds:[482]}])assert.deepEqual(kimono(d),[]);
assert.deepEqual(kimono({trainerWinsJohto:[1267]}),[dancers.find(k=>trainerMap.get(k).id===1267)]);
assert.deepEqual(kimono({itemBagIds:[482,474]}),dancers);
const theater=Buffer.from(raw);
theater.fill(0,at,at+64);
const word=theater.indexOf('RGNV',starts[1])+8+2*0x98;
const readTheater=()=>{
 const saved=readWins(theater),snapshot=replay(theater,{...saved,gender:0});
 return [saved,decode(snapshot)];
};
theater.writeUInt16LE(1,theater.indexOf('RGNV',starts[0])+8+2*0x98);
for(const data of readTheater())assert.deepEqual(kimono(data),[]);
theater.writeUInt16LE(1,word);
for(const data of readTheater()){
 assert.equal(data.itemEventVars[0x5198],1);
 assert.deepEqual(results(data),results({...data,itemEventVars:{},trainerEventVars:{},trainerWinsJohto:[1267,1268,1269,1270,1271]}));
 assert.deepEqual(kimono(data),dancers);
}
theater.writeUInt16LE(0,word);
const snapshot=replay(theater,{...readWins(theater),gender:0});
assert.deepEqual(kimono(decode({...snapshot,bag:{474:1,482:0}})),[]);
assert.deepEqual(kimono(decode({...snapshot,bag:{474:1,482:1}})),dancers);
for(const data of readTheater())assert.deepEqual(kimono(data),[]);
console.log('PASS: five Kimono Girls, active slot, individual victories, reward pair and rollback.');
// Script 1731:8, battle 1259. A full party postpones the gift, not victory.
const fei='trainer:mont-creuset:karateka-fei:1';
assert.equal(trainerMap.get(fei).id,1259);
assert.equal(refs.get(fei),688);
const mortar=Buffer.from(raw);
mortar.fill(0,at,at+64);
const mark=slot=>mortar.indexOf('RGNF',starts[slot])+8+(0x10d>>3);
mortar[mark(0)]|=0x30; // Old slot must not leak progress.
const baseline=results(readWins(mortar));
assert(!baseline.includes(fei));
assert(!results({caught:[236],present:['236-0'],boxMons:[{id:236}],partyMons:[{id:236}]}).includes(fei));
assert(results({trainerWinsJohto:[1259]}).includes(fei));
for(const mask of [0,0x08,0x20,0x30,0x10,0x40,0]){
 mortar[mark(1)]=mask;
 const saved=readWins(mortar),live=decode(replay(mortar,{...saved,gender:0}));
 for(const d of [saved,live]){
  assert.equal(d.trainerEventFlags[0x350d],!!(mask&0x20));
  assert.equal(d.trainerEventFlags[0x350c],!!(mask&0x10));
  const keys=results(d);
  assert.equal(keys.includes(fei),!!(mask&0x30));
  assert.deepEqual(keys.filter(k=>k!==fei),baseline);
 }
}
console.log('PASS: Mt. Mortar victory before gift, ordinary win, unrelated Tyrogue, inactive slot, neighbors and rollback.');
const start=profile.indexOf('const rematchKeys=');
vm.runInContext(profile.slice(start,profile.indexOf('function differentTrainer(',start))+'\nglobalThis.retain=retainRematch;',ctx);
// Exercise each direct flag in isolation, including the high Unova IDs.
// Start with a clean EventWork block and recompute its checksum.
function checksumEvents(buf){
 let crc=65535;
 for(const byte of buf.subarray(0x1ff00,0x203e0)){
  crc^=byte<<8;
  for(let n=0;n<8;n++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&65535;
 }
 buf.writeUInt16LE(crc,0x203e2);
}
const isolated=Buffer.from(raw);
isolated.fill(0,at,at+64);
const carry=vm.runInContext('retainLiveWins',ctx);
let tested=0;
for(const [key,{region,id}] of trainerMap){
 if(bossRules.has(key))continue;
 const flag=region==='johto'?id-1000:id+1520;
 const index=(region==='johto'?at:0x2025e)+(flag>>3);
 isolated[index]|=1<<(flag&7);
 checksumEvents(isolated);
 const disk=readWins(isolated),live=decode(replay(isolated,{...disk,gender:0}));
 for(const d of [disk,live]){
  assert.deepEqual([...d.trainerWinsUnys],region==='unys'?[id]:[],key);
  assert.deepEqual([...d.trainerWinsJohto],region==='johto'?[id]:[],key);
  ctx.state.imported=d;assert(isTrainerCompleted(key),key);
 }
 const clock=seconds=>({hours:1,minutes:1,seconds});
 const source={...disk,shadowIdentity:'A',playTime:clock(12)};
 for(const [identity,time,expected] of [['A',13,true],['B',13,false],['A',11,false],['A',null,false]]){
  const target={live:true,shadowIdentity:identity,playTime:time&&clock(time),trainerWinsUnys:[],trainerWinsJohto:[]};
  carry(target,source);carry(target,source);
  ctx.state.imported=target;assert.equal(isTrainerCompleted(key),expected,key);
  assert.equal(target.trainerWinsUnys.length+target.trainerWinsJohto.length,Number(expected));
 }
 isolated[index]=0;
 tested++;
}
assert.equal(tested,592);
const keyFor=id=>[...trainerMap].find(([,e])=>e.id===id)[0];
const route=[1121,1122,1123].map(keyFor);
const sample=Buffer.from(raw);
sample.fill(0,at,at+64);
for(const [stage,n] of [[0,0],[1,2],[2,3],[3,3],[4,0],[65535,0],[0,0]]){
 sample.writeUInt16LE(3,sample.indexOf('RGNV',starts[0])+8+0xc4);
 sample.writeUInt16LE(stage,sample.indexOf('RGNV',starts[1])+8+0xc4);
 const disk=readWins(sample);
 for(const d of [disk,decode(replay(sample,{...disk,gender:0}))]){
  assert.equal(d.trainerEventVars[0x5162],stage);
  assert.deepEqual(results(d).filter(k=>route.includes(k)).sort(),route.slice(0,n).sort());
 }
}
for(const [id,variable,min,max] of [[135,0x408f,3,4],[848,0x5048,8,11],[177,0x40d4,1,1],[493,0x40f9,4,4],[754,0x4147,1,3],[755,0x4147,2,3],[756,0x4147,3,3],[1207,0x5175,1,4],[1254,0x517e,4,6],[1255,0x517e,4,6]]){
 for(let value=0;value<=max+1;value++){
  ctx.state.imported={trainerEventVars:{[variable]:value}};
  assert.equal(isTrainerCompleted(keyFor(id)),value>=min&&value<=max,keyFor(id));
 }
}
ctx.state.imported={trainerEventFlags:{0x363:true}};
assert(isTrainerCompleted(keyFor(580)));
ctx.state.imported={trainerEventFlags:{0x2f8:true}};
assert(isTrainerCompleted(keyFor(339)));
// Isolate all additional pickups in each decoder. Never infer location from bag contents.
vm.runInContext(read('item-auto.js'),ctx);
const pickups=[...ctx.BB2ItemAuto.keys].filter(k=>k.startsWith('item:unys-'));
assert.equal(pickups.length,38);
for(const key of pickups){
 const f=Number(key.split(':').at(-1)),buf=Buffer.from(raw);
 const offset=f<0x3000?0x2025e:buf.indexOf('EVNT',starts[1])+8;
 buf[offset+((f%0x3000)>>3)]|=1<<(f&7);
 checksumEvents(buf);
 const disk=readWins(buf),live=decode(replay(buf,{...disk,gender:0}));
 for(const d of [disk,live])assert.deepEqual(pickups.filter(k=>ctx.BB2ItemAuto.isCollected(d,k)),[key]);
}
console.log('PASS: 38 independent ground and hidden pickups, file and live.');
console.log('PASS:',tested,'isolated victories, identity and playtime guards.');
for(const path of process.argv.slice(2)){
 const b=fs.readFileSync(path),d=readWins(b),x=replay(b,d),l=decode(x);
 assert.equal(l.shadowIdentity,d.shadowIdentity);
 assert.deepEqual([...l.trainerWinsJohto],[...d.trainerWinsJohto]);
 assert.deepEqual([...l.trainerWinsUnys],[...d.trainerWinsUnys]);
 for(const rule of bossRules.values()){
  if(rule.flag!==undefined)assert.equal(l.trainerEventFlags[rule.flag],d.trainerEventFlags[rule.flag]);
  if(rule.var!==undefined)assert.equal(l.trainerEventVars[rule.var],d.trainerEventVars[rule.var]);
 }
 for(const id of workerQuestFlags.values())assert.equal(l.trainerEventFlags[id],d.trainerEventFlags[id]);
 // Use identical capture evidence for the Ho-Oh exception. No Pokémon
 // records, RAM dumps or personal identifiers are included in this test.
 ctx.retain(l,d);
 const auto=results(d),live=results({...l,caught:d.caught,present:d.present});
 assert.deepEqual(live,auto);
 for(const flag of [0x350c,0x350d])assert.equal(l.trainerEventFlags[flag],d.trainerEventFlags[flag]);
 assert.equal(auto.includes(fei),d.trainerWinsJohto.includes(1259)||d.trainerEventFlags[0x350d]===true||d.trainerEventFlags[0x350c]===true);
 const n=key=>auto.filter(k=>k.includes(key)).length;
 console.log('PASS: all',tracked.length,'objectives agree. Completed:',auto.length,
  'Mt Mortar:',auto.includes(fei),'Kimono:',n(':danseuse-en-kimono-'),'League rematch:',n(':revanche-de-la-ligue-pokemon:'),'40:',n(':route-40:'),'41:',n(':route-41:'));
}

// Block 69 is separate from the trainer flags. Build fixtures in memory only.
const towerSave=Buffer.from(raw);
function writeTower(offset,sequence,black,white,floor,slots){
 const block=towerSave.subarray(offset,offset+100);
 block.fill(0);
 block[29]=floor;block[31]=white;block[32]=black;
 slots.forEach((value,i)=>block.writeUInt32LE(value,4+4*i));
 let crc=0xffff;
 for(const byte of block.subarray(0,96)){
  crc^=byte<<8;
  for(let n=0;n<8;n++)crc=((crc<<1)^((crc&0x8000)?0x1021:0))&65535;
 }
 block.writeUInt16LE(sequence,96);block.writeUInt16LE(crc,98);
}
const first=0x25800,second=first+0x26000,levels=[1,1,1,1,1,2,3,2,3,4];
const game=readWins(raw),basePayload=replay(raw,{...game,gender:0});
assert.equal(decode({...basePayload,tower:undefined}).tower,null);
assert.equal(decode({...basePayload,tower:'xx'}).tower,null);
assert.equal(decode({...basePayload,tower:'ff'.repeat(23)}).tower,null);
for(let zone=1;zone<=10;zone++){
 const start=levels.slice(0,zone-1).reduce((a,b)=>a+b,0);
 const length=levels[zone-1];
 for(let floor=0;floor<length;floor++){
  const slots=Array.from({length:floor+1},(_,i)=>1<<(i+1));
  writeTower(first,10,zone,10-zone,start+floor,slots);
  const d=readWins(towerSave),l=decode(replay(towerSave,{...d,gender:0}));
  assert.deepEqual(l.tower,d.tower);
  assert.equal(d.tower.run.zone,zone);
  assert.equal(d.tower.run.floors.length,length);
  for(const [i,row] of d.tower.run.floors.entries())assert.deepEqual([...row],i<=floor?[i+2]:[]);
  for(const sample of [d,l]){
   const wins=results(sample);
   for(let i=1;i<=10;i++){
    assert.equal(wins.includes(extra[788+i]),i<=zone);
    assert.equal(wins.includes(extra[759+i]),i<=10-zone);
   }
  }
 }
}
writeTower(first,65535,0,0,0,[]);
writeTower(second,0,1,0,0,[0x3f]);
const towerAfter=readWins(towerSave);
assert.deepEqual([...towerAfter.tower.run.floors[0]],[1,2,3,4,5,6]);
assert.deepEqual(results(towerAfter).filter(k=>k.startsWith('trainer:black-tower:')),[extra[789]]);
writeTower(second,1,1,0,1,[4]);
assert.deepEqual([...readWins(towerSave).tower.run.floors[0]],[3]);
towerSave[second+32]^=1;
assert.equal(readWins(towerSave).tower.black,0);
assert.equal(readWins(towerSave).tower.run,null);
towerSave[first+32]^=1;
assert.equal(readWins(towerSave).tower,null);
console.log('PASS: independent tower records, 19 floors, slot reset, CRC fallback and sequence rollover.');
