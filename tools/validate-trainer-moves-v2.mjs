// Full moveset audit. Optional verified V5.1.2 extraction directory rechecks
// every source record, in addition to the portable repository assertions.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const json=f=>JSON.parse(read(f));
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=f=>sha(read(f));
const c=json('docs/data/trainers-verified.json'), a=json('tools/trainer-move-audit-v2.json'), game=json('docs/data/dex-game.json');
const fr=json('docs/i18n/fr/dex.json'), en=json('docs/i18n/en/dex.json'), manifest=json('docs/data/manifest.json');
const prior=json('docs/data/trainers-game.json'),facility=json('tools/facilities-rom-v53.json').banks;
assert.equal(c.schema,2);assert.deepEqual(a.source,c.source);assert.deepEqual(prior.source,c.source);
assert.equal(c.source.rom.sha256,game.source.rom.sha256);
assert.equal(manifest.data.trainersVerified.sha256,hash('docs/data/trainers-verified.json'));
const eq=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
const valid=(ids)=>Array.isArray(ids)&&ids.length>0&&ids.length<=4&&ids.every(id=>Number.isSafeInteger(id)&&id>0&&game.moves[id]&&(fr.moves[id]&&en.moves[id]||c.extraMoves[id]));
for(const [id,m] of Object.entries(c.extraMoves))assert(m.fr&&m.en&&m.type===game.moves[id][0]);
assert.deepEqual(Object.keys(c.extraMoves).map(Number).sort((a,b)=>a-b),[557,809,813,916]);
let rawTrainers=null,rawFacilities=null;
if(process.argv[2]){
 const dir=path.resolve(process.argv[2]),m=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
 assert.deepEqual(m.rom,c.source.rom);assert.deepEqual(m.files,a.snapshotFiles);
 for(const [f,v] of Object.entries(m.files)){
  const b=fs.readFileSync(path.join(dir,f));assert.equal(b.length,v.bytes,f);assert.equal(sha(b),v.sha256,f);
 }
 rawTrainers=new Map(JSON.parse(fs.readFileSync(path.join(dir,'trainers_unified.json'),'utf8')).map(t=>[t.id,t]));
 rawFacilities=JSON.parse(fs.readFileSync(path.join(dir,'facilities.json'),'utf8'));
 assert.deepEqual(rawFacilities,facility);
}
const expected={trainers:[771,822,3026,899,2936,90,97,162],venues:[441,336,1677,338,1654,23,29,43]};
for(const [sec,s] of Object.entries(c.sections)){
 const [articles,grids,cards,scenarios,explicit,derived,newChanges,guideChanges]=expected[sec];
 const html=read('docs/fragments/'+sec+'.html'), key=(i,g,m)=>`${i}:${g}:${m}`;
 assert.equal(s.articleCount,articles);assert.equal(s.grids.length,grids);
 assert.equal(s.fragmentSha256,hash('docs/fragments/'+sec+'.html'));
 assert.equal(s.translationSha256,hash('docs/i18n/en-'+sec+'.json'));
 assert.equal(s.fragmentSha256,manifest.sections[sec].sha256);
 assert.equal(s.translationSha256,manifest.englishSections[sec].sha256);
 assert.equal([...html.matchAll(/<div class="poke">/g)].length,cards);
 assert.equal([...html.matchAll(/<div class="party-grid"[^>]*>/g)].length,grids);
 const byKey=new Map();
 for(const group of s.grids)group.members.forEach((row,i)=>{
  const k=key(group.article,group.grid,i);assert(!byKey.has(k));byKey.set(k,row);
  assert(row[0]&&row[1]&&Number.isSafeInteger(row[2])&&row[5].length===row[6].length&&valid(row[7]));
  if(row[8]==='level-up-derived')assert.deepEqual(row[6],row[7]);
 });
 assert.equal(byKey.size,cards);
 const proof=new Map();
 const report=a.sections[sec];assert.equal(report.scenarios.length,scenarios);assert.equal(report.cards.length,cards);
 const add=(k,ids,kind,species,form,level,id,slot)=>{
  const row=byKey.get(k);assert(row,'Missing guide slot '+k);assert.deepEqual(ids,row[7],sec+' '+k);
  assert.equal(kind,row[8]);assert.equal(species,row[9][1]);assert.equal(form,row[9][2]);assert.equal(level,row[2]);
  if(id!==null)assert(row[9][0].includes(id));if(row[9][3]!==null)assert.equal(slot,row[9][3]);
  proof.set(k,(proof.get(k)??0)+1);
 };
 for(const sc of report.scenarios){
  assert(sc.slots.length>0);
  if(sc.trainers){
   for(const t of sc.trainers){
    assert.equal(t.members.length,sc.slots.length);
    t.members.forEach((m,i)=>{
     const raw=Buffer.from(m.rawHex,'hex'),off=8+((t.format&2)?2:0);
     assert.equal(raw.readUInt16LE(2),m.rawLevel);assert.equal(raw.readUInt16LE(4),m.species);assert.equal(raw.readUInt16LE(6),m.form);
     if(t.format&1){
      assert.equal(raw.length,off+8);
      assert.deepEqual([0,2,4,6].map(j=>raw.readUInt16LE(off+j)).filter(Boolean),m.moves);
      assert.equal(m.source,'explicit-rom-slots');
     }else assert.equal(m.source,'level-up-derived');
     if(rawTrainers){const original=rawTrainers.get(t.id);assert.equal(original.format,t.format);assert.equal(original.party[i].rawHex,m.rawHex);assert.deepEqual(original.party[i].moveIds,m.moves);}
     add(key(sc.article,sc.grid,sc.slots[i]),m.moves,m.source,m.species,m.form,m.rawLevel,t.id,i);
    });
   }
  }else{
   const {bank,pool,sets}=sc.facility;
   const source=new Map(facility[bank].map(m=>[m.id,m]));
   assert.equal(sets.length,sc.slots.length);
   if(pool!==null){
    const tr=facility[bank.replace('Sets','Trainers')][pool];
    assert.deepEqual(tr.setIds,sets.map(s=>s.id));
    if(bank.startsWith('pwt'))assert(facility[bank.replace('Sets','Aces')][pool].setIds.includes(sets[0].id));
   }
   sets.forEach((m,i)=>{
    const original=source.get(m.id),raw=Buffer.from(m.rawHex,'hex');
    assert.equal(original.recordStatus,'active');assert.equal(original.rawHex,m.rawHex);
    assert.equal(original.species,m.species);assert.equal(original.form,m.form);
    assert.deepEqual([2,4,6,8].map(j=>raw.readUInt16LE(j)).filter(Boolean),m.moves);
    const k=key(sc.article,sc.grid,sc.slots[i]);
    add(k,m.moves,'facility-explicit',m.species,m.form,byKey.get(k)[2],null,i);
   });
  }
 }
 assert.equal(proof.size,cards);
 const old=new Map(prior.sections[sec].parties.flatMap(t=>t.members.filter(m=>['same','different'].includes(m.status)).map(m=>[key(t.articleIndex,t.gridIndex,m.slot),m.moveIds])));
 for(const [k,ids] of old)assert.deepEqual(byKey.get(k)[7],ids,'V5.3 explicit moves changed '+k);
 const checked=new Set();let nc=0,gc=0,d=0;
 for(const v of report.cards){
  const k=key(v.article,v.grid,v.slot),r=byKey.get(k);assert(!checked.has(k));checked.add(k);
  assert.deepEqual(v.previous,old.get(k)??r[6]);assert.deepEqual(v.romMoves,r[7]);
  assert.equal(v.changed,!eq(v.previous,v.romMoves));assert.equal(v.guideChanged,!eq(r[6],r[7]));
  nc+=Number(v.changed);gc+=Number(v.guideChanged);d+=Number(r[8]==='level-up-derived');
 }
 assert.equal(nc,newChanges);assert.equal(gc,guideChanges);assert.equal(d,derived);assert.equal(cards-d,explicit);
 console.log(`OK: ${sec}: ${cards} displayed cards, ${scenarios} scenarios, ${explicit} explicit, ${derived} derived concordant, ${newChanges} additional corrections.`);
}
const geo=c.sections.trainers.grids.find(t=>t.article===567&&t.grid===0).members[0];
assert.deepEqual(geo[7],[247,261,506,412]);assert.equal(geo[9][0][0],1066);
assert.equal(en.moves[261],'Will-O-Wisp');assert.equal(fr.moves[261],'Feu Follet');
const reader=read('docs/profile-save-reader.js'),profile=read('docs/profile.js');
assert(reader.includes('for(const id of [0x3476,210,'));
assert(reader.includes("trainerReadRevision:'20261211-celestial1'"));
const f=profile.slice(profile.indexOf('function isTrainerDefeated(key){'),profile.indexOf('window.bb2Profile='));
const ctx={state:{imported:{trainerEventFlags:{},trainerWinsJohto:[],trainerWinsUnys:[]}},workerQuestFlags:new Map(),storyBadgeFallback:new Map(),gymBadgeFallback:new Map(),bossRules:new Map(),trainerMap:new Map([['trainer:tour-chetiflor:ancien-jehan:1',{id:1081,region:'johto'}]])};
vm.createContext(ctx);vm.runInContext(f,ctx);
const k='trainer:tour-chetiflor:ancien-jehan:1';
assert.equal(ctx.isTrainerDefeated(k),false);
ctx.state.imported.trainerEventFlags[0x3476]=true;
assert.equal(ctx.isTrainerDefeated(k),true);assert.equal(ctx.isTrainerDefeated('unrelated-trainer'),false);
ctx.state.imported.trainerEventFlags[0x3476]=false;ctx.state.imported.trainerWinsJohto=[1081];assert.equal(ctx.isTrainerDefeated(k),true);
console.log('OK: Georgina ROM moves, targeted Jehan scripted flag fallback, standard victory remains supported.');
