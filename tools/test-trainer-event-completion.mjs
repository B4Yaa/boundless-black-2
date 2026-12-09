// Exercise the actual Profile completion rules without changing a save or localStorage.
// Optional argument: a real BB2 .sav/.dsv, used read-only for a diagnostic.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const read=p=>fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const profile=read('profile.js');
const start=profile.indexOf('const trainerMap=new Map('),end=profile.indexOf('window.bb2Profile=',start);
assert(start>=0&&end>start);
assert(profile.includes('isTrainerDefeated:isTrainerCompleted,isItemCollected:'));
const context={state:{imported:null}};vm.createContext(context);
vm.runInContext(profile.slice(start,end)+'\nglobalThis.rules={isTrainerDefeated,isTrainerCompleted,eventTrainerCompletionGroups,trainerMap,bossRules,bellTowerChoiceKeys};',context);
const {isTrainerDefeated:direct,isTrainerCompleted:done,eventTrainerCompletionGroups:groups,trainerMap,bossRules,bellTowerChoiceKeys}=context.rules;
const json=p=>JSON.parse(read(p));
const zones=json('data/explore-zones.json');
const explore=read('explore-zones.js');
const extra=JSON.parse(explore.match(/const extraTrainerRefs=Object\.freeze\((\{[^\n]*\})\);/)[1]);
const allies=new Set(JSON.parse(explore.match(/const allyTrainerRefs=new Set\((\[[^\n]*\])\);/)[1]));
const tracked=new Set([...zones.flatMap(z=>z.trainers.filter(t=>!t.optional&&!allies.has(t.ref)).map(t=>t.key)),...Object.values(extra)]);
const all=[...new Set(groups.flatMap(g=>g.keys))];
assert.equal(all.length,21);assert.equal(groups.length,6);
assert.equal(groups.reduce((n,g)=>n+g.keys.length,0),all.length,'duplicate event target');
for(const g of groups){
 if(g.boss){assert(bossRules.has(g.boss));assert(!all.includes(g.boss),'no chained completion');}
 for(const k of g.keys){assert(tracked.has(k),k);assert(trainerMap.has(k)||bossRules.has(k),k);}
}
const save=(fields={})=>({trainerWinsUnys:[],trainerWinsJohto:[],trainerEventFlags:{},trainerEventVars:{},storyEvents:{},...fields});
const set=fields=>{context.state.imported=fields;};
const added=()=>all.filter(k=>done(k)&&!direct(k)).sort();
const expect=(fields,index)=>{set(save(fields));assert.deepEqual(added(),index===null?[]:[...groups[index].keys].sort());};
assert(all.every(k=>!done(k))); // no imported save
expect({},null);
// Radio Tower: not the first admin, gym badge, or an intermediate event stage.
const trenton='trainer:doc:doublonville:scientifique-trenton:1';
const lysandre='trainer:doc:doublonville:boss-de-la-team-flare-lysandre:1';
const ordinary='trainer:doc:doublonville:fillette-barbara:1';
for(const stage of [0,1,7,21,65535])expect({trainerEventVars:{20856:stage}},null);
expect({trainerEventFlags:{13760:true},johtoBadgeMask:255},null);
for(const stage of [8,9,20]){
 expect({trainerEventVars:{20856:stage}},0);
 assert(done(lysandre));assert(done(trenton));assert(!direct(trenton));assert(!done(ordinary));
}
set(save({trainerWinsJohto:[1223]}));assert(direct(trenton));assert(done(trenton));assert(!done(lysandre));
// Manual completion cannot trigger the event: this API uses only the imported save.
set(save());context.state.manual={[lysandre]:true};assert(!done(trenton));delete context.state.manual;
// Other explicitly scoped event groups and their boundaries.
expect({trainerEventVars:{20749:8}},null);expect({trainerEventVars:{20749:9}},1);
for(const stage of [0,4,8,9,11])expect({trainerEventVars:{20847:stage}},null);
expect({trainerEventVars:{20847:10}},2);
for(const stage of [0,3,4,12])expect({trainerEventVars:{20552:stage}},null);
for(const stage of [5,7,11])expect({trainerEventVars:{20552:stage}},3);
expect({unysBadgeMask:127},null);expect({storyEvents:{opelucid:true}},4);
expect({storyEvents:{colressFinal:true}},null);expect({storyEvents:{ghetsis:true}},5);
// Non-event opponents must remain untouched, even with all event triggers.
set(save({trainerEventVars:{20856:8,20749:9,20847:10,20552:5},storyEvents:{opelucid:true,ghetsis:true}}));
assert.deepEqual(added(),all.slice().sort());
for(const k of [ordinary,'trainer:doc:doublonville:pokemaniac-donald:1','trainer:doc:acajou:skieuse-luna:1','trainer:vestiges-du-reve:scientifique-rika:1','trainer:doc:fregate-plasma-grotte-cyclopeenne:medecin-kiritz:1','trainer:labo-p2:dresseur-pokemon-nikolai:1','trainer:grotte-littorale:team-galaxie-sbire:1','trainer:doc:ailleurs:dresseur-boss-harry:1'])assert(!done(k),k);
for(const k of tracked)if(!all.includes(k))assert.equal(done(k),direct(k),k);
set(null);assert(all.every(k=>!done(k))); // no cross-save persistence of inferred completion
// Bell Tower: either rival or a save-confirmed Ho-Oh capture completes both.
const bell=[...bellTowerChoiceKeys];
const grunt='trainer:tour-carillon:team-rocket-sbire:1';
assert.equal(bell.length,2);
assert.deepEqual(bell.map(k=>trainerMap.get(k).id),[1254,1255]);
assert(bell.every(k=>tracked.has(k)));
for(const fields of [{},{seen:[250]},{caught:[249]},{trainerWinsJohto:[1252,1253]}]){
 set(save(fields));assert(bell.every(k=>!done(k)));
}
for(const fields of [{trainerWinsJohto:[1254]},{trainerWinsJohto:[1255]},{caught:[250]},{present:['250-0']},{confirmed:['250-0']},{shinyForms:['250-0']},{shinyFormsConfirmed:['250-0']},{shinySpecies:[250]},{shinyConfirmed:[250]}]){
 set(save(fields));assert(bell.every(done));assert(!done(grunt));
 for(const k of tracked)if(!bell.includes(k))assert.equal(done(k),direct(k),k);
}
set(save());context.state.manual={'250-0':true};context.state.huntClaims={test:{key:'250-0',status:'pending'}};
assert(bell.every(k=>!done(k)));delete context.state.manual;delete context.state.huntClaims;
set(null);assert(bell.every(k=>!done(k)));
// Exercise the real manual helpers shared by the trainer list and Explore Area.
const manualStart=explore.indexOf('const bellTowerChoiceKeys=new Set('),manualEnd=explore.indexOf('const autoDone=',manualStart);
assert(manualStart>=0&&manualEnd>manualStart);
const mc={progress:{}};vm.createContext(mc);
vm.runInContext(explore.slice(manualStart,manualEnd)+'\nglobalThis.manual={manualDone,setManualDone,bellTowerChoiceKeys};',mc);
assert.deepEqual([...mc.manual.bellTowerChoiceKeys],bell);
const {manualDone,setManualDone}=mc.manual;
for(const k of bell){
 mc.progress={};mc.progress[k]=true;assert(bell.every(manualDone));
 setManualDone(bell.find(x=>x!==k),false);assert(bell.every(x=>!manualDone(x)));
 setManualDone(k,true);assert(bell.every(manualDone));assert(!manualDone(grunt));
 setManualDone(k,false);assert(bell.every(x=>!manualDone(x)));
}
assert(explore.includes('setManualDone(key,value);')&&explore.includes('setManualDone(key,input.checked);'));
console.log('OK: Bell Tower rival choice, Ho-Oh save evidence, no false credit from seen/manual/pending capture, synchronized manual checkboxes.');
// Reproduce the reported 16/17 case using the existing canonical tracking keys.
const radio=[...tracked].filter(k=>k.startsWith('trainer:doc:doublonville:')||k==='trainer:boss:johto:blanche');
assert.equal(radio.length,17);
const wins=radio.map(k=>trainerMap.get(k)?.id).filter(id=>id!==undefined&&id!==1223);
wins.push(1215,1216);
set(save({trainerWinsJohto:wins,trainerEventFlags:{13760:true},trainerEventVars:{20856:8},johtoBadgeMask:4}));
assert.equal(radio.filter(direct).length,16);assert.equal(radio.filter(done).length,17);
console.log('OK: 6 event groups, 21 scoped targets; Radio Tower 16/17 -> 17/17; no unrelated credit, no manual trigger, no cross-save leakage.');
if(process.argv[2]){
 const reader={};vm.createContext(reader);vm.runInContext(read('profile-save-reader.js'),reader);
 reader.bytes=fs.readFileSync(process.argv[2]);
 const result=vm.runInContext('BB2SaveReader.read(Uint8Array.from(bytes),new Set(Array.from({length:2000},(_,i)=>i)))',reader);
 assert(result&&result.trainerEventVars,'Unreadable save');set(result);
 console.log('Save diagnostic: Radio Tower stage '+(result.trainerEventVars[20856]??'unknown')+'; Goldenrod '+radio.filter(direct).length+'/17 direct, '+radio.filter(done).length+'/17 with event credit.');
 console.log('Additional event credits: '+(added().join(', ')||'none'));
 console.log('Bell Tower: Ho-Oh caught='+result.caught.includes(250)+'; '+[grunt,...bell].filter(direct).length+'/3 direct, '+[grunt,...bell].filter(done).length+'/3 with completion credit.');
}
