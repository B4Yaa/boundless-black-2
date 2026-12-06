// Post-V6 special tutors and zone tracking regression checks.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const c=read('docs/data/special-tutors.json'),game=read('docs/data/dex-game.json');
const fr=read('docs/i18n/fr/dex.json'),en=read('docs/i18n/en/dex.json');
const r=read('tools/items-reference-v55.json');
const original=read('docs/data/items-game.json');
assert.equal(c.schema,1);
assert.equal(c.rom,game.source.rom.sha256);
const keys=new Map(game.mons.map(m=>[m.k,m]));
const ids=new Set(original.groups.flatMap(g=>g.moves.map(m=>m.moveId)));
assert.equal(ids.size,60);
assert.deepEqual(c.moves.map(m=>m.moveId),r.collaborator.specialTutors.map(m=>m[2]));
const expectedCounts=[2,120,1,17,53,16,52,18,54];
for(const [i,m] of c.moves.entries()){
 assert(!ids.has(m.moveId));ids.add(m.moveId);
 assert(game.moves[m.moveId]&&fr.moves[m.moveId]&&en.moves[m.moveId]);
 assert.equal(m.compatibleKeys.length,expectedCounts[i]);
 const set=new Set(m.compatibleKeys);
 assert.equal(set.size,m.compatibleKeys.length);
 for(const key of set){
  assert(keys.has(key));
  const inherited=keys.get(key).same;
  if(inherited)assert(set.has(inherited));
 }
 for(const mon of keys.values())if(mon.same&&set.has(mon.same))assert(set.has(mon.k));
}
assert.equal(ids.size,69);
assert.equal(c.moves.reduce((n,m)=>n+m.compatibleKeys.length,0),333);
const zone=fs.readFileSync(path.join(root,'docs/explore-zones.js'),'utf8');
assert(zone.includes("if(k.startsWith('wild:')||k.startsWith('legend:'))"));
const pokedex=fs.readFileSync(path.join(root,'docs/js/pokedex.js'),'utf8');
assert(pokedex.includes('if(m.egg&&m.egg.length)left+='));
console.log('OK: 69 tutors (60 ROM shard + 9 guide special), 333 guide compatibility keys, inherited forms consistent, zone legend and egg layout hooks.');
