// Isolated service-worker regression tests (no browser or external dependencies).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {webcrypto,createHash} from 'node:crypto';
const source=fs.readFileSync(new URL('../sw.js',import.meta.url),'utf8');
const root='https://example.test/boundless-black-2/';
const meta='bb2-pwa-v1:/boundless-black-2/:meta',prefix='bb2-pwa-v1:/boundless-black-2/:pack:';
const version='a'.repeat(64),pointer=root+'__bb2_pwa_active__';
const files={'docs/index.html':'offline home','docs/data/manifest.json':'offline data','docs/calc/index.html':'offline calc','docs/img/test sprite.png':'sprite'};
const records=Object.entries(files).map(([path,data])=>({path,bytes:Buffer.byteLength(data),sha256:createHash('sha256').update(data).digest('hex')}));
const stores=new Map(),events={},clients=new Map([['app',{url:root+'docs/?pwa=1'}],['web',{url:root+'docs/'}]]);
const cacheAPI={async open(name){if(!stores.has(name))stores.set(name,new Map());const map=stores.get(name);return {async match(key){return map.get(String(key))?.clone()},async put(key,r){map.set(String(key),r.clone())}}}};
const metaStore=await cacheAPI.open(meta),pack=await cacheAPI.open(prefix+version);
await metaStore.put(pointer,new Response(JSON.stringify({version,files:records})));
for(const [p,data] of Object.entries(files))await pack.put(new URL(p,root).href,new Response(data));
let network=true,networkCalls=0,netBody='live website';
const context={URL,Response,Request,Map,Set,Uint8Array,crypto:webcrypto,caches:cacheAPI,
 fetch:async()=>{networkCalls++;if(!network)throw Error('offline');return new Response(netBody)},
 self:{registration:{scope:root},clients:{get:async id=>clients.get(id),claim:async()=>{}},skipWaiting:async()=>{},addEventListener:(type,fn)=>events[type]=fn}};
vm.runInNewContext(source,context);
async function request(path,{clientId='app',mode='cors',resultingClientId='',headers={},method='GET'}={}){
 let response;
 events.fetch({request:{url:new URL(path,root).href,method,mode,headers:new Headers(headers)},clientId,resultingClientId,respondWith:r=>response=r});
 return response?await response:undefined;
}
assert.equal(await (await request('docs/?pwa=1',{mode:'navigate',clientId:'',resultingClientId:'newapp'})).text(),'offline home');
assert.equal(await (await request('docs/data/manifest.json?v=123',{clientId:'newapp'})).text(),'offline data');
assert.equal(await (await request('docs/?lang=ja',{clientId:'web',mode:'navigate'})).text(),'live website');
assert.equal(await request('pwa-assets.json'),undefined);
assert.equal(await request('docs/index.html',{headers:{'X-BB2-PWA-Download':'1'}}),undefined);
assert.equal(await request('docs/index.html',{method:'POST'}),undefined);
assert.equal(await request('https://outside.test/a.js'),undefined);
network=false;
assert.equal(await (await request('docs/calc/?pwa=1',{mode:'navigate',clientId:''})).text(),'offline calc');
assert.equal(await (await request('docs/img/test%20sprite.png')).text(),'sprite');
const redirect=await request('docs/calc?pwa=1',{mode:'navigate'});assert.equal(redirect.status,302);assert.equal(redirect.headers.get('location'),root+'docs/calc/?pwa=1');
stores.get(prefix+version).delete(new URL('docs/img/test sprite.png',root).href);
assert.equal((await request('docs/img/test%20sprite.png')).status,503);
network=true;netBody='wrong version';assert.equal((await request('docs/img/test%20sprite.png')).status,503);
netBody='sprite';assert.equal(await (await request('docs/img/test%20sprite.png')).text(),'sprite');
console.log('PASS: cached launch, query versions, normal-web isolation, offline Calc, escaped asset paths, redirects, network bypass, missing-file integrity repair.');
