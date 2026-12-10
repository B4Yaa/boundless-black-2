// Audit storage display identities against the exported ROM form counts, without changing dex data.
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
const json=p=>JSON.parse(read(p));
const c={};c.window=c;vm.createContext(c);
for(const p of ['docs/js/companion-storage.js','docs/js/companion-plus-labels.js','docs/profile-save-reader.js'])vm.runInContext(read(p),c);
const B=c.BB2Storage,D=json('docs/data/pokedex.json'),by=new Map(D.mons.map(m=>[m.k,m])),rom=new Map(json('tools/rom-data/species.json').map(m=>[m.id,m])),mapping=json('tools/rom-data/pokedex-mapping.json');
const bases=D.mons.filter(m=>m.k.endsWith('-0'));
assert.equal(bases.length,1025);assert.equal(D.mons.length-bases.length,292);
assert.equal(mapping.length,by.size);for(const m of mapping)assert.equal(by.get(m.key)?.d,m.nationalId);
const html=read('docs/fragments/dex.html'),normal=new Map();
for(const row of html.matchAll(/<tr\b[^>]*\bdata-k="([\d-]+)"[^>]*>[\s\S]*?<\/tr>/g)){
 const src=row[0].match(/<img\b[^>]*\bsrc="([^"]+)"/);if(src)normal.set(row[1],src[1]);
}
const normalSprite=k=>normal.get(k)||'';
const png=src=>{if(!src)return false;const url=new URL('../docs/'+src,import.meta.url);return fs.existsSync(url)&&fs.readFileSync(url).subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));};
let missing=0,exactShinyMissing=0;const keys=[];
for(const base of bases){const id=+base.k.split('-')[0],r=rom.get(id);assert(r);for(let f=0;f<r.formCount;f++)keys.push({key:id+'-'+f,id,form:f});}
for(const m of keys){const exact=by.get(m.key),entry=B.boxEntry(m,by);assert(entry,'unresolved '+m.key);assert.equal(entry.k,exact?m.key:m.id+'-0');if(!exact)missing++;
 assert(png(normalSprite(entry.k)),'missing normal catalogue sprite '+entry.k);
 for(const shiny of [false,true]){const mon={...m,shiny};const paths=B.boxSpritePaths(mon,normalSprite,by);const first=paths.find(png);assert(first,'no local sprite '+m.key+' shiny='+shiny);if(shiny&&exact&&B.boxSpriteIsFallback(mon,normalSprite,first))exactShinyMissing++;if(!exact&&!shiny){const intended=m.id===201?'img/unown/'+m.key+'.png':'img/storage-forms/'+m.key+'.png';assert.equal(paths[0],intended);assert.equal(B.boxSpriteIsFallback(mon,normalSprite,first),!png(intended));}}
}
assert.equal(missing,97);assert.equal(keys.length,1414);assert(exactShinyMissing<=47);
const sources=json('tools/storage-sprite-sources.json');
const expectedCosmetics=keys.filter(m=>!by.has(m.key)||m.key==='885-0').map(m=>m.key).sort();
assert.deepEqual(Object.keys(sources.cosmetic).sort(),expectedCosmetics);
for(const key of expectedCosmetics){const dir=key.startsWith('201-')?'unown':'storage-forms';for(const shiny of [false,true]){const path='img/'+dir+'/'+(shiny?'shiny/':'')+key+'.png';const mon={key,shiny};assert.equal(B.boxSpritePaths(mon,normalSprite,by)[0],path);assert.equal(B.boxSpriteIsFallback(mon,normalSprite,path),false);}}
assert.equal(Object.keys(sources.catalogueShiny).length,46);for(const key of Object.keys(sources.catalogueShiny))assert(by.has(key));
console.log('OK: 98 cosmetic identities, 196 dedicated local paths, 46 additional catalogue shiny sources');

assert.equal(B.boxEntry({key:'445-14'},by),undefined);assert.equal(B.boxEntry({key:'201-28'},by),undefined);assert.equal(B.boxEntry({key:'99999-0'},by),undefined);assert.equal(B.boxSpritePaths({key:'445-14'},normalSprite,by).length,0);
for(const [i,lang] of ['fr','en','it','es'].entries()){
 const names=json('docs/i18n/'+lang+'/dex.json').pokemon,localized=new Map(D.mons.map(m=>[m.k,{...m,n:names[m.k]}]));
 for(const m of keys){const entry=B.boxEntry(m,localized);assert(entry.n,'missing localized name '+lang+' '+m.key);const name=B.boxName(m,localized,c.BB2PlusLabels.formIndex[i]);assert(name.startsWith(entry.n));if(!by.has(m.key)&&m.id!==201)assert(name.endsWith(' '+m.form+')'));}
 console.log('OK '+lang+': '+keys.length+' storage identities and localized names');
}
const sample={key:'716-1',id:716,form:1,box:0,slot:17,shiny:true};assert.equal(B.boxName(sample,by),'Flabébé (Forme 1)');assert.equal(B.boxEntry(sample,by).d,669);assert.equal(B.favoriteCandidates([], [sample],by)[0].key,'716-1');assert.equal(B.sortPreview([sample,{key:'1-0',form:0,box:0,slot:0}],[],by)[1].key,'716-1');
for(const file of process.argv.slice(2)){const bytes=fs.readFileSync(file),hash=()=>createHash('sha256').update(bytes).digest('hex'),before=hash();c.bytes=Array.from(bytes);c.known=bases.map(m=>+m.k.split('-')[0]);const result=vm.runInContext('BB2SaveReader.read(Uint8Array.from(bytes),new Set(known))',c);assert.equal(result.boxesRead,40);assert(result.partyRead);assert.equal(result.unrecognized,0);for(const m of [...result.boxMons,...result.partyMons])assert(B.boxEntry(m,by),'unresolved real '+m.key);const flabebe=result.boxMons.find(m=>m.key==='716-1');if(flabebe){assert.equal(B.boxEntry(flabebe,by).d,669);console.log('OK real '+B.boxName(flabebe,by)+', box '+(flabebe.box+1)+', slot '+(flabebe.slot+1));}assert.equal(hash(),before);assert.deepEqual(fs.readFileSync(file),bytes);console.log('OK real save: '+result.boxMons.length+' boxed, '+result.partyMons.length+' party, no unresolved entries, unchanged bytes');}
console.log('OK: 1025 species, 292 dex forms, 97 storage-only forms; '+exactShinyMissing+' exact catalogue shiny sprites absent, local fallbacks verified.');
