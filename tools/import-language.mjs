// Convert a collaborator-style English-keyed dictionary into a REVIEW-ONLY BB2 pack.
// Usage: node tools/import-language.mjs <source.json> <language-id> <output-directory>
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const [sourceFile,lang,outDir]=process.argv.slice(2);
if(!sourceFile||!lang||!outDir||!/^[a-z]{2}(?:-[a-zA-Z0-9]+)*$/.test(lang)){
 console.error('Usage: node tools/import-language.mjs <source.json> <language-id> <output-directory>');
 process.exit(1);
}
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const source=read(sourceFile);
const english=read(path.join(root,'docs/i18n/en/ui.json'));
const englishData=read(path.join(root,'docs/i18n/en-core.json'));
const englishLegacy=englishData.ui;
const domains={};
for(const [k,v] of Object.entries(source)){
 if(!k.startsWith('_')&&!['ui','text','urls','patterns'].includes(k)&&v&&typeof v==='object')domains[k]=v;
}
// No guessing, regex execution, fuzzy name matching or replacement inside HTML.
// Only exact English strings with a unique, nonempty string match are candidates.
const dictionaries=['ui','text'].map(k=>source[k]||{});
function match(text,extra=[]){
 if(typeof text!=='string'||!text.trim()||/[<>{}]/.test(text))return undefined;
 const values=[...new Set([...dictionaries,...extra].flatMap(d=>Object.hasOwn(d,text)&&typeof d[text]==='string'&&d[text].trim()&&!/[<>]/.test(d[text])?[d[text]]:[]))];
 return values.length===1?values[0]:undefined;
}
const pack={messages:{},ui:{},map:{},domains};
const missing={messages:{},ui:{},map:{}};
for(const [kind,dictionary] of [['messages',english.messages],['ui',englishLegacy],['map',english.map]]){
 for(const [key,text] of Object.entries(dictionary)){
  const translated=match(text,kind==='map'?[source.locations||{}]:[]);
  if(translated!==undefined)pack[kind][key]=translated;
  else missing[kind][key]=text;
 }
}
const counts=Object.fromEntries(['messages','ui','map'].map(k=>[k,{matched:Object.keys(pack[k]).length,missing:Object.keys(missing[k]).length}]));
// Join only on exact English labels; preserve our own stable IDs and form keys.
const dex=englishData.dex;
const catalogue={moves:{},abilities:{},pokemon:{}};
const missingCatalogue={moves:{},abilities:{},pokemon:{}};
const baseSpecies=new Set(Array.isArray(source._baseSpecies)?source._baseSpecies:[]);
const str=v=>typeof v==='string'&&v.trim()&&!/[<>]/.test(v);
for(const [id,m] of Object.entries(dex.moves)){
 const name=m[0],value=source.moves?.[name];
 if(str(value))catalogue.moves[id]={name:value};
 else missingCatalogue.moves[id]=name;
}
for(const [id,a] of Object.entries(dex.abilities)){
 const name=a[0],value=source.abilities?.[name];
 if(Array.isArray(value)&&str(value[0])){
  catalogue.abilities[id]={name:value[0]};
  if(str(value[1]))catalogue.abilities[id].description=value[1];
 }else if(str(value))catalogue.abilities[id]={name:value};
 else missingCatalogue.abilities[id]=name;
}
for(const m of dex.mons){
 const name=m.n,value=source.pokemon?.[name];
 if(str(value))catalogue.pokemon[m.k]={name:value};
 else if(baseSpecies.has(name))catalogue.pokemon[m.k]={name};
 else missingCatalogue.pokemon[m.k]=name;
}
const catalogueCounts=Object.fromEntries(Object.keys(catalogue).map(k=>[k,{matched:Object.keys(catalogue[k]).length,missing:Object.keys(missingCatalogue[k]).length}]));
const report={language:lang,source:path.basename(sourceFile),status:'REVIEW REQUIRED — not an enabled language',
 counts,catalogueCounts,missingCatalogue,domainCounts:Object.fromEntries(Object.entries(domains).map(([k,v])=>[k,Object.keys(v).length])),
 notes:['Exact English matches only; review terminology and context before use.',
 'Names, species, moves and other game data are retained as source dictionaries, not applied to the live catalogue.',
 'Patterns and source-specific URLs are not executed or imported into the UI.',
 'The existing numbered HTML translation slots and game-data text require a separate mapping/review.'],
 missing};
fs.mkdirSync(outDir,{recursive:true});
for(const [name,value] of [[`${lang}.ui.candidate.json`,pack],[`${lang}.coverage.json`,report],[`${lang}.catalogue.candidate.json`,catalogue]]){
 fs.writeFileSync(path.join(outDir,name),JSON.stringify(value,null,2)+'\n');
}
console.log(JSON.stringify({language:lang,counts,catalogueCounts,domains:report.domainCounts},null,2));
