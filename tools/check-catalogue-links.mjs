// The manifest can be internally consistent while the catalogues still point to
// a previous release. Run the same checks on working files and staged PWA blobs.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export function checkCatalogueLinks(read) {
 const json=p=>JSON.parse(read('docs/'+p));
 const {sections,data,englishSections}=json('data/manifest.json');
 const registry=json(data.languages.path);
 const entries=[...Object.values(sections),...Object.values(data),...Object.values(englishSections)];
 for(const l of registry.languages)entries.push(l.ui,l.catalogue,l.runtime,...Object.values(l.sections||{}));
 const paths=new Set(['docs/data/manifest.json']);
 for(const e of entries.filter(Boolean)){
  const p='docs/'+e.path;
  const bytes=read(p);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),e.sha256,'Manifest hash: '+p);
  if(e.bytes!=null)assert.equal(Buffer.byteLength(bytes),e.bytes,'Manifest size: '+p);
  paths.add(p);
 }
 const get=k=>json(data[k].path);
 const game=get('dexGame'),rom=game.source.rom.sha256;
 const wild=get('wildGame'),held=get('wildHeldItems');
 assert.equal(wild.source.rom.sha256,rom,'Wild ROM');
 assert.equal(wild.fragmentSha256,sections.wild.sha256,'wild-game → wild.html');
 assert.equal(wild.translationSha256,data.englishRuntime.sha256,'wild-game → en-runtime.json');
 assert.equal(wild.zonesSha256,data.exploreZones.sha256,'wild-game → explore-zones.json');
 assert.equal(held.source.rom,rom,'Held items ROM');
 assert.equal(held.source.wildSha256,data.wildGame.sha256,'wild-held-items → wild-game.json');
 assert.equal(get('specialTutors').rom,rom,'Special tutors ROM');
 for(const k of ['trainersGame','trainersVerified','itemsGame']){
  const catalogue=get(k);
  assert.equal(catalogue.source.rom.sha256,rom,k+' ROM');
  assert.deepEqual(catalogue.source.stagedOverlay,game.source.stagedOverlay,k+' ROM overlay');
  if(k==='itemsGame'){
   for(const id of ['tms','key-items'])assert.equal(catalogue.fragmentHashes[id],sections[id].sha256,k+' → '+id);
  }else for(const id of ['trainers','venues']){
   const s=catalogue.sections[id];
   assert.equal(s.fragmentSha256,sections[id].sha256,k+' → '+id+'.html');
   assert.equal(s.translationSha256,englishSections[id].sha256,k+' → en-'+id+'.json');
  }
 }
 return paths;
}
