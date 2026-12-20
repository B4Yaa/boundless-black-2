import fs from 'node:fs';
import {checkCatalogueLinks} from './check-catalogue-links.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..','docs');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'data/manifest.json'),'utf8'));
const entries = [...Object.entries(manifest.sections), ...Object.entries(manifest.data), ...Object.entries(manifest.englishSections||{})];
for (const [key,entry] of entries) {
  const bytes = fs.readFileSync(path.join(root,entry.path));
  const hash = createHash('sha256').update(bytes.toString('utf8').replace(/\r\n/g, '\n'), 'utf8').digest('hex');
  if (hash !== entry.sha256) throw new Error('Changed data: '+key+' ('+entry.path+')');
  console.log('OK', key, bytes.length, 'bytes');
}
const dex = JSON.parse(fs.readFileSync(path.join(root,manifest.data.pokedex.path),'utf8'));
const zones = JSON.parse(fs.readFileSync(path.join(root,manifest.data.exploreZones.path),'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(root,manifest.data.english.path),'utf8'));
if (dex.mons.length !== 1317 || en.dex.mons.length !== 1317 || zones.length !== 161) throw new Error('Catalogue size changed');
console.log('OK: 1317 Pokédex entries per language, 161 zones, '+en.patches.length+' translation slots.');

if (manifest.englishSections) {
  const assert = (await import('node:assert/strict')).default;
  const read = e => JSON.parse(fs.readFileSync(path.join(root,e.path),'utf8'));
  const core = read(manifest.data.englishCore);
  const patches = {...core.patches};
  for (const id of manifest.lazySections) {
    assert(manifest.sections[id] && manifest.englishSections[id], 'Missing section: '+id);
    for (const [k,v] of Object.entries(read(manifest.englishSections[id]))) {
      assert(!Object.hasOwn(patches,k), 'Duplicate translation slot '+k);
      patches[k]=v;
    }
  }
  assert.equal(Object.keys(patches).length,en.patches.length);
  for (let i=0;i<en.patches.length;i++) assert.deepEqual(patches[i],en.patches[i],'Translation slot '+i);
  const {patches:corePatches,...coreData}=core, {patches:allPatches,...enData}=en;
  assert.deepEqual(coreData,enData);
  const idsFor = html => [...html.matchAll(/data-bb2-i18n="(\d+)"/g)].map(m=>m[1]);
  const checkSlots = (ids, available) => ids.forEach(k=>assert(Object.hasOwn(available,k), 'Missing translation slot '+k));
  checkSlots(idsFor(fs.readFileSync(path.join(root,'index.html'),'utf8')),corePatches);
  for(const [id,entry] of Object.entries(manifest.sections)){
    const sectionPatches=manifest.englishSections[id]?read(manifest.englishSections[id]):{};
    checkSlots(idsFor(fs.readFileSync(path.join(root,entry.path),'utf8')),{...corePatches,...sectionPatches});
  }
  console.log('OK: all original English translation slots preserved and available in the correct sections.');
}

checkCatalogueLinks(p=>fs.readFileSync(path.join(root,'..',p),'utf8').replace(/\r\n/g,'\n'));
