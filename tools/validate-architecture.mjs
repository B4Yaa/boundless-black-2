import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const docs = path.join(root,'docs');
const html = fs.readFileSync(path.join(docs,'index.html'),'utf8');
assert(!/<style\b/i.test(html), 'Inline style block remains');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
for (const [,attrs,body] of scripts) {
  if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs)) continue; // JSON and JSON-LD (SEO) are data, never executed
  assert(!body.trim(), 'Inline executable script remains');
  assert(/\bsrc\s*=/.test(attrs), 'Script without src');
}
for (const [,ref] of html.matchAll(/(?:src|href)\s*=\s*["']([^"']+\.(?:js|css)(?:\?[^"']*)?)["']/gi)) {
  if (/^(?:https?:|\/\/)/i.test(ref)) continue;
  const target = path.join(docs,ref.split('?')[0]);
  assert(fs.existsSync(target), 'Missing asset: '+ref);
  if (target.endsWith('.js')) execFileSync(process.execPath,['--check',target]);
}
const order = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
const expected = [
  'js/companion-aliases.js','js/companion-search.js','js/language-init.js','js/items-catalogue.js','js/wild-held-items.js','js/tms.js','js/pokedex.js','js/natures.js','js/shiny-rates.js','js/missing.js',
  'js/navigation.js','js/stats.js','js/memory-link.js','js/search-and-layout.js','js/pokemon-locations.js','js/evolution-items.js',
  'item-auto.js','explore-zones.js','carte.js','js/badges.js',
  'profile.js','live-sync-adapter.js','live-sync-client.js','story-guide-loader.js','bb2-ui-extras.js','team.js','shiny-hunt.js','js/calc-navigation.js','js/companion.js','js/companion-plus-labels.js','js/companion-storage.js','js/companion-plus.js','js/core.js','bb2-i18n.js','js/dex-catalogue.js','js/trainer-catalogue.js','js/wild-catalogue.js','data-loader.js','js/footer-credits.js','js/android-release.js'
];
assert.deepEqual(order,expected,'Unexpected boot order');
console.log('OK: external scripts, CSS, boot order, JavaScript syntax');
const context = {URL};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(docs,'js/core.js'),'utf8'),context);
const core = context.BB2Core;
assert.equal(core.escapeHTML('<&">'),'&#60;&#38;&#34;&#62;');
assert.equal(core.lookup({a:'A'},'a'),'A');
assert.equal(core.lookup({a:'A'},'A'),'A');
assert.equal(core.lookup({},'toString'),'toString');
assert.equal(core.lookup({a:''},'a'),'');
let calls=[];
let fail = true;
const store=core.createDataStore(new URL('https://example.test/docs/'),async (url,options)=>{
  calls.push([String(url),options?.cache]);
  if(url.pathname.endsWith('/retry.json') && fail){fail=false;return {ok:false,status:503};}
  return {ok:true,json:async()=>({ok:true}),text:async()=> 'text'};
});
const rec={path:'data/example.json',sha256:'abc'};
const first=store.entry(rec);
assert.equal(store.entry(rec),first,'In-flight request not deduplicated');
await first;
assert.equal(store.entry(rec),first,'Cached request not reused');
assert.equal(calls.length,1);
assert(calls[0][0].endsWith('?v=abc'));
await store.entry({...rec,sha256:'def'});
assert.equal(calls.length,2);
await assert.rejects(store.load('retry.json'),/503/);
await store.load('retry.json');
await store.load('data/manifest.json','json',{fresh:true});
assert.equal(calls.at(-1)[1],'no-store');
console.log('OK: shared HTML escaping, exact translation, hash versioning, cache, failure recovery');
execFileSync(process.execPath,[path.join(root,'tools/validate-data.mjs')],{stdio:'inherit'});
execFileSync(process.execPath,[path.join(root,'tools/validate-i18n.mjs')],{stdio:'inherit'});

// V5.2, V5.3 and V5.5 freeze pre-migration counts and ROM sources.
// Keep them intact for older snapshots. The 1.1.0 overlay has its own tests.
const overlay=JSON.parse(fs.readFileSync(path.join(docs,'data/dex-game.json'),'utf8')).source.stagedOverlay;
if(overlay)assert.equal(overlay.version,'1.1.0','Unreviewed ROM overlay');
const tests=overlay
 ? ['test-v110-integration','test-native-trainers','test-calc-integration','test-machine-sync-parity','test-trainer-sync-parity','test-wild-held-items']
 : ['validate-pokedex-v52','validate-trainers-v53','validate-items-v55'];
for(const name of ['validate-wild-v54',...tests]){
 execFileSync(process.execPath,[path.join(root,'tools',name+'.mjs')],{stdio:'inherit'});
}
