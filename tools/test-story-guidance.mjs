// Run with Node, optionally followed by paths to local .sav or .dsv files.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const ctx=vm.createContext({window:{},Uint8Array,DataView,ArrayBuffer,TextDecoder,console});
for(const name of ['browser','view']){
 const path=new URL('../docs/story-guide-'+name+'.js',import.meta.url);
 vm.runInContext(fs.readFileSync(path,'utf8'),ctx);
}
const {BB2StoryGuide:api,BB2StoryView:view}=ctx.window;
const byId=new Map(api.catalogue.map(r=>[r.id,r]));
assert.equal(byId.size,api.catalogue.length);
const locales=Object.keys(view.labels);
const norm=s=>s.normalize('NFKC').trim().replace(/\s+/gu,' ').toLowerCase();
for(const lang of locales){
 const tr=view.translator(api,lang);
 const titles=new Map(),tips=new Map();
 for(const raw of api.catalogue){
  const r=tr.row(raw);
  for(const [field,seen] of [['objective',titles],['guidance',tips]]){
   const key=norm(r[field]);
   assert.ok(key,lang+' empty '+field+' for '+raw.id);
   assert.ok(!seen.has(key),lang+' repeated '+field+' for '+seen.get(key)+' and '+raw.id);
   seen.set(key,raw.id);
  }
  const o=tr.option({id:raw.id,objective:raw.objective,location:raw.navigation.location,guidance:api.guidance(raw)});
  assert.equal(o.guidance,r.guidance,lang+' next action '+raw.id);
  assert.equal(o.objective,r.objective,lang+' next title '+raw.id);
 }
}
const fr=view.translator(api,'fr');
const hint=id=>fr.row(byId.get(id)).guidance;
assert.match(hint('johto-phare-3'),/treuil/i);
assert.doesNotMatch(hint('johto-phare-3'),/Potionsecret/i);
assert.doesNotMatch(hint('johto-phare-4'),/treuil/i);
assert.match(hint('johto-phare-4'),/Sac/);
assert.match(hint('johto-rosalia-7'),/Badge Brume/);
const raw=byId.get('johto-ebenelle-2');
const extra=' Si un second Sbire Rocket te bloque dans l’Antre, bats-le avant d’entrer dans le Sanctuaire.';
assert.equal(fr.option({id:raw.id,objective:raw.objective,guidance:api.guidance(raw)+extra}).guidance,hint(raw.id)+extra);
const studio={id:'virbank-plasma',objective:'Retourne au régisseur du studio du Pokéwood et termine ton premier film.',guidance:'Reviens au studio.'};
assert.equal(fr.option(studio).guidance,studio.guidance);
const groups=new Set(api.catalogue.filter(r=>r.guideRole!=='alternative').map(r=>r.displayGroup));
for(const file of process.argv.slice(2)){
 const data=fs.readFileSync(file),before=Buffer.from(data);
 const result=api.inspectBytes(data);
 assert.notEqual(result.unovaMask,null);
 assert.equal(result.groups.length,groups.size);
 assert.deepEqual(new Set(result.groups.map(g=>g.id)),groups);
 for(const lang of locales){
  const tr=view.translator(api,lang);
  for(const opt of result.options)assert.equal(tr.option(opt).id,opt.id);
 }
 assert.deepEqual(data,before);
 console.log('Save OK',result.group,result.options.map(o=>o.id),result.groups.filter(g=>g.state===true).length,'complete');
}
console.log('OK',api.catalogue.length,'steps,',groups.size,'cards,',locales.join(', '));
