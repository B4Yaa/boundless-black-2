// V5.6: offline translation workspaces. Never enables languages or writes to docs/.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const docs=path.join(root,'docs');
const own=(o,k)=>o!=null&&Object.hasOwn(o,k);
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=s=>createHash('sha256').update(s).digest('hex');
const digest=p=>hash(fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n'));
const write=(p,o)=>fs.writeFileSync(p,JSON.stringify(o,null,2)+'\n');
const dict=()=>Object.create(null);
const key=p=>JSON.stringify(p);
const tokens=s=>[...s.matchAll(/\{[A-Za-z][A-Za-z0-9_]*\}/g)].map(m=>m[0]).sort();
const safeText=(s,source)=>typeof s==='string'&&s.trim().length>0&&!/[<>\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(s)&&key(tokens(s))===key(tokens(source));
const langOK=l=>typeof l==='string'&&/^[a-z]{2}(?:-[a-zA-Z0-9]+)*$/.test(l)&&!['fr','en'].includes(l);
function entry(e){
 assert(e&&typeof e.path==='string'&&!e.path.includes('..'),'invalid source entry');
 const p=path.join(docs,e.path);assert.equal(digest(p),e.sha256,'source changed: '+e.path);
 return read(p);
}
export function sources(){
 const manifest=read(path.join(docs,'data/manifest.json')),registry=entry(manifest.data.languages);
 const en=entry(registry.languages.find(l=>l.id==='en').ui),fr=entry(registry.languages.find(l=>l.id==='fr').ui);
 const dex=entry(manifest.data.dexEn),dexFr=entry(manifest.data.dexFr);
 const legacy=entry(manifest.data.englishRuntime);
 const groups=dict();
 const add=(g,target,english,french,kind,grouped=false)=>{
  if(typeof english!=='string'||!english.trim())return;
  const rows=groups[g]??=new Map();
  const id=grouped?hash(key([kind,english])).slice(0,24):key(target);
  let row=rows.get(id);
  if(!row){row={id,english,kind,targets:[]};if(typeof french==='string')row.french=french;rows.set(id,row);}
  assert.equal(row.english,english,'group collision');
  row.targets.push(target);
 };
 for(const [k,v] of Object.entries(en.messages))add('ui',['messages',k],v,fr.messages[k],'message');
 for(const [k,v] of Object.entries(en.map))add('ui',['map',k],v,k,'map');
 for(const [k,v] of Object.entries(legacy.ui))add('ui',['ui',k],v,k,'legacy');
 for(const [k,v] of Object.entries(dex)){
  if(k==='schema')continue;
  for(const [id,value] of Object.entries(v)){
   if(k==='abilities'){
    add('dex',[k,id,'name'],value[0],dexFr[k][id][0],'ability');
    add('dex',[k,id,'description'],value[1],dexFr[k][id][1],'ability-description');
   }else add('dex',[k,id],value,dexFr[k][id],k);
  }
 }
 const allSections={core:legacy.patches};
 for(const [g,e] of Object.entries(manifest.englishSections))allSections[g]=entry(e);
 let excludedSearch=0,empty=0;
 for(const [section,patches] of Object.entries(allSections)){
  for(const [id,fields] of Object.entries(patches)){
   for(const [field,value] of Object.entries(fields)){
    if(field==='data-q'){excludedSearch++;continue;}
    assert(['text','tail','alt','title','placeholder','aria-label'].includes(field),'unclassified patch field: '+field);
    if(!value.trim()){empty++;continue;}
    add('section-'+section,[id,field],value,null,field,true);
   }
  }
 }
 // The runtime has not yet been generalized for localized zone data / evolution aliases.
 // Export a review-only inventory; no path here can write a tracking key, ID or reference.
 const textFields=new Set(['name','title','place','method','text','condition','detail']);
 function walkZone(o,p=[]){
  if(Array.isArray(o)){o.forEach((v,i)=>walkZone(v,[...p,String(i)]));return;}
  if(!o||typeof o!=='object')return;
  for(const [k,v] of Object.entries(o)){
   const target=[...p,k];
   if(typeof v==='string'&&textFields.has(k))add('review-zones',target,v,null,k,true);
   else if(v&&typeof v==='object')walkZone(v,target);
  }
 }
 for(const zone of legacy.zones)walkZone(zone,[zone.id]);
 for(const [condition,items] of Object.entries(legacy.evoItems)){
  add('review-evolution-links',[condition,'condition'],condition,null,'condition');
  items.forEach((name,i)=>add('review-evolution-links',[condition,'items',String(i)],name,null,'item'));
 }
 // Actual map names and shard city labels used by the current domain() API.
 const mapCode=fs.readFileSync(path.join(docs,'carte.js'),'utf8');
 const raw=mapCode.match(/const PLACES=(\[[^\n]*\]);/);
 assert(raw,'map source format changed');
 for(const place of JSON.parse(raw[1]))add('domains',['locations',place.en],place.en,place.fr,'location');
 for(const city of ['White Treehollow',...Object.entries(en.messages).filter(([k])=>k.startsWith('tutors.location.')).map(([,v])=>v)])
  if(!groups.domains.has(key(['locations',city])))add('domains',['locations',city],city,null,'location');
 for(const color of ['red','blue','yellow','green'])add('domains',['colors',color],color,null,'color');
 const lists=Object.fromEntries(Object.entries(groups).map(([g,rows])=>[g,[...rows.values()]]));
 const sourceHash=hash(JSON.stringify(lists));
 const enabled=registry.languages.filter(l=>l.enabled).map(l=>l.id).sort();
 return {lists,sourceHash,excludedSearch,empty,enabled,dex,registry};
}
function suggestion(row,g,src,draft,dex,lang){
 if(!src&&!draft)return null;
 const e=row.english,[a,b,c]=row.targets[0];
 function result(value,origin){
  return safeText(value,e)?{translation:value,status:'candidate',origin:lang==='it'?origin:origin.replace('Low Priority','Supplied dictionary')}:null;
 }
 if(g==='ui'&&a==='messages'&&draft?.[b]?.en===e)return result(draft[b].it,'V5.6 UI draft — review required');
 if(g==='dex'){
  if(a==='pokemon'){
   const v=src?.pokemon?.[e]??(src?._baseSpecies?.includes(e)?e:undefined);
   return result(v,'Low Priority — exact Pokémon name');
  }
  if(a==='moves')return result(src?.moves?.[e],'Low Priority — exact move name');
  if(a==='abilities'){
   const value=src?.abilities?.[dex.abilities[b][0]];
   return result(Array.isArray(value)?value[c==='name'?0:1]:c==='name'?value:null,'Low Priority — exact ability name, description to review');
  }
  const expectedTypes=['Normal','Fighting','Flying','Poison','Ground','Rock','Bug','Ghost','Steel','Fire','Water','Grass','Electric','Psychic','Ice','Dragon','Dark','Fairy'];
  const expectedCats=['Status','Physical','Special'];
  if(a==='types'&&key(dex.types)===key(expectedTypes)&&src?.types?.length===18)return result(src.types[b],'Low Priority — type index');
  if(a==='cats'&&key(dex.cats)===key(expectedCats)&&src?.cats?.length===3)return result(src.cats[b],'Low Priority — category index');
  if(a==='tmPrefix'&&src&&lang==='it')return result({TM:'MT',HM:'MN'}[b],'V5.6 terminology draft');
 }
 if(g==='domains'&&a==='locations')return result(src?.locations?.[e],'Low Priority — exact location');
 if(g==='domains'&&a==='colors'&&src&&lang==='it')return result({red:'rossi',blue:'blu',yellow:'gialli',green:'verdi'}[e],'V5.6 terminology draft');
 const dictionaries=['ui','text','locations','methods','classes','names','items','moves','pokemon','natures','abilities'];
 const matches=[];
 for(const category of dictionaries){
  const v=src?.[category];
  if(v&&own(v,e)){
   const raw=v[e],translated=Array.isArray(raw)&&category==='abilities'?raw[0]:raw;
   if(safeText(translated,e))matches.push([translated,category]);
  }
 }
 const variants=[...new Set(matches.map(x=>x[0]))];
 return variants.length===1?result(variants[0],'Low Priority — exact match: '+matches.map(x=>x[1]).join(', ')):null;
}
function ensureNewDirectory(out){
 // Keep all writes outside docs, even if an existing parent is a symlink.
 const full=path.resolve(out);
 assert(!fs.existsSync(full),'output already exists: '+full);
 let parent=path.dirname(full);
 while(!fs.existsSync(parent))parent=path.dirname(parent);
 const actual=path.resolve(fs.realpathSync(parent),path.relative(parent,full)),live=fs.realpathSync(docs);
 assert(actual!==live&&!actual.startsWith(live+path.sep),'output must be outside docs/');
 fs.mkdirSync(full,{recursive:true});return full;
}
function report(groups){
 const r=dict();
 for(const [g,rows] of Object.entries(groups)){
  const counts={entries:rows.length,targets:0,candidate:0,approved:0,missing:0,candidateTargets:0,approvedTargets:0,missingTargets:0};
  for(const row of rows){counts.targets+=row.targets.length;counts[row.status]++;counts[row.status+'Targets']+=row.targets.length;}
  r[g]=counts;
 }
 return r;
}
export function prepare(lang,out,sourceFile=null,draftFile=null){
 assert(langOK(lang),'invalid target language');
 const s=sources(),src=sourceFile?read(sourceFile):null,draft=draftFile?read(draftFile):null;
 if(draftFile)assert.equal(lang,'it','Italian draft is only for it');
 const groups=Object.fromEntries(Object.entries(s.lists).map(([g,rows])=>[g,rows.map(row=>({...row, ...(suggestion(row,g,src,draft,s.dex,lang)??{translation:null,status:'missing'})}))]));
 const directory=ensureNewDirectory(out);
 const metadata={schema:1,language:lang,sourceHash:s.sourceHash,enabled:false,source:sourceFile?{name:path.basename(sourceFile),sha256:digest(sourceFile)}:null,uiDraft:draftFile?{name:path.basename(draftFile),sha256:digest(draftFile)}:null,excludedSearchAliases:s.excludedSearch,emptyFields:s.empty,files:Object.keys(groups).map(g=>g+'.json')};
 write(path.join(directory,'workspace.json'),metadata);
 for(const [g,rows] of Object.entries(groups))write(path.join(directory,g+'.json'),rows);
 write(path.join(directory,'coverage.json'),report(groups));return report(groups);
}
export function validate(directory,s=sources()){
 const meta=read(path.join(directory,'workspace.json'));
 assert(meta.schema===1&&langOK(meta.language)&&meta.enabled===false,'invalid workspace');
 assert.equal(meta.sourceHash,s.sourceHash,'stale source: regenerate or rebase workspace');
 assert.deepEqual(meta.files,Object.keys(s.lists).map(g=>g+'.json'),'workspace file list differs');
 const groups=dict();
 for(const [g,expected] of Object.entries(s.lists)){
  const rows=read(path.join(directory,g+'.json'));assert(Array.isArray(rows)&&rows.length===expected.length,'row count '+g);
  for(let i=0;i<rows.length;i++){
   const {translation,status,origin,...ref}=rows[i];
   assert.deepEqual(ref,expected[i],'changed source/targets '+g+' row '+i);
   assert(['candidate','approved','missing'].includes(status),'invalid status '+g+' row '+i);
   if(status==='missing')assert.equal(translation,null,'missing row must have null translation');
   else assert(safeText(translation,ref.english),'invalid translation or placeholders '+g+' row '+i);
   if(origin!==undefined)assert(typeof origin==='string','invalid provenance');
  }
  groups[g]=rows;
 }
 return {meta,groups,coverage:report(groups)};
}
function put(o,p,value){
 for(const k of p.slice(0,-1)){assert(!['__proto__','prototype','constructor'].includes(k),'unsafe key');o=own(o,k)?o[k]:(o[k]=dict());}
 const k=p.at(-1);assert(!['__proto__','prototype','constructor'].includes(k),'unsafe key');o[k]=value;
}
export function compile(directory,out){
 const s=sources();
 const {meta,groups,coverage}=validate(directory,s);
 const output={ui:{messages:dict(),ui:dict(),map:dict(),domains:dict()},dex:{schema:1},sections:dict(),reviewOnly:dict()};
 for(const [g,rows] of Object.entries(groups)){
  const target=g==='ui'?output.ui:g==='dex'?output.dex:g==='domains'?output.ui.domains:g.startsWith('section-')?(output.sections[g.slice(8)]??=dict()):(output.reviewOnly[g]??=dict());
  for(const row of rows)if(row.status==='approved')for(const p of row.targets)put(target,p,row.translation);
 }
 const dir=ensureNewDirectory(out);
 fs.mkdirSync(path.join(dir,'sections'));
 write(path.join(dir,'ui.json'),output.ui);
 write(path.join(dir,'dex.json'),output.dex);
 for(const [name,data] of Object.entries(output.sections))write(path.join(dir,'sections',name+'.json'),data);
 write(path.join(dir,'review-only.json'),output.reviewOnly);
 write(path.join(dir,'coverage.json'),coverage);
 const declared=s.registry.languages.find(l=>l.id===meta.language);
 const record=relative=>({path:'i18n/'+meta.language+'/'+relative,sha256:digest(path.join(dir,relative))});
 const registration={id:meta.language,label:declared?.label??meta.language.toUpperCase(),name:declared?.name??meta.language,locale:declared?.locale??meta.language,base:'en',enabled:false,ui:record('ui.json'),catalogue:record('dex.json'),sections:Object.fromEntries(Object.keys(output.sections).map(name=>[name,record('sections/'+name+'.json')]))};
 write(path.join(dir,'registry-entry.json'),registration);
 write(path.join(dir,'pack.json'),{schema:1,language:meta.language,enabled:false,sourceHash:meta.sourceHash,notes:['Only approved rows are compiled.','This is a staging pack, not a live language registration.','review-only.json is not runtime data; zone text and evolution alias integration require additional work.']});
 return coverage;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const [cmd,...args]=process.argv.slice(2);
 if(cmd==='prepare'&&args.length>=2&&args.length<=4)console.log(JSON.stringify(prepare(...args),null,2));
 else if(cmd==='validate'&&args.length===1)console.log(JSON.stringify(validate(args[0]).coverage,null,2));
 else if(cmd==='compile'&&args.length===2)console.log(JSON.stringify(compile(...args),null,2));
 else{console.error('Usage: node tools/translation-workspace.mjs prepare <lang> <new-directory> [collaborator.json] [it-ui-draft-v56.json]\n       node tools/translation-workspace.mjs validate <workspace>\n       node tools/translation-workspace.mjs compile <workspace> <new-directory>');process.exitCode=1;}
}
