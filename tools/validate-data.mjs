import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..','docs');
const manifest = JSON.parse(fs.readFileSync(path.join(root,'data/manifest.json'),'utf8'));
const entries = [...Object.entries(manifest.sections), ...Object.entries(manifest.data)];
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
