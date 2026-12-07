// Rebuild the static asset fingerprints and startup script preload list.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const docs=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs');
const file=path.join(docs,'index.html');
const current=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(docs,p),'utf8').replace(/\r\n/g,'\n')).digest('hex').slice(0,16);
const fingerprint=text=>text.replace(/((?:src|href)=")([^"?]+\.(?:js|css))(?:\?[^"]*)?(")/g,(all,pre,ref,post)=>{
  if(/^(?:https?:|\/\/|data:)/i.test(ref))return all;
  const target=path.resolve(docs,ref);
  assert(target.startsWith(docs+path.sep)&&fs.existsSync(target),'Missing or unsafe asset '+ref);
  return pre+ref+'?v='+hash(ref)+post;
});
let html=fingerprint(current.replace(/<link rel="preload" as="script" href="[^"]+">\n?/g,''));
// The OBS overlay page (docs/overlay.html) has no preload list, only fingerprints.
const overlayFile=path.join(docs,'overlay.html'),overlay=fs.readFileSync(overlayFile,'utf8').replace(/\r\n/g,'\n'),overlayNext=fingerprint(overlay);
const template=html.match(/<template id="bb2-boot-scripts">([\s\S]*?)<\/template>/);
assert(template,'Missing startup template');
const urls=[...template[1].matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m=>m[1]);
assert.equal(urls.length,new Set(urls).size,'Duplicate startup script');
html=html.replace('</head>',urls.map(url=>`<link rel="preload" as="script" href="${url}">`).join('\n')+'\n</head>');
if(process.argv[2]==='--write'){
  if(current!==html)fs.writeFileSync(file,html);
  if(overlay!==overlayNext)fs.writeFileSync(overlayFile,overlayNext);
  console.log('OK: asset versions/preloads refreshed.');
}else if(process.argv.length===2||process.argv[2]==='--check'){
  assert.equal(current,html,'Stale asset version or preload list. Run node tools/update-assets-v6.mjs --write');
  assert.equal(overlay,overlayNext,'Stale overlay asset version. Run node tools/update-assets-v6.mjs --write');
  console.log(`OK: static asset fingerprints and ${urls.length} ordered startup preloads.`);
}else throw Error('Usage: node tools/update-assets-v6.mjs [--check|--write]');
