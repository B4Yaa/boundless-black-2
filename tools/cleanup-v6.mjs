// V6: remove only the known obsolete files, never user-created files.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/\r\n/g,'\n');
const hash=f=>createHash('sha256').update(read(f)).digest('hex');
const plan=JSON.parse(read('tools/cleanup-v6-files.json'));
const apply=process.argv.includes('--apply');
if(process.argv.slice(2).some(x=>x!=='--apply'))throw Error('Usage: node tools/cleanup-v6.mjs [--apply]');
function safeFile(f){
  const target=path.resolve(root,f);
  assert(target.startsWith(root+path.sep),'Path outside repository');
  // Do not traverse symlinks or junctions, including parent folders.
  const rel=path.relative(root,target).split(path.sep);
  let p=root;
  for(const name of rel){
    p=path.join(p,name);
    if(!fs.existsSync(p))return false;
    assert(!fs.lstatSync(p).isSymbolicLink(),'Symlink/junction: '+p);
  }
  assert(fs.lstatSync(target).isFile(),'Not a regular file: '+f);
  assert(path.resolve(fs.realpathSync(target)).startsWith(path.resolve(fs.realpathSync(root))+path.sep),'Resolved path outside repository');
  return true;
}
const present=Object.keys(plan).filter(safeFile);
// Verify every candidate before deleting anything. Modified copies are preserved.
for(const f of present)assert.equal(hash(f),plan[f],'Modified obsolete file; review manually: '+f);
assert.equal(hash('tools/legacy-reference/items-data.json'),plan['docs/items-data.json'],'Missing or changed archived item reference');
for(const [old,current] of [['docs/bb2-en-data.js','docs/i18n/en.json'],['docs/explore-zones-data.js','docs/data/explore-zones.json']]){
  if(present.includes(old)){
    const payload=read(old).slice(read(old).indexOf('=')+1).trim().replace(/;$/,'');
    assert.deepEqual(JSON.parse(payload),JSON.parse(read(current)),'Legacy payload differs: '+old);
  }
}
for(const f of present){
  console.log(apply?'REMOVE':'WOULD REMOVE',f);
  if(apply)fs.unlinkSync(path.join(root,f));
}
if(apply)for(const d of ['BB2-Shiny-Hunt-V2/files','BB2-Shiny-Hunt-V2']){
  const dir=path.join(root,d);
  if(fs.existsSync(dir)&&!fs.lstatSync(dir).isSymbolicLink()&&fs.readdirSync(dir).length===0)fs.rmdirSync(dir);
}
console.log(`${present.length} obsolete files ${apply?'removed':'identified'}; ${Object.keys(plan).length-present.length} already absent.`);
if(!apply)console.log('Dry run. To remove the listed files: node tools/cleanup-v6.mjs --apply');
