import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','docs');
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const manifest=read('data/manifest.json'), cfg=read(manifest.data.languages.path);
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n')).digest('hex');
function loadEntry(e){
 assert(e&&typeof e.path==='string'&&e.path.startsWith('i18n/')&&!e.path.includes('..'),'Invalid i18n path');
 assert.equal(hash(e.path),e.sha256,'Language file hash: '+e.path);
 return read(e.path);
}
assert.equal(cfg.schema,1);
assert.equal(new Set(cfg.languages.map(l=>l.id)).size,cfg.languages.length);
assert(cfg.languages.some(l=>l.id===cfg.default&&l.enabled));
const packs=Object.fromEntries(cfg.languages.filter(l=>l.ui).map(l=>[l.id,loadEntry(l.ui)]));
assert(cfg.languages.find(l=>l.id==='fr').enabled&&cfg.languages.find(l=>l.id==='en').enabled);
const keys=Object.keys(packs.fr.messages).sort();
assert.deepEqual(Object.keys(packs.en.messages).sort(),keys);
assert.deepEqual(Object.keys(packs.fr.map).sort(),Object.keys(packs.en.map).sort());
const tokens=s=>[...s.matchAll(/\{([A-Za-z][A-Za-z0-9_]*)\}/g)].map(m=>m[1]).sort();
for(const k of keys){
 assert.equal(typeof packs.fr.messages[k],'string');
 assert(packs.fr.messages[k].trim()&&packs.en.messages[k].trim(),'Empty base message: '+k);
 assert.equal(typeof packs.en.messages[k],'string');
 // The French search template has an agreement token, absent from English by design.
 assert.deepEqual(tokens(packs.fr.messages[k]).filter(t=>!(k==='search.found'&&t==='agreement')),tokens(packs.en.messages[k]),k);
}
for(const lang of cfg.languages){
 assert(['fr','en'].includes(lang.base));
 Intl.getCanonicalLocales(lang.locale);
 if(lang.enabled)assert(packs[lang.id],'Enabled language without UI pack: '+lang.id);
 if(!packs[lang.id]||['fr','en'].includes(lang.id))continue;
 const base=packs[lang.base],pack=packs[lang.id];
 for(const [k,v] of Object.entries(pack.messages||{})){
  assert(Object.hasOwn(base.messages,k)&&typeof v==='string','Invalid key: '+k);
  assert(tokens(v).every(t=>tokens(base.messages[k]).includes(t)||tokens(packs.fr.messages[k]||'').includes(t)),'Unknown placeholder: '+k);
 }
 const missing=keys.filter(k=>!Object.hasOwn(pack.messages||{},k));
 if(['it','es','ja'].includes(lang.id)&&lang.enabled){
  assert.equal(missing.length,0,'Incomplete UI: '+lang.id);
  for(const k of keys){assert(pack.messages[k].trim(),'Empty '+lang.id+' message: '+k);assert.deepEqual(tokens(pack.messages[k]),tokens(base.messages[k]),lang.id+' placeholders: '+k);}
 }
 console.log(`INFO ${lang.id}: ${keys.length-missing.length}/${keys.length} keyed UI messages; fallback for ${missing.length}`);
 for(const [id,e] of Object.entries(lang.sections||{})){
  const source=id==='core'?manifest.data.englishCore:manifest.englishSections[id];
  assert(source,'Unknown section: '+id);
  const original=read(source.path),base=id==='core'?original.patches:original;
  const override=loadEntry(e);
  for(const [slot,fields] of Object.entries(override)){
   assert(Object.hasOwn(base,slot),'Unknown translation slot '+slot);
   for(const [field,value] of Object.entries(fields)){
    assert(Object.hasOwn(base[slot],field)&&typeof value==='string','Invalid translation field '+slot+'/'+field);
   }
  }
 }
}
await import('./validate-i18n-usage.mjs');
// Test registry selection and fallback in an isolated runtime, without changing production files.
const js=fs.readFileSync(path.join(root,'bb2-i18n.js'),'utf8');
async function boot(saved,browser,explicit,registry=cfg,extra={}){
 const storage=new Map(saved?[['bb2-language-v1',saved]]:[]);
 const context={URL,Intl,navigator:{language:browser},location:{href:'https://example.test/docs/'+(explicit?'?lang='+explicit:'')},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}};
 context.window=context;
 vm.createContext(context);vm.runInContext(js,context);
 const store={entry:async e=>e.path==='registry'?structuredClone(registry):structuredClone(extra[e.path]||read(e.path))};
 await context.BB2_I18N.load(store,{path:'registry'});
 return {context,store,storage};
}
assert.equal((await boot(null,'fr-FR')).context.BB2_LANG,'fr');
assert.equal((await boot(null,'it-IT')).context.BB2_LANG,'it');
assert.equal((await boot(null,'es-ES')).context.BB2_LANG,'es');
assert.equal((await boot(null,'ja-JP')).context.BB2_LANG,'ja');
assert.equal((await boot('fr','en-GB','ja')).context.BB2_LANG,'ja');
assert.equal((await boot('fr','en-GB','es')).context.BB2_LANG,'es');
const disabled=structuredClone(cfg);disabled.languages.find(l=>l.id==='es').enabled=false;
assert.equal((await boot('fr','en-GB','es',disabled)).context.BB2_LANG,'fr');
assert.equal((await boot('fr','fr-FR','en')).context.BB2_LANG,'en');
const testCfg=structuredClone(cfg),es=testCfg.languages.find(l=>l.id==='es')||{id:'es',locale:'es-ES',base:'en'};
Object.assign(es,{enabled:true,ui:{path:'synthetic-ui'},sections:{trainers:{path:'synthetic-patch'}}});
if(!testCfg.languages.includes(es))testCfg.languages.push(es);
const {context:c,store}=await boot('es','en-GB',null,testCfg,{
 'synthetic-ui':{messages:{'hunt.history':'Historial de prueba'},ui:{'Mon profil':'Perfil de prueba'},domains:{locations:{'Aspertia City':'Ciudad de prueba'}}},
 'synthetic-patch':{'42':{text:'Texto de prueba'}}
});
assert.equal(c.BB2_LANG,'es');
assert.equal(c.BB2_I18N.locale,'es-ES');
assert(c.BB2_I18N.usesEnglishData);
assert.equal(c.BB2_I18N.t('hunt.history'),'Historial de prueba');
assert.equal(c.BB2_I18N.t('hunt.encounters'),'encounters');
assert(c.BB2_I18N.missing.includes('messages:hunt.encounters'));
assert.equal(c.BB2_I18N.t('hunt.confirm',{name:'Pikachu'}),'Did you catch shiny Pikachu?');
assert.equal(c.BB2_T('Mon profil'),'Perfil de prueba');
assert.equal(c.BB2_I18N.domain('locations','Aspertia City','Pavonnay'),'Ciudad de prueba');
assert.equal((await c.BB2_I18N.sectionPatches(store,'trainers',{'42':{text:'Base',title:'Keep'}}))['42'].text,'Texto de prueba');
await assert.rejects(c.BB2_I18N.sectionPatches(store,'trainers',{}),/Unknown translation slot/);
console.log(`OK: ${keys.length} keyed messages per language, ${Object.keys(packs.fr.map).length} map labels, registry, fallback, placeholders and sparse section overrides.`);
