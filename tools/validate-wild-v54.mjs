import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>JSON.parse(fs.readFileSync(path.join(root,f),'utf8'));
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n')).digest('hex');
const m=read('docs/data/manifest.json'),c=read('docs/data/wild-game.json'),a=read('tools/wild-audit-v54.json'),raw=read('tools/wild-rom-v54.json'),g=read('docs/data/dex-game.json'),zones=read('docs/data/explore-zones.json'),details=read('tools/rom-dex-details-v52.json');
assert(['refactor54','refactor55'].includes(m.revision));assert.equal(c.schema,1);
assert.deepEqual(a.source,c.source);assert.deepEqual(raw.source,c.source);
assert.equal(c.source.rom.sha256,g.source.rom.sha256);
assert.equal(m.data.wildGame.sha256,hash('docs/data/wild-game.json'));
assert.equal(c.fragmentSha256,hash('docs/fragments/wild.html'));
assert.equal(c.translationSha256,hash('docs/i18n/en-runtime.json'));
assert.equal(c.zonesSha256,hash('docs/data/explore-zones.json'));
assert.equal(c.routes.length,zones.length);assert.equal(c.routes.length,161);
const map=new Map(raw.wildEncounters.map(t=>[t.id,t]));
assert.equal(map.size,219);assert.equal(raw.hiddenGrottos.length,20);assert.equal(raw.zoneHeaders.length,1268);
const pair=new Map(Object.entries(details.entries).map(([k,v])=>[`${v.speciesId}:${v.form}`,k]));
const aliases=new Set([422,423,585,586]);
let methods=0,rows=0,checks=0,changes=0,weightDiffs=0;
const refs=new Set(),seen=new Set();
for(const [i,route] of c.routes.entries()){
 assert.equal(route.index,i);assert.equal(route.nameFr,zones[i].name.normalize('NFC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim());
 for(const method of route.methods){
  methods++;
  assert(method.rows.length&&method.sourceRefs.length);
  for(const [j,row] of method.rows.entries()){
   assert.equal(row.index,j);assert(row.variants.length);
   const id=`${i}:${method.index}:${j}`;assert(!seen.has(id));seen.add(id);
   rows++;
   const [min,max]=row.variants[0].slice(3,5);
   const old=row.levelText.match(/\d+/g).map(Number);
   if(min!==old[0]||max!==old.at(-1))changes++;
   if(row.variants.some(v=>`${v[5]}%`!==row.odds))weightDiffs++;
   for(const v of row.variants){
    const [,species,form,lo,hi,weight]=v;
    assert.equal(pair.get(`${species}:${form}`)??(aliases.has(species)?pair.get(`${species}:0`):null),row.key);
    assert.equal(lo,min);assert.equal(hi,max);assert(lo>=1&&hi<=100&&lo<=hi);
    assert(Number.isInteger(weight)&&weight>=0&&weight<=100);
   }
  }
  for(const source of method.sourceRefs){
   checks++;
   const visible=method.rows.map(row=>row.variants.find(v=>v[0]===source.season)).filter(Boolean);
   assert(visible.length);assert(source.refs.length);
   for(const [id,si,rate] of source.refs){
    refs.add(id);const s=map.get(id)?.seasons[si];assert(s);
    assert.equal(rate,s.rates[method.kind]);
    assert.deepEqual(visible.map(v=>v.slice(1)),s.tables[method.kind].map(r=>[r.species,r.form,r.minLv,r.maxLv,r.weight]));
   }
  }
 }
}
assert.equal(rows,a.counts.matchedRows);assert.equal(methods,a.counts.migratedMethods);
assert.equal(checks,a.counts.matchedMethodSeasons);assert.equal(changes,a.counts.levelChanges);assert.equal(weightDiffs,a.counts.weightDifferences);
assert.equal(refs.size,a.counts.rawTablesReferenced);
assert.equal(a.counts.matchedRows,3390);assert.equal(a.counts.migratedRoutes,161);assert.equal(methods,386);assert.equal(checks,410);assert.equal(refs.size,212);assert.equal(changes,0);
assert.equal(a.counts.unmatchedMethodSeasons,0);assert.equal(a.counts.shortcutVerified,183);assert.equal(a.counts.shortcutUnverified,0);
assert.equal(weightDiffs,276);assert(a.weightDifferences.every(x=>['fish','ripplingFish'].includes(x.kind)));
assert.equal(a.counts.grottoCandidates,18);assert.equal(a.counts.grottoLevelFieldsDifferent,58);
assert.deepEqual(a.unassignedGrottos,[14,15]);
for(const h of a.grottos){assert.equal(h.status,'candidate-only');assert(raw.hiddenGrottos.some(g=>g.id===h.id));assert(h.ranges.every(r=>r.raw.every(v=>v[0]===r.guide[0]&&v[1]===r.guide[1]+1)));}
console.log(`OK: V5.4 ${c.routes.length} routes, ${methods} methods, ${checks} method-season checks, ${rows} rows, ${refs.size}/219 ROM tables, 183 shortcuts verified. Fishing probabilities and grotto ranges retained; 18/20 grotto location candidates.`);
