// Integration gate: preserve the reviewed MAIN datasets and existing Team/OBS features.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';import {execFileSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
// Team/OBS fingerprints updated for the i18n update; ROM data hashes remain unchanged.
const expected={
  "docs/data/trainers-verified.json": "f9407675741cb766e6c3d18f0ca0df496616ebcbe8290abf36f78ab8c780a0d1",
  "docs/data/trainers-game.json": "9d9939cb307c978ca506405a019d8a61639f5eed1265d8b21fe2feb4f57d2e03",
  "docs/data/dex-game.json": "1613ad3272ea218d0f536c65046efc65c238889eea20ae17f15b4815987d69b9",
  "docs/data/explore-zones.json": "7c102c9900777bf203d8ce6dde1c0b44f71e7d68174379ef4cbd6e90d7166122",
  "docs/data/items-game.json": "1fc2a42704ea690e3488f41f279e7c7f429320a230f19b3d2012d0a2689b33fe",
  "docs/data/wild-game.json": "6e84aa5f3584e8f2db5e8514f347d6b044133cea6acc9088389aed8b35ac533a",
  "docs/data/special-tutors.json": "bc10d0b2f7d9fcaa94c3be247a680a6da6b11c89d3d106774360d6dbb54aad2e",
  "docs/data/team-names.json": "609b151b16d81ecce9c2365ef7c5888d97d3e7fe416d817b43cb28d64d905f60",
  "docs/i18n/en/dex.json": "bb6eb3e35ff72442f31a3d1658e3192bed88bfbc3d7716fb82838d85488ff306",
  "docs/i18n/fr/dex.json": "b64d87d67178253eaa3f9615f1f3c9280eb801570fbae1533e3e376427069b83",
  "docs/team.js": "377b0a391b3f6734ff1aa98c2e2a24c3d8a82eb92c6252835a409be21896ea51",
  "docs/team.css": "5a4f1029a870f0096841cc011562fb39d66cd477b05af12e64d04a712d50911a",
  "docs/overlay.js": "2f01eded8a59a6f5ab3465be84ec78bb293d8be075bfa21d500e49347885f46a",
  "docs/overlay.html": "ceea631c5eebff080eaf710e387c83a78663faa8b317298ef17cfb5b1b4af883",
  "docs/overlay.css": "b6211e096c1c21566ed0ba0996b63adffe89091b21e626b4265d1351b4ae1054",
  "docs/shiny-hunt.js": "45fc43b62748f3c41efeab7d0a1ec83f79e47d0f16b534cd0e60a79db9553a69",
  "docs/shiny-hunt.css": "2294ba69cc1b994425cdd1a585dc9ac511d45758587ff39eb1b1bef6d812be74",
  "docs/item-auto.js": "2bad4d46d5aac3b3930b5142c7679b25d9b3f08cee9ae86aa542775554053766",
  "docs/carte.js": "69afa48341b5715d37da4ae36045639e7c25b2b1fcd3744442b8e1cc1f09610e",
  "tools/trainer-move-audit-v2.json": "bcf7b794978c6e8f65fbfae431db0f6a42191d95d41abf3057514d704ead2447",
  "tools/post-v6-fix-baseline.json": "d098328cf06169367101f048d9981227929459088107ad5e4313e3d89e8ed7a8",
  "tools/rom-pipeline.mjs": "e33cd97b450f7e8bf2b6182cf40e2998060acac800b31ac654ef6ae9478205ba",
  "tools/validate-trainer-moves-v2.mjs": "a2d0e6d465def98e3c146e191775032a674a2df2cf8f28c536b9ee24f37c210f",
  "tools/validate-post-v6-fix.mjs": "5e71a9d053d26b7b9aadc0012eb30fa6f7b428ea019826ae29d3e31ea0c3e286"
};
for(const [f,digest] of Object.entries(expected))assert.equal(createHash('sha256').update(read(f)).digest('hex'),digest,'Unexpected change to MAIN: '+f);
console.log('OK: '+Object.keys(expected).length+' protected MAIN files unchanged');
const v=JSON.parse(read('docs/data/trainers-verified.json'));const members=Object.values(v.sections).flatMap(s=>s.grids.flatMap(g=>g.members));assert.equal(members.length,4703);assert.equal(members.filter(m=>JSON.stringify(m[6])!==JSON.stringify(m[7])).length,205);
const game=JSON.parse(read('docs/data/trainers-game.json')),ui=JSON.parse(read('docs/data/trainer-presentation.json'));
let weather=0;for(const [id,s] of Object.entries(game.sections)){const p=ui.sections[id].parties;assert.equal(s.parties.length,p.length);for(const [i,t] of s.parties.entries()){const {fieldEffects,...other}=p[i];assert.deepEqual(other,t);if(fieldEffects)weather++;}}assert.equal(weather,23);
// PR10 only fills missing uniform IVs supported by both the ROM extraction and existing audit.
const rawTrainers=new Map(JSON.parse(read('tools/rom-data/trainers.json')).map(t=>[t.id,t]));
let uniform=0;for(const [sec,section] of Object.entries(game.sections))for(const p of section.parties)for(const m of p.members){
 const raw=rawTrainers.get(p.trainerId)?.party[m.slot];
 if(!raw?.ivs&&Number.isInteger(raw?.iv)&&raw.iv>=0&&raw.iv<=31&&Array.isArray(m.ivs)){
  assert.deepEqual(m.ivs,Array(6).fill(raw.iv));
  assert.deepEqual(m.ivs,ui.sections[sec].statGrids[p.articleIndex+':'+p.gridIndex][m.slot].ivs);uniform++;
 }
}assert.equal(uniform,1920);console.log('OK: 1920 scalar IVs checked against ROM and existing audited stats');

