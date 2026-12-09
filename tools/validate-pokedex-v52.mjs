// V5.2 integrity and compatibility checks. No external dependencies.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=f=>JSON.parse(fs.readFileSync(path.join(repo,f),'utf8'));
const manifest=read('docs/data/manifest.json');
assert(['refactor52','refactor53','refactor54','refactor55'].includes(manifest.revision),'Unexpected manifest revision');
for(const k of ['dexGame','dexFr','dexEn','englishRuntime']){
 const e=manifest.data[k];assert(e,'Missing '+k);
 const b=fs.readFileSync(path.join(repo,'docs',e.path),'utf8').replace(/\r\n/g,'\n');
 assert.equal(createHash('sha256').update(b).digest('hex'),e.sha256,'Hash '+k);
}
const game=read('docs/data/dex-game.json'),fr=read('docs/i18n/fr/dex.json'),en=read('docs/i18n/en/dex.json');
const oldFr=read('docs/data/pokedex.json'),core=read('docs/i18n/en-core.json'),oldEn=core.dex;
const {dex:unused,...runtime}=core;
assert.deepEqual(read('docs/i18n/en-runtime.json'),runtime,'Non-dex English data changed');
const report=read('tools/pokedex-audit-v52.json'),details=read('tools/rom-dex-details-v52.json');
assert.deepEqual(report.source,game.source);assert.deepEqual(details.source,game.source);
assert.equal(game.source.rom.sha256,'842e8504399baa7b73114fe6d5653d5235f4564ff76d8c04ce0439b61767cc6b','Unexpected ROM; update acceptance tests only after reviewing a new ROM');
assert.equal(game.mons.length,1317);assert.equal(new Set(game.mons.map(x=>x.d)).size,1025);
assert.equal(game.mons.filter(x=>x.k.endsWith('-0')).length,1025);
assert.equal(Object.keys(game.moves).length,919);assert.equal(game.abilities.length,413);
assert.equal(new Set(game.abilities).size,413);
assert.equal(Object.keys(details.entries).length,1317);
assert.equal(game.edges.length,649);
const ctx={};ctx.window=ctx;vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(repo,'docs/js/dex-catalogue.js'),'utf8'),ctx);
const round=x=>JSON.parse(JSON.stringify(x));
const f=round(ctx.BB2DexCatalogue.create(game,fr,fr)),e=round(ctx.BB2DexCatalogue.create(game,en,fr));
for(const [actual,old] of [[f,oldFr],[e,oldEn]]){
 const comparable=round(actual);
 for(const [id,value] of Object.entries(comparable.moves)){
  assert.equal(value.length,7,'Missing priority '+id);
  assert(Number.isInteger(value[6]),'Invalid priority '+id);
  value.pop();
 }
 // Special tutor labels are a reviewed additive extension, never a change to legacy moves.
 const added=Object.keys(comparable.moves).filter(id=>!Object.hasOwn(old.moves,id)).map(Number).sort((a,b)=>a-b);
 assert.deepEqual(added,[307,308,338,434,518,519,520,547,548]);
 for(const id of added)delete comparable.moves[id];
 assert.deepEqual(comparable,old,'Rendered catalogue differs from the accepted FR/EN reference');
}
const overlay={schema:1,pokemon:{'1-0':'Bulbasaur test'},moves:{'33':'Tackle test'},abilities:{'65':{name:'Overgrow test'}}};
const third=round(ctx.BB2DexCatalogue.create(game,en,fr,overlay));
assert.equal(third.mons[0].n,'Bulbasaur test');assert.equal(third.mons[0].frName,'Bulbizarre');
assert.equal(third.mons[1].n,oldEn.mons[1].n);
assert.deepEqual(third.mons[0].s,oldEn.mons[0].s);
assert.equal(third.moves[33][0],'Tackle test');assert.deepEqual(third.moves[33].slice(1),e.moves[33].slice(1));
assert.equal(third.abilities[65][0],'Overgrow test');assert.equal(third.abilities[65][1],e.abilities[65][1]);
assert.deepEqual(third.edges,e.edges);
const candidates=read('tools/i18n-candidates/it.dex.v52.candidate.json');
for(const key of Object.keys(candidates.pokemon))assert(game.mons.some(x=>x.k===key));
for(const key of Object.keys(candidates.moves))assert(Object.hasOwn(en.moves,key));
for(const key of Object.keys(candidates.abilities))assert(Object.hasOwn(en.abilities,key));
const italian=round(ctx.BB2DexCatalogue.create(game,en,fr,candidates));assert.equal(italian.mons.length,1317);
const counts=report.counts;
assert.equal(counts.statsTypesMatched,1317);assert.equal(counts.abilityMatched,1172);assert.equal(counts.learnsetsMatched,1172);assert.equal(counts.eggMatched,1172);
assert.equal(counts.moveNumericsMatched,644);assert.equal(counts.inheritedForms,145);assert.equal(counts.battleAbilityOverrides,128);
assert.equal(counts.tmMatched,678);assert.equal(counts.tmDifferent,494);assert.equal(counts.tmAdded,5049);assert.equal(counts.tmRemoved,0);
assert.deepEqual(report.reviewRequired,[]);
assert.equal(report.simpleLevelEvolutionAudit.matched,343);
assert.equal(report.simpleLevelEvolutionAudit.candidates.length,1);
assert.equal(report.simpleLevelEvolutionAudit.other,305);
assert.equal(Object.keys(details.romEnglishLabels.moves).length,919);
assert.equal(Object.keys(details.romEnglishLabels.abilities).length,413);
assert.equal(report.differences.battleOverrides.length,128);assert.equal(report.differences.tm.length,494);
assert.equal(report.differences.tm.reduce((a,x)=>a+x.added.length,0),5049);
assert(report.differences.tm.every(x=>x.removed.length===0));
for(const mon of game.mons){
 const raw=details.entries[mon.k];assert(raw&&Number.isInteger(raw.personalId));
 assert.deepEqual(raw.inherits,mon.same??null);
 if(!mon.same){
  assert.deepEqual(mon.lv,raw.romLearnset.map(x=>[x.level,x.moveId]));
  assert.deepEqual(mon.egg??[],raw.eggMoves);
 }
}
const registry=read('docs/i18n/languages.json');
for(const lang of registry.languages.filter(x=>x.enabled&&x.catalogue)){
 const labels=read('docs/'+lang.catalogue.path);const localized=round(ctx.BB2DexCatalogue.create(game,en,fr,labels));
 assert.equal(localized.mons.length,1317);assert.deepEqual(localized.mons.map(m=>m.k),e.mons.map(m=>m.k));
 for(const [id,m] of Object.entries(localized.moves))assert.deepEqual(m.slice(1),e.moves[id].slice(1));
}
console.log('OK: V5.2 shared catalogue, 1,317 stable keys, 919 moves, 413 abilities, identical FR/EN legacy rendering, sparse language fallback, 128 battle form overrides, 5,049 deferred TM flags.');
