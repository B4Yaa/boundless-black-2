// Final release validation, no npm dependencies and no ROM/save required.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url))),docs=path.join(root,'docs');
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const json=f=>JSON.parse(read(f));
const hash=f=>createHash('sha256').update(read(f)).digest('hex');
const commands=['validate-architecture.mjs','validate-rom-pipeline.mjs','validate-translations-v56.mjs','validate-post-v6-fix.mjs','validate-trainer-moves-v2.mjs','update-assets-v6.mjs'];
for(const name of commands)execFileSync(process.execPath,[path.join(root,'tools',name)],{stdio:'inherit'});
const pinned=json('tools/release-v6-baseline.json').sha256;
const approved=json('tools/post-v6-fix-baseline.json');
assert.deepEqual(Object.keys(approved.sha256).sort(),['docs/explore-zones.js','docs/i18n/en/dex.json','docs/i18n/fr/dex.json','docs/profile-save-reader.js','docs/profile.js']);
for(const [f,digest] of Object.entries(pinned)){
 if(Object.hasOwn(approved.sha256,f))assert.equal(approved.original[f],digest,'Original release baseline changed: '+f);
 assert.equal(hash(f),approved.sha256[f]??digest,'Unexpected gameplay/tracking baseline change: '+f);
}
console.log(`OK: ${Object.keys(pinned).length-Object.keys(approved.sha256).length} unchanged baseline files; ${Object.keys(approved.sha256).length} reviewed changes.`);
const obsolete=json('tools/cleanup-v6-files.json');
for(const f of Object.keys(obsolete))assert(!fs.existsSync(path.join(root,f)),`Obsolete file ${f} remains. Run node tools/cleanup-v6.mjs --apply`);
assert.equal(hash('tools/legacy-reference/items-data.json'),obsolete['docs/items-data.json']);
const registry=json('docs/i18n/languages.json');
assert.deepEqual(registry.languages.filter(x=>x.enabled).map(x=>x.id).sort(),['en','fr']);
const manifest=json('docs/data/manifest.json');
const files=['index.html','credits/index.html','docs/index.html',...Object.values(manifest.sections).map(e=>'docs/'+e.path)];
let count=0;const unique=new Set();
for(const f of files){
  const html=read(f);
  const base=f.startsWith('docs/fragments/')?docs:path.dirname(path.join(root,f));
  for(const tag of html.matchAll(/<(?:img|script|link|source)\b[^>]*>/gi)){
    for(const attr of tag[0].matchAll(/\b(src|href)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)){
      if(attr[1].toLowerCase()==='href'&&!/^<link\b/i.test(tag[0]))continue;
      const ref=attr[2]??attr[3];
      if(/^(?:https?:|\/\/|data:|#)/i.test(ref))continue;
      const target=path.resolve(base,decodeURIComponent(ref.split(/[?#]/)[0]));
      assert(target.startsWith(root+path.sep),'Unsafe asset path '+ref);
      assert(fs.existsSync(target)&&fs.statSync(target).isFile(),`Missing asset ${ref} in ${f}`);
      unique.add(target);count++;
    }
  }
  if(!f.startsWith('docs/fragments/'))assert(/<link\b[^>]*rel="icon"/.test(html),'Missing favicon '+f);
}
// The profile's explicit shiny sprite allowlist must not claim nonexistent sprites.
const shiny=JSON.parse(read('docs/profile.js').match(/const shinyAssetKeys=new Set\((\[[^\n]*\])\);/)[1]);
for(const k of shiny)assert(fs.existsSync(path.join(docs,'img/shiny',k+'.png')),'Missing shiny asset '+k);
const game=json('docs/data/dex-game.json');
assert.equal(game.mons.length,1317);
const formKeys=new Set(game.mons.map(x=>x.k));
const missingShiny=[...formKeys].filter(k=>!fs.existsSync(path.join(docs,'img/shiny',k+'.png')));
console.log(`OK: ${count} local static asset references, ${unique.size} unique files; all ${shiny.length} allowlisted shiny sprites present.`);
console.log(`INFO: ${missingShiny.length} catalogue forms without a dedicated shiny asset (existing fallback retained).`);
console.log('OK: FR/EN only, obsolete copies removed, favicon links, all release validators.');
