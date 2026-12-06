import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n')).digest('hex');
const game=read('docs/data/dex-game.json'), fr=read('docs/i18n/fr/dex.json'), en=read('docs/i18n/en/dex.json');
const c=read('docs/data/trainers-game.json'), a=read('tools/trainer-audit-v53.json'), f=read('tools/facilities-rom-v53.json');
const manifest=read('docs/data/manifest.json');
assert.equal(c.schema,1);assert.deepEqual(a.source,c.source);assert.deepEqual(f.source,c.source);
assert.equal(c.source.rom.sha256,game.source.rom.sha256);
assert(['refactor53','refactor54','refactor55'].includes(manifest.revision),'Unexpected manifest revision');
assert.equal(manifest.data.trainersGame.sha256,hash('docs/data/trainers-game.json'));
assert.equal(a.trackingReference.profileSha256,read('tools/release-v6-baseline.json').sha256['docs/profile.js']);
assert.equal(a.trackingReference.zonesSha256,hash('docs/data/explore-zones.json'));
const keys=new Set(game.mons.map(m=>m.k));
const counts={trainers:[771,492,1655,1565,65,59,31],venues:[441,119,419,393,14,20,6]};
for(const [id,s] of Object.entries(c.sections)){
 const [articles,parties,members,explicit,changed,derived,unresolved]=counts[id];
 assert.equal(s.articleCount,articles);assert.equal(s.parties.length,parties);
 assert.equal(s.fragmentSha256,hash('docs/fragments/'+id+'.html'));
 assert.equal(s.translationSha256,hash('docs/i18n/en-'+id+'.json'));
 assert.equal(s.fragmentSha256,manifest.sections[id].sha256);
 assert.equal(s.translationSha256,manifest.englishSections[id].sha256);
 const seen=new Set(),m=s.parties.flatMap(x=>x.members);
 for(const t of s.parties){
  const k=t.articleIndex+':'+t.gridIndex;
  assert(!seen.has(k)&&t.articleIndex>=0&&t.articleIndex<articles&&Number.isInteger(t.trainerId));
  seen.add(k);
  t.members.forEach((v,i)=>{
   assert.equal(v.slot,i);assert(keys.has(v.pokedexKey));
   assert(Number.isInteger(v.rawLevel)&&v.rawLevel>0);
   if(v.guideDifficultyDelta!==null)assert(/^\d+$/.test(v.guideDifficultyDelta));
   if(['same','different'].includes(v.status)){
    assert.equal(v.movesSource,'explicit-rom-slots');
    assert.equal(v.moveSlots.length,4);assert.deepEqual(v.moveSlots.filter(Boolean),v.moveIds);
    assert(v.moveIds.every(n=>game.moves[n]&&fr.moves[n]&&en.moves[n]));
    assert(v.guideMoveIds.every(Number.isSafeInteger));
    assert.equal(JSON.stringify(v.moveIds)===JSON.stringify(v.guideMoveIds),v.status==='same');
   }else assert(['preserved-derived','preserved-unresolved'].includes(v.status));
  });
 }
 assert.equal(m.length,members);assert.equal(m.filter(x=>['same','different'].includes(x.status)).length,explicit);
 assert.equal(m.filter(x=>x.status==='different').length,changed);
 assert.equal(m.filter(x=>x.status==='preserved-derived').length,derived);
 assert.equal(m.filter(x=>x.status==='preserved-unresolved').length,unresolved);
 assert.equal(a.sections[id].changes.length,changed);
 console.log('OK:',id,`${parties} matched parties, ${explicit} explicit movesets, ${changed} changes`);
}
const albert=c.sections.trainers.parties.find(t=>t.trainerId===1002&&t.articleIndex===611);
assert(albert);assert.equal(albert.members[0].pokedexKey,'847-0');
assert.deepEqual(albert.members[0].moveIds,[583,430,492,86]);
assert.deepEqual(albert.members[0].guideMoveIds,[583,430,492,94]);
assert.equal(albert.members[0].rawLevel,82);assert.equal(albert.members[0].guideDifficultyDelta,'4');
assert.equal(fr.moves[86],'Cage Éclair');assert.equal(en.moves[86],'Thunder Wave');
const sets=Object.entries(f.banks).filter(([k])=>k.endsWith('Sets')).flatMap(([,v])=>v);
assert.equal(sets.filter(x=>x.recordStatus==='active').length,5247);
assert.equal(sets.filter(x=>x.recordStatus==='empty-placeholder'&&/^0+$/.test(x.rawHex)).length,888);
assert.equal(sets.length,6135);
assert(Object.values(f.stats).every(x=>!x.missingSetRefs));
console.log('OK: Albert 1002, raw level 82 + difficulty 4; 5,247 active facility sets, 888 empty records; legacy tracking and translations unchanged.');
