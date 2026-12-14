// Optional real save regression. Never modifies the input files.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ctx=vm.createContext({});
for(const f of ['docs/profile-save-reader.js','docs/item-auto.js'])vm.runInContext(read(f),ctx);
const zone=JSON.parse(read('docs/data/explore-zones.json')).find(z=>z.id==='route-9-1');
const keys=['tm:CT15','tm:CT68',...zone.tms.map(x=>x.key)];
assert.equal(new Set(keys).size,46);
const machines=JSON.parse(read('docs/data/items-game.json')).machines;
const idFor=k=>machines.find(m=>m.code===k.replace('tm:CT','TM')).itemId;
function check(file){
 const d=ctx.BB2SaveReader.read(fs.readFileSync(file),new Set(Array.from({length:1100},(_,i)=>i+1)));
 const obtained=keys.filter(k=>ctx.BB2ItemAuto.isCollected(d,k));
 assert.equal(obtained.length,keys.filter(k=>[...d.tmBagIds,...d.extraTmIds].includes(idFor(k))).length);
 const zygarde=[...d.boxMons,...d.partyMons].filter(m=>m.id===1008).map(m=>({key:m.key,ability:m.ability,shiny:m.shiny}));
 return {obtained,zygarde,superRod:d.itemBagIds.includes(447)};
}
const files=process.argv.slice(2);
if(!files.length){console.log('SKIP: pass local save paths to inspect Route 9 TM ownership.');process.exit(0);}
for(const file of files){const r=check(file);console.log(JSON.stringify({file,route9:r.obtained.length,total:keys.length,zygarde:r.zygarde,superRod:r.superRod}));}
