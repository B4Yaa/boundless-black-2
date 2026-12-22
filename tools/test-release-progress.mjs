// Run with Node from any directory. No personal saves or emulator required.
import assert from 'node:assert/strict';
import {checkCatalogueLinks} from './check-catalogue-links.mjs';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const file=p=>new URL('../'+p,import.meta.url);
// The published inventory uses Git bytes. A Windows checkout can have
// CRLF even when the indexed text uses LF. Only undo that exact conversion
// for text files. Keep checking working-tree edits, hashes and byte counts.
let converted;
function releaseBytes(p){
 const raw=fs.readFileSync(file(p));
 if(!/\.(?:html|css|js|json)$/.test(p)||!raw.includes('\r\n'))return raw;
 if(!converted){
  const files=execFileSync('git',['ls-files','--eol','-z','--','docs'],{
   cwd:file('.'),encoding:'utf8',maxBuffer:16*1024*1024
  });
  converted=new Set(files.split('\0').filter(line=>/^i\/lf\s+w\/crlf\s/.test(line))
   .map(line=>line.slice(line.indexOf('\t')+1)));
 }
 return converted.has(p)?Buffer.from(raw.toString('utf8').replace(/\r\n/g,'\n')):raw;
}
const read=p=>releaseBytes(p).toString('utf8');
const json=p=>JSON.parse(read(p));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const manifest=json('pwa-assets.json'),entries=new Map(manifest.files.map(e=>[e.path,e]));
assert.equal(sha(JSON.stringify(manifest.files)),manifest.version);
assert.equal(manifest.files.reduce((n,f)=>n+f.bytes,0),manifest.totalBytes);
assert.equal(entries.size,manifest.files.length);
const paths=checkCatalogueLinks(releaseBytes);
const zip='downloads/BB2-LiveSync-Windows.zip';
assert(read('docs/live-sync-client.js').includes(zip+'?v='+sha(releaseBytes('docs/'+zip)).slice(0,16)),'Stale Live Sync download link');
console.log('PASS: catalogue sources, held items, trainers, venues, translations and Live Sync URL.');
const assets=['profile.js','explore-zones.js','js/companion-storage.js','js/companion-plus-labels.js',
 'js/companion-plus.js','js/missing.js','css/missing.css','css/companion-plus.css'];
