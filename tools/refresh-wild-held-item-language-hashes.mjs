// Refresh only UI language hashes and the language manifest entry.
// Preserve the installed wild-held-item sprites and every other data entry.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const docs=new URL('../docs/',import.meta.url);
const file=p=>new URL(p,docs);
const read=p=>JSON.parse(fs.readFileSync(file(p),'utf8'));
const write=(p,v)=>fs.writeFileSync(file(p),JSON.stringify(v,null,2)+'\n');
const metadata=p=>{const b=Buffer.from(fs.readFileSync(file(p),'utf8').replace(/\r\n/g,'\n'));return {sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length};};
const manifest=read('data/manifest.json'), entry=manifest.data.languages;
assert.equal(entry.path,'i18n/languages.json');
const config=read(entry.path);
for(const id of ['fr','en','it','es']){
 const lang=config.languages.find(l=>l.id===id);
 assert.equal(lang.ui.path,`i18n/${id}/ui.json`);
 const ui=read(lang.ui.path);
 assert(ui.messages['wild_held.note']&&ui.messages['wild_held.reference']);
 Object.assign(lang.ui,metadata(lang.ui.path));
}
write(entry.path,config);
Object.assign(entry,metadata(entry.path));
write('data/manifest.json',manifest);
console.log('OK: four UI hashes and language manifest refreshed; other data entries preserved.');
