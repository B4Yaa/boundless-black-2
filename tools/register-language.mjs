// Register a reviewed UI dictionary. New languages are disabled unless --enable is explicit.
// Usage: node tools/register-language.mjs it i18n/it/ui.json Italiano it-IT [--enable]
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const docs=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','docs');
const [id,rel,name,locale,...flags]=process.argv.slice(2);
if(!id||!rel||!name||!locale||!(/^[a-z]{2}(?:-[a-zA-Z0-9]+)*$/).test(id)||['fr','en'].includes(id)||flags.some(f=>f!=='--enable')){
 console.error('Usage: node tools/register-language.mjs <id> <docs-relative UI JSON> <name> <locale> [--enable]');
 process.exit(1);
}
Intl.getCanonicalLocales(locale);
const file=path.resolve(docs,rel);
const relative=path.relative(docs,file).split(path.sep).join('/');
if(!relative.startsWith('i18n/')||!relative.endsWith('.json'))throw Error('UI pack must be inside docs/i18n/');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const record=p=>({path:path.relative(docs,p).split(path.sep).join('/'),sha256:createHash('sha256').update(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n')).digest('hex')});
const pack=read(file);
if(!pack.messages||typeof pack.messages!=='object'||Array.isArray(pack.messages))throw Error('Missing messages object');
const registryFile=path.join(docs,'i18n/languages.json');
const manifestFile=path.join(docs,'data/manifest.json');
const registry=read(registryFile),manifest=read(manifestFile);
const english=read(path.join(docs,registry.languages.find(l=>l.id==='en').ui.path));
for(const [k,v] of Object.entries(pack.messages)){
 if(!Object.hasOwn(english.messages,k)||typeof v!=='string')throw Error('Unknown or invalid message: '+k);
}
const previous=registry.languages.find(l=>l.id===id);
const entry={...previous,id,label:id.toUpperCase(),name,locale,base:'en',enabled:flags.includes('--enable'),ui:record(file)};
if(previous)registry.languages[registry.languages.indexOf(previous)]=entry;
else registry.languages.push(entry);
fs.writeFileSync(registryFile,JSON.stringify(registry,null,2)+'\n');
manifest.data.languages=record(registryFile);
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log(`${id}: ${entry.enabled?'ENABLED — verify all translations before deployment':'registered but disabled'}. Run node tools/validate-architecture.mjs`);