for(const a of assets)paths.add('docs/'+a);
for(const [p] of entries)if(p.startsWith('docs/')&&p.endsWith('/index.html')&&fs.existsSync(file(p))){
 const html=read(p);
 if(!html.includes('explore-zones.js?v='))continue;
 for(const a of assets)assert(html.includes(a+'?v='+entries.get('docs/'+a).sha256.slice(0,16)),p+' '+a);
 paths.add(p);
}
const languages=json('docs/i18n/languages.json');
for(const p of paths)assert(entries.has(p),'Missing PWA entry '+p);
const fragment=read('docs/fragments/tms.html');
assert.equal(json('docs/data/items-game.json').fragmentHashes.tms,sha(fragment));
const codes=[...fragment.matchAll(/data-code="((?:CT|CS)\d+)"/g)].map(m=>m[1]);
assert.equal(new Set(codes).size,201);
const rain=fragment.split('data-code="CT18"')[1].split('data-code="CT19"')[0];
assert(rain.includes('Parsemille')&&!rain.includes('Puits Ramoloss'));
assert(fragment.split('data-code="CT171"')[1].split('data-code="CT172"')[0].includes('Puits Ramoloss'));
const ctx=vm.createContext({});vm.runInContext(read('docs/item-auto.js'),ctx);
const raw=json('docs/data/explore-zones.json');
const zoneKeys=zones=>zones.map(z=>[z.id,...['trainers','items','tms','legends'].map(k=>z[k].filter(x=>!x.optional).map(x=>x.key).sort())]);
const additions=read('docs/explore-zones.js').split('const zoneTmAdditions=[')[1].split('];')[0];
const goals=new Set([...additions.matchAll(/\['(CT\d+)'/g)].map(m=>'tm:'+m[1]));
for(const z of raw){
 const here=new Set();
 for(const t of [...z.items,...z.tms].filter(x=>!x.optional)){
  assert(!here.has(t.key),t.key);here.add(t.key);goals.add(t.key);
  assert(ctx.BB2ItemAuto.keys.includes(t.key),t.key);
  if(t.key.startsWith('tm:'))assert.equal(codes[t.ref],t.key.slice(3));
 }
}
assert.equal(goals.size,962);
const extraPickups=[...goals].filter(k=>k.startsWith('item:unys-')&&k.includes(':flag:'));
assert.equal(extraPickups.length,38);
for(const file of ['en-core','en']){
 const zones=json('docs/i18n/'+file+'.json').zones;
 assert.deepEqual(zoneKeys(zones),zoneKeys(raw),file);
}
for(const key of extraPickups){
 const [,id,,flag]=key.split(':');
 const data={itemReadRevision:ctx.BB2ItemAuto.revision,itemBagIds:[+id.slice(5)]};
 assert(!ctx.BB2ItemAuto.isCollected(data,key));
 assert(ctx.BB2ItemAuto.isCollected({...data,itemEventFlags:[+flag]},key));
}
for(const [zone,flag] of [['reserve-naturelle-1',1373],['route-3-1',1374]]){
 assert(raw.find(z=>z.id===zone).items.some(t=>t.key==='item:unys-581:flag:'+flag));
}
assert.deepEqual(raw.find(z=>z.id==='puits-ramoloss-1').tms.map(t=>t.key),['tm:CT171']);
for(const {id,runtime} of languages.languages){
 const zones=id==='fr'?raw:json('docs/'+(runtime?.path||'i18n/en-runtime.json')).zones;
 assert.deepEqual(zoneKeys(zones),zoneKeys(raw),id);
 const html=read('docs/'+id+'/tms/index.html');
 for(const code of ['CT18','CT171']){
  const section=html.split('data-machine="'+code+'"')[1].split('</div>')[0];
  assert.equal(section.match(/<li>/g)?.length,1,id+' '+code);
 }
}
console.log('PASS: machine sources, unique item objectives and localized zone keys.');

// Run the actual worker with a populated local cache and a failing network.
const handlers={},scope='https://example.invalid/guide/';
const worker=vm.createContext({URL,Response,Map,Set,
 self:{registration:{scope},addEventListener:(name,fn)=>handlers[name]=fn},
 fetch:()=>assert.fail('Unexpected network request'),
 caches:{open:async name=>({match:async url=>{
  if(name.endsWith(':meta'))return {json:async()=>manifest};
  const p=new URL(url).pathname.slice('/guide/'.length);
  if(paths.has(p))return new Response(releaseBytes(p));
 }})}});
vm.runInContext(read('sw.js'),worker);
for(const p of paths){
 let response;
 handlers.fetch({request:new Request(scope+p+'?pwa=1&v=offline'),respondWith:r=>{response=r;}});
 const body=Buffer.from(await (await response).arrayBuffer());
 assert.equal(sha(body),entries.get(p).sha256,p);
 assert.equal(body.length,entries.get(p).bytes,p);
}
console.log('PASS:',paths.size,'offline pages and assets served from the simulated cache.');

// Simulate the handoff from a partial live snapshot to disk and a trainer change.
const script=read('docs/js/companion-plus.js');
let id='one',keys=['tm:CT01'],caught=[1];
const state=vm.createContext({profile:{syncIdentity:()=>id,syncCaught:()=>caught},
 window:{bb2ExploreProgress:{syncKeys:()=>new Set(keys)}},
 read:()=>[],write:()=>true,dispatchEvent(){},Event:class{}});
vm.runInContext(script.slice(script.indexOf('const historyCache='),script.indexOf("addEventListener('bb2-save-cleared'")),state);
state.observeSync('auto');
keys=['tm:CT119'];state.observeSync('live');state.observeSync('live');
keys.push('tm:CT01','zone:route-39-1');caught.push(25);state.observeSync('auto');
assert.deepEqual(Array.from(state.logFor(id),r=>r.source+' '+r.key),['auto zone:route-39-1','auto dex:25','live tm:CT119']);
id='two';state.observeSync('auto');assert.equal(state.logFor(id).length,0);
state.logChanges(id,'live',Array.from({length:220},(_,i)=>'dex:'+i));
assert.equal(state.logFor(id).length,200);assert.equal(state.logFor('one').length,3);
console.log('PASS: sync log baseline, source, partial live inventory, identity and limit.');