for(const [sec,section] of Object.entries(v.sections)){
 const grids=ui.sections[sec].statGrids;assert.equal(Object.keys(grids).length,section.grids.length);
 for(const g of section.grids){const stats=grids[g.article+':'+g.grid];assert.equal(stats.length,g.members.length);for(const [i,m] of stats.entries()){
  assert.equal(m.speciesId,g.members[i][9][1]);assert.equal(m.form,g.members[i][9][2]);assert.equal(m.rawLevel,g.members[i][2]);
  const check=(a,max)=>a===null||(Array.isArray(a)&&a.length===6&&a.every(x=>x===null||(Number.isInteger(x)&&x>=0&&x<=max)));
  assert(check(m.ivs,31)&&check(m.evs,255));
 }}
}
assert.deepEqual(ui.sections.trainers.statGrids['576:0'][0].ivs,[31,31,31,31,31,31]);
assert.deepEqual(ui.sections.trainers.statGrids['576:0'][0].evs,[252,0,0,252,4,0]);
assert.deepEqual(ui.sections.trainers.statGrids['757:0'][0].evs,[4,252,0,0,0,252]);
console.log('OK: 4703 audited stat mappings, A.Z. and Red IV/EV regression tests');
const reader=read('docs/profile-save-reader.js'),profile=read('docs/profile.js');assert(reader.includes("trainerReadRevision:'20261211-celestial1'"));assert(reader.includes('for(const id of [0x3476,210,'));assert(profile.includes("const readerVersion='20261211-celestial1'"));assert(read('docs/explore-zones.js').includes("if(k.startsWith('wild:')||k.startsWith('legend:'))"));
console.log('OK: 4703 audited movesets, 205 corrections, 23 additive weather annotations, Jehan and legendary tracking');
for(const name of ['validate-data.mjs','validate-i18n.mjs','update-assets-v6.mjs','test-save-integration.mjs','test-calc-integration.mjs'])execFileSync(process.execPath,[path.join(root,'tools',name)],{stdio:'inherit'});
// Full local checkout has additional immutable audit inputs omitted from the export.
for(const [name,dep] of [['validate-trainer-moves-v2.mjs','tools/facilities-rom-v53.json'],['validate-post-v6-fix.mjs','tools/items-reference-v55.json']]){
 if(fs.existsSync(path.join(root,dep)))execFileSync(process.execPath,[path.join(root,'tools',name)],{stdio:'inherit'});else console.log('SKIP '+name+': audit export lacks '+dep);
}
console.log('OK: integration gate. Browser and actual SAV/DSV tests remain necessary.');
