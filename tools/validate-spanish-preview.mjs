// Verify the V6 preview without marking review candidates approved.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
import {validate} from './translation-workspace.mjs';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),docs=path.join(root,'docs');
const read=p=>JSON.parse(fs.readFileSync(path.join(docs,p),'utf8'));
const es=read('i18n/languages.json').languages.find(l=>l.id==='es');assert(es.enabled);
const entry=e=>{const s=fs.readFileSync(path.join(docs,e.path),'utf8').replace(/\r\n/g,'\n');assert.equal(createHash('sha256').update(s).digest('hex'),e.sha256,e.path);return JSON.parse(s);};
const {groups}=validate(path.join(root,'tools/translations-v56/es'));
const ui=entry(es.ui),dex=entry(es.catalogue),runtime=entry(es.runtime),base=read('i18n/en-runtime.json'),sections=Object.fromEntries(Object.entries(es.sections).map(([k,e])=>[k,entry(e)]));
const get=(o,p)=>p.reduce((v,k)=>v?.[k],o),textFields=new Set(['name','title','place','method','text','condition','detail']);
const zones=Object.fromEntries(runtime.zones.map(z=>[z.id,z]));
function structural(v){if(Array.isArray(v))return v.map(structural);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,typeof x==='string'&&textFields.has(k)?'LOCALIZED':structural(x)]));return v;}
assert.deepEqual(structural(runtime.zones),structural(base.zones),'Zone IDs, keys, refs, quantities and flags must remain identical');
let count=0;
for(const [g,rows] of Object.entries(groups))for(const r of rows)for(const p of r.targets){
 const value=g==='ui'?get(ui,p):g==='dex'?get(dex,p):g==='domains'?get(ui.domains,p):g.startsWith('section-')?get(sections[g.slice(8)],p):g==='review-zones'?get(zones,p):null;
 if(g!=='review-evolution-links')assert(typeof value==='string'&&value.trim(),g+' '+p.join('/'));
 else if(p[1]==='condition')assert(Object.hasOwn(runtime.evoItems,r.translation),r.translation);
 else assert(Object.values(runtime.evoItems).some(a=>a.includes(r.translation)),r.translation);
 count++;
}
assert.equal(count,98698); // V6 baseline, linked forms, companion tools and calculator UI
assert.equal(dex.moves['89'],'Terremoto');assert.equal(ui.messages['items.shiny_charm_name'],'Amuleto Iris');
assert.equal(runtime.zones.length,161);
assert.equal(ui.domains.moves['V-create'],'V de Fuego');
console.log(`OK: ${count} Spanish candidate targets present; all zone IDs, keys, refs and non-text fields preserved; registry fingerprints verified.`);
