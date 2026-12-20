// Generate a deterministic public-only offline inventory from the checked-out tree.
import fs from 'node:fs';
import {checkCatalogueLinks} from './check-catalogue-links.mjs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const hash=b=>createHash('sha256').update(b).digest('hex');
const tracked=execFileSync('git',['ls-files','--stage','-z','--','docs','credits','screenshots','android','index.html','preview.png','pwa.webmanifest'],{cwd:root,maxBuffer:64*1024*1024}).toString('utf8').split('\0').filter(Boolean);
const extensions=new Set(['.html','.css','.js','.mjs','.json','.png','.jpg','.jpeg','.gif','.webp','.avif','.svg','.ico','.woff','.woff2','.ttf','.otf','.txt','.csv','.xml','.webmanifest','.wasm','.mp3','.ogg','.wav','.bmp','.apng']);
const android=new Set(['android/index.html','android/app.js','android/platforms.js','android/release.json','android/icon.png']);
// Hash staged Git blobs, not the Windows working tree (autocrlf can change bytes).
const selected=[];
for(const line of tracked){
 const tab=line.indexOf('\t'),[mode,oid,stage]=line.slice(0,tab).split(' '),p=line.slice(tab+1);
 if(stage!=='0')throw Error('Resolve merge conflicts before generating the pack: '+p);
 if(p.startsWith('android/')&&!android.has(p))continue;
 if(p.split('/').some(s=>s.startsWith('.'))||!extensions.has(path.extname(p).toLowerCase()))continue;
 if(/\.(sav|dsv|srm|nds|apk|ipa|zip|rar|p12|pem|key)$/i.test(p))throw Error('Private/binary input '+p);
 if(!['100644','100755'].includes(mode))throw Error('Nonregular input '+p);
 if(/[\\\\?#\0]/.test(p))throw Error('Unsupported asset path: '+p);
 selected.push({p,oid});
}
selected.sort((a,b)=>a.p<b.p?-1:a.p>b.p?1:0);
const entries=[],sources=new Map();
function add(p,b){
 entries.push({path:p,bytes:b.length,sha256:hash(b)});
 if(/^docs\/(data|i18n|fragments)\//.test(p))sources.set(p,b);
}
if(process.argv.includes('--preview')){
 // Local HTTP serves working-tree bytes, which may have CRLF on Windows.
 for(const {p} of selected){add(p,fs.readFileSync(path.join(root,p)));}
}else for(let i=0;i<selected.length;i+=64){
 const group=selected.slice(i,i+64),input=group.map(x=>x.oid+'\n').join('');
 const out=execFileSync('git',['cat-file','--batch'],{cwd:root,input,maxBuffer:256*1024*1024});
 let offset=0;
 for(const {p,oid} of group){
  const lf=out.indexOf(10,offset);assert(lf>=0,'Incomplete blob header');
  const [id,type,size]=out.toString('ascii',offset,lf).split(' ');
  assert(id===oid&&type==='blob'&&/^\d+$/.test(size),'Invalid blob header: '+p);
  const bytes=Number(size),start=lf+1,end=start+bytes;
  assert(end<out.length&&out[end]===10,'Incomplete blob: '+p);
  add(p,out.subarray(start,end));offset=end+1;
 }
 assert.equal(offset,out.length,'Unexpected blob output');
}
for(const p of ['docs/index.html','docs/data/manifest.json','docs/js/pwa.js','docs/js/web-mobile.js','docs/css/web-mobile.css','android/icon.png','pwa.webmanifest'])assert(entries.some(f=>f.path===p),'Missing required offline asset '+p);
assert(entries.length>100,'Incomplete documentation tree');
// Fail before writing anything, including when a dependency was left unstaged.
checkCatalogueLinks(p=>{
 const bytes=sources.get(p);
 assert(bytes,'Missing offline dependency '+p);
 return process.argv.includes('--preview')?bytes.toString('utf8').replace(/\r\n/g,'\n'):bytes;
});
const version=hash(JSON.stringify(entries));
const manifest={schema:1,version,totalBytes:entries.reduce((n,f)=>n+f.bytes,0),files:entries};
const output=path.join(root,'pwa-assets.json'),content=JSON.stringify(manifest)+'\n';
if(process.argv.includes('--check'))assert.equal(fs.readFileSync(output,'utf8').replace(/\r\n/g,'\n'),content,'Stale offline inventory: run node tools/build-pwa-assets.mjs');
else fs.writeFileSync(output,content);
console.log('PWA snapshot '+version.slice(0,12)+': '+entries.length+' public files, '+(manifest.totalBytes/1048576).toFixed(1)+' MiB.');
