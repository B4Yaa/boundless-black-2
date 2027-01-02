// Regression checks for the English 1.1.1 comparison, across the published locales.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';

const read = p => fs.readFileSync(new URL('../docs/'+p,import.meta.url),'utf8');
const json = p => JSON.parse(read(p));
const manifest = json('data/manifest.json');
assert.equal(manifest.gameVersion,'1.1.1');
const wild = json('data/wild-game.json');
assert.equal(wild.source.stagedOverlay.sha256,'b6fc6b8919c280e16e68a9ad6d8244716f3c1dcd55ff1df4e58cc62b0ced191d');
const route = wild.routes.find(r=>r.nameFr==='Route 31');
assert.equal(json('data/explore-zones.json')[route.index].id,'route-31-1');
assert.deepEqual(route.methods.map(m=>m.kind),['grass','surf','fish']);
assert.equal(route.methods[0].rows.length,12);
// The 6.3.0 extractor assigns Surf weights to fishing too. Check the actual
// overlay 36 tables at 0x50b34 (Surf) and 0x50b48 (fishing) instead.
for(const [i,ids,odds] of [[1,[186,272,284,134,740],[60,30,5,4,1]],[2,[618,550,419,195,130],[40,40,15,4,1]]]){
 const m=route.methods[i];
 assert.deepEqual(m.sourceRefs,[{season:null,refs:[[150,0,i===1?10:50]]}]);
 assert.deepEqual(m.rows.map(r=>r.key),ids.map(id=>id+'-0'));
 assert.deepEqual(m.rows.map(r=>r.odds),odds.map(n=>n+'%'));
 assert.deepEqual(m.rows.map(r=>r.variants),ids.map((id,j)=>[[null,id,0,79,81,odds[j]]]));
}
assert.deepEqual(json('data/dex-game.json').moves[606],[0,0,0,101,40,0]);
for(const lang of json('i18n/languages.json').languages.filter(l=>l.enabled)){
 const id=lang.id,labels=json('i18n/'+id+'/dex.json');
 const msgs=json(lang.ui.path).messages;
 assert(msgs['update111.moves'].includes(labels.moves[606]));
 assert(msgs['update111.gift'].includes(labels.pokemon['385-0']));
 const trainers=json(lang.sections?.trainers?.path||'i18n/en-trainers.json');
 for(const k of [11550,29051])assert.notEqual(trainers[k].text,trainers[k+1].text);
 const section=read(id+'/index.html').match(/<section data-seo-zone="route-31-1".*?<\/section>/)[0];
 assert.equal((section.match(/data-seo-encounter=/g)||[]).length,22);
}
const zip=fs.readFileSync(new URL('../docs/downloads/BB2-LiveSync-Windows.zip',import.meta.url));
const version=createHash('sha256').update(zip).digest('hex').slice(0,16);
assert(read('live-sync-client.js').includes('BB2-LiveSync-Windows.zip?v='+version));
console.log('PASS: Route 31, move 606, New Year gift, trainer titles, five localized indexes and Windows download.');
