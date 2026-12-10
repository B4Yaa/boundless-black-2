// Run from the repository root: node tools/install-memory-link.mjs
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const files=new Map();
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
function replace(s,a,b){if(s.includes(b))return s;const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('Expected exactly one anchor: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
let ex=read('docs/explore-zones.js');
// Undo only the three targeted V1 city changes, without overwriting newer work.
ex=ex.replace('// Additional item-only city, kept outside the ROM-backed encounter catalogue.\nconst mlCity=window.BB2MemoryLink.createCity(data.length);\ndata.push(window.BB2MemoryLink.cityZone());routes.push(mlCity);wild.append(mlCity);\n','');
ex=ex.replace('if(!d.extraCity)wildPanel(i,d);else wildLabel.hidden=true;trainerPanel(d);itemPanel(d);tmPanel(d);legendPanel(d);','wildPanel(i,d);trainerPanel(d);itemPanel(d);tmPanel(d);legendPanel(d);');
ex=ex.replace('canonicalIndex(i)===i&&!data[i].extraCity','canonicalIndex(i)===i');
if(/mlCity|extraCity|BB2MemoryLink\.cityZone/.test(ex))throw Error('Unexpected V1 city code; no files changed.');
// Attach the hint to the Explore objective itself, outside the foldable trainer card.
ex=replace(ex,'const clone=cleanClone(trainers[r.ref]);','const clone=cleanClone(trainers[r.ref]);\n  clone.querySelectorAll(\'.ml-hint\').forEach(n=>n.remove());');
ex=replace(ex,"card.append(bindCheck(r.key,BB2_T(\"Dresseur battu\"),card,'trainers'));grid.append(card);","window.BB2MemoryLink?.addTrainerHint(card,r.key);\n  card.append(bindCheck(r.key,BB2_T(\"Dresseur battu\"),card,'trainers'));grid.append(card);");
files.set('docs/explore-zones.js',ex);
let item=read('docs/item-auto.js');
item=item.replace(/^\s*"item:boite-parure:meanville:1":\s*\{"i":\[578\]\},\r?\n/m,'\n');
if(item.includes('item:boite-parure:meanville:1'))throw Error('Unexpected Prop Case rule; no files changed.');
files.set('docs/item-auto.js',item);
let html=read('docs/index.html');
if(!html.includes('href="css/memory-link.css'))html=replace(html,'<link rel="stylesheet" href="css/companion.css','<link rel="stylesheet" href="css/memory-link.css">\n<link rel="stylesheet" href="css/companion.css');
const anchor=html.match(/<script src="js\/search-and-layout\.js(?:\?[^"\n]+)?"><\/script>/)?.[0];if(!anchor)throw Error('Missing search-and-layout startup anchor');
if(!html.includes('<script src="js/memory-link.js'))html=replace(html,anchor,'<script src="js/memory-link.js"></script>\n'+anchor);
files.set('docs/index.html',html);
const arch='tools/validate-architecture.mjs';if(fs.existsSync(path.join(root,arch))){let a=read(arch);a=replace(a,"'js/navigation.js','js/stats.js','js/search-and-layout.js'","'js/navigation.js','js/stats.js','js/memory-link.js','js/search-and-layout.js'");files.set(arch,a);}
for(const [p,s] of files)if(p.endsWith('.js'))new vm.Script(s,{filename:p});
new vm.Script(read('docs/js/memory-link.js'));
// Fetch the real item icon once, at install time. No external requests in the website.
const sprite=path.join(root,'docs/img/items-rom/prop-case.png');
const png=b=>b.length>=45&&b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&b.toString('ascii',12,16)==='IHDR'&&b.readUInt32BE(16)>0&&b.readUInt32BE(16)<=64&&b.readUInt32BE(20)>0&&b.readUInt32BE(20)<=64;
if(!fs.existsSync(sprite)||!png(fs.readFileSync(sprite))){
 try{
  const r=await fetch('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/prop-case.png',{signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('HTTP '+r.status);const b=Buffer.from(await r.arrayBuffer());if(!png(b))throw Error('Invalid PNG');fs.mkdirSync(path.dirname(sprite),{recursive:true});fs.writeFileSync(sprite,b);
  console.log('OK: official Prop Case sprite downloaded from PokeAPI/sprites.');
 }catch(e){throw Error('Prop Case sprite download failed: '+e.message+'; retry with Internet access, or download the PNG to docs/img/items-rom/prop-case.png.');}
}
const original=new Map([...files.keys(), 'docs/profile/index.html','docs/overlay.html','docs/calc/index.html'].filter(p=>fs.existsSync(path.join(root,p))).map(p=>[p,fs.readFileSync(path.join(root,p))]));
try{
 for(const [p,s] of files)fs.writeFileSync(path.join(root,p),s,'utf8');
 execFileSync(process.execPath,[path.join(root,'tools/update-assets-v6.mjs'),'--write'],{stdio:'inherit'});
 execFileSync(process.execPath,[path.join(root,'tools/test-memory-link.mjs')],{stdio:'inherit'});
 execFileSync(process.execPath,[path.join(root,'tools/test-memory-link-ui.mjs')],{stdio:'inherit'});
}catch(e){for(const [p,b] of original)fs.writeFileSync(path.join(root,p),b);throw e;}
console.log('OK: Memory Link V2; two trainer hints; Prop Case catalogue only; no extra zone.');
