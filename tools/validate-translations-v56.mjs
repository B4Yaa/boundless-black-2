// V5.6 development validation. No live language activation.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {sources,prepare,validate,compile} from './translation-workspace.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const docs=path.join(root,'docs'),work=path.join(root,'tools/translations-v56');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o,null,2)+'\n');
const s=sources();
assert.deepEqual(s.enabled,['en','fr'],'IT/ES must remain disabled in V5.6');
const it=validate(path.join(work,'it'),s),es=validate(path.join(work,'es'),s);
assert.equal(it.meta.language,'it');assert.equal(es.meta.language,'es');
for(const [g,rows] of Object.entries(it.groups)){
 assert.equal(rows.length,es.groups[g].length);
 assert(rows.every(r=>r.status!=='approved'),'Shipped translations require human review');
 assert(es.groups[g].every(r=>r.status==='missing'),'Spanish is a blank workspace');
}
assert.equal(it.groups.ui.filter(r=>r.targets[0][0]==='messages'&&r.status==='candidate').length,146);
assert.equal(it.groups.dex.filter(r=>r.targets[0][0]==='pokemon'&&r.status==='candidate').length,1105);
assert.equal(it.groups.dex.filter(r=>r.targets[0][0]==='moves'&&r.status==='candidate').length,644);
assert.equal(it.groups.dex.filter(r=>r.targets[0][0]==='abilities'&&r.targets[0][2]==='name'&&r.status==='candidate').length,326);
for(const g of ['section-core','section-trainers','section-venues','section-key-items','section-level-caps','section-natures']){
 assert(it.groups[g].every(r=>r.targets.every(t=>t[1]!=='data-q')),'Search aliases must not be overwritten');
}
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'bb2-v56-'));
try{
 const sample=path.join(tmp,'sample');fs.cpSync(path.join(work,'it'),sample,{recursive:true});
 // Compilation is sparse: only explicitly approved entries, all others fall back.
 const uiFile=path.join(sample,'ui.json'),ui=read(uiFile);
 const confirm=ui.find(r=>r.targets[0].join('/')==='messages/hunt.confirm');assert(confirm);
 confirm.translation='Hai catturato {name} cromatico?';confirm.status='approved';write(uiFile,ui);
 const dexFile=path.join(sample,'dex.json'),dex=read(dexFile);
 const thunder=dex.find(r=>r.targets[0].join('/')==='moves/86');assert(thunder);
 thunder.translation='Tuononda';thunder.status='approved';write(dexFile,dex);
 const coreFile=path.join(sample,'section-core.json'),core=read(coreFile);
 const target=core.find(r=>r.status==='candidate'&&r.kind==='text');assert(target);
 target.status='approved';write(coreFile,core);
 const out=path.join(tmp,'compiled');
 compile(sample,out);
 const pack=read(path.join(out,'pack.json')),registration=read(path.join(out,'registry-entry.json'));
 assert.equal(pack.enabled,false);assert.equal(registration.enabled,false);
 const localizedUi=read(path.join(out,'ui.json')),localizedDex=read(path.join(out,'dex.json'));
 assert.deepEqual(localizedUi.messages,{'hunt.confirm':'Hai catturato {name} cromatico?'});
 assert.deepEqual(localizedDex,{schema:1,moves:{'86':'Tuononda'}});
 const patch=read(path.join(out,'sections/core.json'));
 assert.equal(Object.keys(patch).length,new Set(target.targets.map(t=>t[0])).size);
 for(const [id,field] of target.targets)assert.equal(patch[id][field],target.translation);
 assert.throws(()=>compile(sample,out),/output already exists/);
 assert.throws(()=>prepare('es',path.join(docs,'__v56_test_must_not_exist__')),/outside docs/);
 // Test the actual V4/V5.2 runtime with the compiled sparse pack, not a live registry edit.
 const cfg=read(path.join(docs,'i18n/languages.json'));
 const fake={...registration,enabled:true};
 cfg.languages[cfg.languages.findIndex(l=>l.id==='it')]=fake;
 const context={URL,Intl,navigator:{language:'it-IT'},location:{href:'https://example.test/docs/?lang=it'},
  localStorage:{getItem:()=>null,setItem:()=>{}}};
 context.window=context;vm.createContext(context);
 vm.runInContext(fs.readFileSync(path.join(docs,'bb2-i18n.js'),'utf8'),context);
 vm.runInContext(fs.readFileSync(path.join(docs,'js/dex-catalogue.js'),'utf8'),context);
 const store={entry:async e=>structuredClone(e.path==='registry'?cfg:e.path===fake.ui.path?localizedUi:e.path===fake.sections.core.path?patch:read(path.join(docs,e.path)))};
 await context.BB2_I18N.load(store,{path:'registry'});
 assert.equal(context.BB2_LANG,'it');
 assert.equal(context.BB2_I18N.t('hunt.confirm',{name:'Pikachu'}),'Hai catturato Pikachu cromatico?');
 assert.equal(context.BB2_I18N.t('hunt.history'),'History');
 const runtime=read(path.join(docs,'i18n/en-runtime.json'));
 const patched=await context.BB2_I18N.sectionPatches(store,'core',runtime.patches);
 for(const [id,field] of target.targets)assert.equal(patched[id][field],target.translation);
 const game=read(path.join(docs,'data/dex-game.json')),english=read(path.join(docs,'i18n/en/dex.json')),french=read(path.join(docs,'i18n/fr/dex.json'));
 const before=context.BB2DexCatalogue.create(game,english,french),after=context.BB2DexCatalogue.create(game,english,french,localizedDex);
 assert.equal(after.moves[86][0],'Tuononda');
 assert.equal(JSON.stringify(after.moves[86].slice(1)),JSON.stringify(before.moves[86].slice(1)));
 assert.equal(JSON.stringify(before.mons.map(m=>m.k)),JSON.stringify(after.mons.map(m=>m.k)));
 assert.equal(after.mons.length,1317);
 // Reject unsafe markup, stale references and lost placeholders.
 confirm.translation='Hai catturato il Pokémon?';write(uiFile,ui);
 assert.throws(()=>validate(sample,s),/invalid translation or placeholders/);
 confirm.translation='<img src=x>{name}';write(uiFile,ui);
 assert.throws(()=>validate(sample,s),/invalid translation or placeholders/);
 confirm.translation='Hai catturato {name} cromatico?';confirm.english='Different source';write(uiFile,ui);
 assert.throws(()=>validate(sample,s),/changed source\/targets/);
 confirm.english='Did you catch shiny {name}?';write(uiFile,ui);
 const metaFile=path.join(sample,'workspace.json'),meta=read(metaFile);meta.sourceHash='stale';write(metaFile,meta);
 assert.throws(()=>validate(sample,s),/stale source/);
}finally{fs.rmSync(tmp,{recursive:true,force:true});}
console.log('OK: disabled IT/ES, reviewed-only compile, source fingerprints, exact references, placeholders, HTML rejection, sparse runtime fallback, dex IDs and gameplay data preserved.');
for(const [lang,result] of [['it',it],['es',es]]){
 const totals=Object.values(result.coverage).reduce((a,r)=>({rows:a.rows+r.entries,candidates:a.candidates+r.candidate,targets:a.targets+r.targets,approved:a.approved+r.approved}),{rows:0,candidates:0,targets:0,approved:0});
 console.log(`${lang}: ${totals.rows} review entries, ${totals.targets} target fields, ${totals.candidates} candidates, ${totals.approved} approved.`);
}
