// BB2: targeted catalogue and trainer-toolbar update. Run from the repository root.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8').replace(/\r\n/g,'\n');
const files=new Map();
const put=(p,s)=>files.set(p,s);
const json=p=>JSON.parse(read(p));
const stringify=v=>JSON.stringify(v,null,2)+'\n';
const metadata=p=>{const b=Buffer.from(files.get(p)??read(p));return {sha256:createHash('sha256').update(b).digest('hex'),bytes:b.length};};
function once(s,a,b){const i=s.indexOf(a);assert(i>=0&&s.indexOf(a,i+a.length)<0,'Missing or ambiguous anchor: '+a.slice(0,100));return s.slice(0,i)+b+s.slice(i+a.length);}
const strings={
 fr:['Pièce Rune','Combat','Cadeau','Volucité : offerte par un vieil homme au rez-de-chaussée du bâtiment à gauche, dans la rue qui mène à la Route 4.','Ramassage au sol','Doublonville : au sous-sol du Centre Commercial, dans la partie nord-est de l’entrepôt, accessible depuis le souterrain par la salle du directeur de la Tour Radio.',' Les autres colonnes sont conservées du tableau de référence.'],
 en:['Amulet Coin','Held items','Gift','Castelia City: from an old man on the ground floor of the building on the left, on the street leading to Route 4.','Ground item','Goldenrod City: in the basement of the Department Store, in the northeastern part of the warehouse, accessible from the Underground via the room where the Radio Tower Director is held.',' Other columns are retained from the reference table.'],
 it:['Monetamuleto','Strumenti tenuti','Regalo','Austropoli: ricevuto da un anziano al piano terra dell’edificio a sinistra, nella strada che porta al Percorso 4.','Strumento a terra','Fiordoropoli: nel seminterrato del Centro Commerciale, nella parte nord-est del magazzino, accessibile dal Sotterraneo passando per la stanza del direttore della Torre Radio.',' Le altre colonne restano quelle della tabella di riferimento.'],
 es:['Moneda Amuleto','Objetos equipados','Regalo','Ciudad Porcelana: te la entrega un anciano en la planta baja del edificio de la izquierda, en la calle que lleva a la Ruta 4.','Objeto en el suelo','Ciudad Trigal: en el sótano del Centro Comercial, en la parte noreste del almacén, accesible desde el Subterráneo por la sala del director de la Torre Radio.',' Las demás columnas se conservan de la tabla de referencia.']
};
const keys=['name','category','gift','castelia','ground','goldenrod'];
for(const [lang,copy] of Object.entries(strings)){
 const p=`docs/i18n/${lang}/ui.json`,d=json(p),m=d.messages,k='shiny_rates.dexnav_bonus_note';
 assert(typeof m[k]==='string','Missing shiny rate note: '+lang);
 if(m[k].endsWith(copy[6]))m[k]=m[k].slice(0,-copy[6].length);
 else assert(!/reference table|tableau de référence|tabella di riferimento|tabla de referencia/i.test(m[k]),'Unexpected shiny rate note: '+lang);
 keys.forEach((key,i)=>{m['items.amulet_coin_'+key]=copy[i];});put(p,stringify(d));
}
const registry='docs/i18n/languages.json',cfg=json(registry);
for(const lang of Object.keys(strings)){const l=cfg.languages.find(l=>l.id===lang);assert(l?.ui.path===`i18n/${lang}/ui.json`);Object.assign(l.ui,metadata('docs/'+l.ui.path));}
put(registry,stringify(cfg));
const manifest='docs/data/manifest.json',man=json(manifest);assert(man.data.languages.path==='i18n/languages.json');Object.assign(man.data.languages,metadata(registry));put(manifest,stringify(man));
const catalogue='docs/js/items-catalogue.js';let cat=read(catalogue);
const helper=` function injectAmuletCoin(root){
  const sec=root.querySelector('section.keyitems[data-item-category="Combat"]'),grid=sec?.querySelector('.kigrid');
  if(!grid||grid.querySelector('[data-rom-item-id="223"]'))return;
  const doc=root.ownerDocument;
  const make=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
  const art=make('article','kirow item-card');art.dataset.romItemId='223';art.dataset.itemAliases='Pièce Rune Amulet Coin Monetamuleto Moneda Amuleto';
  const head=make('div','item-card-head'),icon=make('span','kicon'),img=make('img');
  img.src='img/items-rom/amulet-coin.png';img.alt='';img.width=32;img.height=32;img.loading='lazy';img.decoding='async';icon.append(img);
  const where=make('div','kiwhere');where.append(make('b','',translate('items.amulet_coin_name')),make('span','',translate('items.amulet_coin_category')));head.append(icon,where);
  const sources=make('div','item-sources');
  for(const [label,description] of [[translate('items.amulet_coin_gift'),translate('items.amulet_coin_castelia')],[translate('items.amulet_coin_ground'),translate('items.amulet_coin_goldenrod')]]){
   const src=make('div','item-source');src.append(make('span','item-source-label',label),make('span','item-source-text',description));sources.append(src);
  }
  art.append(head,sources);grid.append(art);
  const count=grid.querySelectorAll('.item-card').length,total=root.querySelectorAll('.item-card').length;
  for(const [node,value] of [[sec.querySelector('.item-section-count'),count],[root.querySelector('.item-filter[data-item-filter="Combat"] span'),count],[root.querySelector('.item-filter[data-item-filter="Tous"] span'),total],[doc.querySelector('.tabs [data-tab="key-items"] span'),total]])if(node)node.textContent=String(value);
 }
`;
if(!cat.includes('function injectAmuletCoin(')){
 cat=once(cat,' function bindItems(root){',helper+' function bindItems(root){');
 cat=once(cat,'  injectCharmKeyItems(root);','  injectCharmKeyItems(root);\n  injectAmuletCoin(root);');
}else assert(cat.includes('  injectAmuletCoin(root);'),'Amulet Coin hook missing');
new vm.Script(cat,{filename:catalogue});put(catalogue,cat);
const trainer='docs/js/trainer-catalogue.js';let tr=read(trainer);
if(!tr.includes('uiRefs.bossBtn.after(notice);')){
 assert(tr.includes('function updateTrainerFilterNotice()'),'Trainer filter indicator must be installed first');
 tr=once(tr,"alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap',\n        gap: '6px 12px', padding: '7px 10px', margin: '4px 0',","alignItems: 'center', justifyContent: 'flex-start', flexWrap: 'nowrap',\n        flex: '0 1 auto', minWidth: '0', maxWidth: '100%',\n        gap: '6px', padding: '3px 4px 3px 8px', margin: '0',");
 tr=once(tr,"label.style.flex = '1 1 200px';","label.style.flex = '0 1 auto';\n      label.style.maxWidth = 'min(42vw, 460px)';");
 tr=once(tr,"reset.style.flexShrink = '0';","reset.style.flexShrink = '0';\n      reset.style.padding = '4px 8px';\n      reset.style.fontSize = '.78rem';");
 tr=once(tr,'toolbar.after(notice);','uiRefs.bossBtn.after(notice);');
}
new vm.Script(tr,{filename:trainer});put(trainer,tr);
// Download the actual inventory icon once; no runtime network dependency.
const sprite='docs/img/items-rom/amulet-coin.png',spritePath=path.join(root,sprite);
const valid=b=>b.length>=45&&b.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&b.toString('ascii',12,16)==='IHDR'&&b.readUInt32BE(16)>0&&b.readUInt32BE(16)<=64&&b.readUInt32BE(20)>0&&b.readUInt32BE(20)<=64;
if(!fs.existsSync(spritePath)||!valid(fs.readFileSync(spritePath))){
 const url='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/amulet-coin.png';
 try{const res=await fetch(url,{signal:AbortSignal.timeout(25000)});if(!res.ok)throw Error('HTTP '+res.status);const b=Buffer.from(await res.arrayBuffer());if(!valid(b))throw Error('Invalid PNG');put(sprite,b);}
 catch(e){throw Error('Amulet Coin sprite download failed: '+e.message+'; retry with Internet access, or save '+url+' to '+sprite+' and rerun. No project files changed.');}
}
const generated=['docs/index.html','docs/profile/index.html','docs/overlay.html','docs/calc/index.html'];
const backups=new Map([...new Set([...files.keys(),...generated])].map(p=>[p,fs.existsSync(path.join(root,p))?fs.readFileSync(path.join(root,p)):null]));
try{
 for(const [p,s] of files)fs.writeFileSync(path.join(root,p),s);
 for(const args of [['tools/update-assets-v6.mjs','--write'],['tools/validate-i18n.mjs'],['tools/test-dexnav-bonus-rates.mjs']])execFileSync(process.execPath,args,{cwd:root,stdio:'inherit'});
}catch(e){for(const [p,b] of backups){const f=path.join(root,p);if(b===null)fs.rmSync(f,{force:true});else fs.writeFileSync(f,b);}throw e;}
console.log('OK: Amulet Coin (two ROM locations), corrected shiny rate note, compact trainer filter indicator. FR/EN/IT/ES.');
