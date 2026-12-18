// BB2 FR 1.1.0: hidden-item scripts 8009–8039 use alternate map events.
// Icirrus City is header 113 (events 126), not header 292 (events 448).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read = path => readFileSync(new URL('../docs/' + path, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));
const manifest = json('data/manifest.json');
const registry = json(manifest.data.languages.path);
const sources = [
  manifest.data.exploreZones, manifest.data.english, manifest.data.englishCore,
  manifest.data.englishRuntime, ...registry.languages.map(l => l.runtime).filter(Boolean)
];
const auto = {};
runInNewContext(read('item-auto.js'), auto);
const isOrb = key => key.startsWith('item:offrisphere:');
assert(!auto.BB2ItemAuto.keys.some(isOrb));
const remaining = ['item:crabominablite:guide:ea1c5eaaae04','item:max-elixir:flag:1339','item:pp-plus:flag:1323'];
for (const {path} of sources) {
  const data = json(path);
  const zones = data.zones ?? data;
  assert(!zones.some(z => z.items.some(i => isOrb(i.key) || i.icon?.endsWith('/item-0575.png'))), path);
  const city = zones.find(z => z.id === 'flocombe-1');
  assert.deepEqual(city.items.filter(i => !i.optional).map(i => i.key).sort(), remaining, path);
}
for (const live of [false, true]) {
  const save = {live, itemReadRevision:auto.BB2ItemAuto.revision, itemEventFlags:[2832,2841,1339,1323]};
  for (const id of [2832,2841]) assert(!auto.BB2ItemAuto.isCollected(save, 'item:offrisphere:flag:' + id));
  for (const key of remaining.slice(1)) assert(auto.BB2ItemAuto.isCollected(save, key));
}
console.log('OK: Pass Orbs excluded from all zone catalogues and tracking. Three Icirrus City items retained.');
