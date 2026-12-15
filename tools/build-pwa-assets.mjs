// Generate a deterministic public-only offline inventory from the checked-out tree.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hash=b=>createHash('sha256').update(b).digest('hex');
const tracked=execFileSync('git',['ls-files','-z','--','docs','credits','screenshots','android','index.html','preview.png','pwa.webmanifest'],{cwd:root,maxBuffer:64*1024*1024}).toString('utf8').split('\0').filter(Boolean);
const extensions=new Set(['.html','.css','.js','.mjs','.json','.png','.jpg','.jpeg','.gif','.webp','.avif','.svg','.ico','.woff','.woff2','.ttf','.otf','.txt','.csv','.xml','.webmanifest','.wasm','.mp3','.ogg','.wav','.bmp','.apng']);
const android=new Set(['android/index.html','android/app.js','android/platforms.js','android/release.json','android/icon.png']);
const entries=[];
for(const p of [...new Set(tracked)].sort()){
 if(p.startsWith('android/')&&!android.has(p))continue;
 if(p.split('/').some(s=>s.startsWith('.'))||!extensions.has(path.extname(p).toLowerCase()))continue;
 if(/\.(sav|dsv|srm|nds|apk|ipa|zip|rar|p12|pem|key)$/i.test(p))throw Error('Private/binary input '+p);
 const full=path.join(root,p);if(!fs.lstatSync(full).isFile())throw Error('Nonregular input '+p);
 const b=fs.readFileSync(full);
 entries.push({path:p,bytes:b.length,sha256:hash(b)});
}
for(const p of ['docs/index.html','docs/data/manifest.json','docs/js/pwa.js','docs/js/web-mobile.js','docs/css/web-mobile.css','android/icon.png','pwa.webmanifest'])assert(entries.some(f=>f.path===p),'Missing required offline asset '+p);
assert(entries.length>100,'Incomplete documentation tree');
const version=hash(JSON.stringify(entries));
const manifest={schema:1,version,totalBytes:entries.reduce((n,f)=>n+f.bytes,0),files:entries};
const output=path.join(root,'pwa-assets.json'),content=JSON.stringify(manifest)+'\n';
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(output,'utf8'),content,'Stale offline inventory: run node tools/build-pwa-assets.mjs');
else fs.writeFileSync(output,content);
console.log('PWA snapshot '+version.slice(0,12)+': '+entries.length+' public files, '+(manifest.totalBytes/1048576).toFixed(1)+' MiB.');
