// Offline regression cases. Optional private fixtures stay outside the repository.
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8').replace(/\r\n/g,'\n');
const ctx=vm.createContext({window:{},Uint8Array,DataView,TextDecoder,TextEncoder});
for(const f of ['dex-plan-data.js','dex-plan.js','dex-plan-view.js']){
 const code=read('js/'+f);
 assert(read('js/missing.js').includes(f+'?v='+createHash('sha256').update(code).digest('hex').slice(0,16)));
 vm.runInContext(code,ctx);
}
const {BB2PlanData:data,BB2DexPlan:engine}=ctx.window;
const dex=JSON.parse(read('data/pokedex.json')),known=new Set(dex.mons.map(m=>parseInt(m.k)));
assert.equal(known.size,1025);
assert.equal(Object.keys(data.methods).length,514);
assert.equal(Object.keys(data.incense).length,9);
for(const [a,b] of dex.edges)if(parseInt(a)!==parseInt(b))assert(data.methods[a+'>'+b]);
for(const m of dex.mons){
 const curve=data.growth[data.traits[m.k][0]];
 for(const n of [2,15,29,60,99,100])assert.equal(engine.level({key:m.k,exp:curve[n]}),n);
}
const mon=(id,level=15,props={})=>({key:id+'-0',gender:1,box:0,slot:0,level,...props});
const go=(mons,ids,pref={},overrides={})=>engine.create(dex,[]).run({
 mons,missing:ids.map(id=>id+'-0'),eggs:[],complete:true,favorites:new Set(),bag:[],...overrides
},pref).plans;
const has=(out,id,kind='evo')=>out.get(id+'-0')?.some(r=>r.kind===kind)||false;
const a=mon(1),ditto=mon(132,10,{gender:null});
assert.equal(go([a],[2]).get('2-0')[0].steps,1);
assert.equal(go([mon(1,62)],[2]).get('2-0')[0].steps,1);
assert.equal(go([a],[2,3]).get('3-0')[0].gain,2);
assert.equal(go([a],[3]).get('3-0')[0].gain,1);
assert(!has(go([a],[3],{limit:true}),3));
assert(!has(go([mon(1,100)],[2]),2));
assert(!has(go([a],[2],{living:true}),2));
assert(has(go([a,{...a,slot:1}],[],{living:true}),2));
assert(!has(go([a,{...a,slot:1}],[],{living:true},{complete:false}),2));
for(const [k,v] of [['party',{box:-1}],['event',{event:true}],['shiny',{shiny:true}]]){
 assert(!has(go([{...a,...v}],[2],{[k]:true}),2));
}
assert(!has(go([a],[2],{favorites:true},{favorites:new Set(['1-0'])}),2));
assert(!has(go([mon(415,19,{gender:0})],[416]),416));
assert(has(go([mon(415,19)],[416]),416));
assert(!has(go([mon(25)],[26],{available:true}),26));
assert(has(go([mon(25)],[26],{available:true},{bag:[83]}),26));
assert(has(go([mon(25),mon(10,4,{heldItem:83})],[26],{available:true}),26));
assert(!has(go([mon(25)],[26],{noItems:true},{bag:[83]}),26));
assert(!has(go([mon(64)],[65],{noTrade:true}),65));
assert(has(go([mon(64)],[65],{noTrade:true},{bag:[731]}),65));
assert(has(go([mon(64)],[65],{noItems:true}),65));
assert(!has(go([mon(64)],[65],{noItems:true,noTrade:true}),65));
assert(has(go([mon(3),ditto],[1]),1,'breed'));
assert(has(go([mon(3),mon(2,32,{gender:0})],[1]),1,'breed'));
assert(!has(go([mon(3),mon(2)],[1]),1,'breed'));
assert(has(go([mon(3)],[1]),1,'partner'));
assert(!has(go([mon(3)],[1],{owned:true}),1,'partner'));
assert(has(go([mon(3,40,{gender:0}),mon(3,42)],[1]),1,'breed'));
assert(has(go([mon(64)],[65],{noItems:true},{bag:[731]}),65));
assert(!has(go([mon(3),ditto],[1],{noBreed:true}),1,'breed'));
assert(!has(go([mon(150),ditto],[150]),150,'breed'));
assert(!has(go([mon(172),ditto],[172]),172,'breed'));
assert(has(go([mon(490),ditto],[489]),489,'breed'));
assert(has(go([mon(184),ditto],[183,298]),183,'breed'));
assert.equal(go([mon(184),ditto],[298]).get('298-0')[0].lacks[0],254);
assert(has(go([mon(184),ditto],[298],{available:true},{bag:[254]}),298,'breed'));
assert(has(go([],[1],{noBreed:true},{eggs:[a]}),1,'egg'));
const encounters=[['1-0',0,30],['1-0',1,5],['4-0',0,30],['7-0',1,20]].map(([key,i,rate])=>({
 key,i,rate,method:i?'surf':'grass',phase:i?'johto':'pre',seasons:i?[2]:[]
}));
const wild=engine.create(dex,encounters);
const plan=(p={})=>wild.run({mons:[],eggs:[],missing:['1-0','4-0','7-0'],visited:new Set([0])},p);
assert.equal(plan().route[0].i,0);
assert.equal(plan().route.flatMap(s=>s.encounters).length,3);
assert.equal(plan({access:true}).covered.size,2);
assert.equal(plan({season:'0'}).covered.size,2);
assert.equal(plan({owned:true}).plans.size,0);
assert.equal(plan().plans.get('7-0')[0].gear,true);
assert.equal(plan().plans.get('7-0')[0].locked,true);
vm.runInContext(read('profile-save-reader.js'),ctx);
vm.runInContext(read('live-sync-adapter.js'),ctx);
const reader=ctx.window.BB2SaveReader;
for(const path of process.argv.slice(2)){
 const data=fs.readFileSync(path),save=reader.read(new Uint8Array(data),known);
 const mons=[...save.partyMons,...save.boxMons];
 for(const m of mons){
  if(!wild.by.has(m.key))continue;
  const n=engine.level({...m,level:null});
  assert(n>=1&&n<=100);
  if(m.level)assert.equal(n,m.level);
 }
 const input={mons,eggs:save.planEggs,bag:save.itemBagIds,missing:[...known].filter(i=>!save.caught.includes(i)).map(i=>i+'-0'),favorites:new Set(),visited:new Set()};
 const out=wild.run(input);
 for(const key of out.plans.keys())assert(!save.caught.includes(parseInt(key)));
}
console.log('PASS: levels, evolution chains, protected copies, breeding, inventory, seasons, routes. Private fixtures:',process.argv.length-2);
