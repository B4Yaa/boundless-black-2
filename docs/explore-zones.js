
(() => {
'use strict';
const allyTrainerRefs=new Set([58, 101, 102, 151, 152, 203, 257, 325, 397, 572, 575, 641, 706]);
const sourceData=BB2_I18N.usesEnglishData&&window.BB2_EN?.zones?window.BB2_EN.zones:window.BB2_EXPLORE_ZONES;
// BB2 v1.1.0: audited missing machine locations in existing Explore Area sheets.
// A machine uses the same canonical tm:CTnn key in every sector and language.
// Source indexes refer to the individual acquisition method in the TM catalogue.
const zoneTmAdditions=[
 ['CT15',0,['route-9-1']],
 ['CT21',0,['ranch-d-amaillide-1']],
 ['CT68',0,['route-9-1']],
 ['CT94',0,['z-i-d-ondes-sur-mer-exterieur-1','z-i-d-ondes-sur-mer-interieur-1']],
 ['CT161',0,['grotte-cyclopeenne-foret-du-cratere-1']],
 ['CT174',0,['mont-renenvers-exterieur-1','mont-renenvers-interieur-1']],
 ['CT179',0,['mont-fore-1']],
 ['CT180',0,['grotte-cyclopeenne-entree-1','grotte-cyclopeenne-grotte-1','grotte-cyclopeenne-foret-du-cratere-1']],
 ['CT183',0,['tour-dragospire-1','tour-dragospire-2','tour-dragospire-3','tour-dragospire-4']],
 ['CT187',0,['route-victoire-premiere-grotte-1','route-victoire-grotte-avec-eau-1','route-victoire-grotte-de-golemastoc-avec-eau-1','route-victoire-prairie-fleurie-1','route-victoire-exterieur-avec-eau-1','route-victoire-versant-des-combattants-1','route-victoire-grotte-des-dragons-1','route-victoire-derniere-grotte-matis-1']],
 ['CT190',0,['chemin-enfoui-1','chemin-enfoui-2']],
 ['CT191',0,['desert-delassant-exterieur-1','desert-delassant-interieur-1']],
 ['CT192',0,['mont-renenvers-interieur-1']],
 ['CT193',0,['foret-d-empoigne-interieur-de-la-foret-1','foret-d-empoigne-exterieur-de-la-foret-marais-des-combattants-1']],
 ['CT194',0,['ogoesse-1']]
];
function enrichZoneTms(zones,doc){
 if(!Array.isArray(zones))return zones;
 const rows=[...doc.querySelectorAll('#tms .tm-row')];
 const index=new Map(rows.map((row,ref)=>[row.dataset.code,{row,ref}]));
 const byId=new Map(zones.map(z=>[z.id,{...z,tms:[...z.tms]}]));
 for(const [code,sourceIndex,ids] of zoneTmAdditions){
  const entry=index.get(code);
  const source=entry?.row.querySelectorAll('.tm-source')[sourceIndex];
  const title=entry?.row.querySelector('.tm-name b')?.textContent.trim();
  const place=source?.querySelector('.tm-location strong')?.textContent.trim();
  const detail=source?.querySelector('.tm-location')?.textContent.trim();
  const method=source?.querySelector('.tm-method')?.textContent.trim();
  if(!title||!place||!detail||!method||ids.some(id=>!byId.has(id))){
   console.error('[BB2 zone TM audit] Missing source or zone:',code,ids);continue;
  }
  const key='tm:'+code;
  for(const id of ids){
   const zone=byId.get(id);
   if(zone.tms.some(t=>t.key===key))continue;
   // Text is already localized by language-init / items-catalogue.
   zone.tms.push({key,title,ref:entry.ref,place,method,detail,shared:ids.length>1,localizedTm:true});
  }
 }
 for(const z of byId.values())z.tms.sort((a,b)=>a.ref-b.ref);
 return [...byId.values()];
}

const data=enrichZoneTms(sourceData,document)?.map(d=>({...d,trainers:d.trainers.filter(t=>!allyTrainerRefs.has(t.ref))}));
const wild=document.getElementById('wild');
if(!wild||!data)return;
const routes=[...wild.querySelectorAll(':scope > .route')];
if(routes.length!==data.length)return;
const canonicalIndex=i=>routes[i]?.dataset.wlAlias!==undefined?Number(routes[i].dataset.wlAlias):i;
const canonicalZoneId=new Map(data.map((d,i)=>[d.id,data[canonicalIndex(i)].id]));
let trainers=[];
window.BB2Lazy.onMount('trainers',root=>{trainers=[...root.querySelectorAll('.trainer')];});
const tms=[...document.querySelectorAll('#tms .tm-row')];
const legends=[...document.querySelectorAll('#legendaries .legend')];
const STORAGE='bb2-fr-explore-v1';
let progress={};let persistent=true;
try{const raw=JSON.parse(localStorage.getItem(STORAGE)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))progress=raw;}catch(e){persistent=false;}
// Preserve previously checked objectives when a redundant historical zone is unified.
let migrated=false;
// The old guide and the ball in Mt. Silver room B share a single pickup.
const oldTyranitarite='item:tyranocivite:guide:c951274ea39d';
if(Object.hasOwn(progress,oldTyranitarite)){
 if(progress[oldTyranitarite]===true)progress['item:tyranocivite:flag:12542']=true;
 delete progress[oldTyranitarite];migrated=true;
}
for(const [oldId,newId] of canonicalZoneId){
 if(oldId===newId)continue;
 const prefix='wild:'+oldId+':';
 for(const k of Object.keys(progress))if(k.startsWith(prefix)){
  if(progress[k]===true)progress['wild:'+newId+':'+k.slice(prefix.length)]=true;
  delete progress[k];migrated=true;
 }
}
if(migrated)try{localStorage.setItem(STORAGE,JSON.stringify(progress));}catch{persistent=false;}
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const btn=(text,cls='ex-btn')=>{const b=el('button',cls,text);b.type='button';return b;};
const norm=x=>String(x||'').normalize('NFC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
const dex=BB2Core.getDex().mons;
const dexNames=new Map(dex.flatMap(m=>[m.n,m.frName].filter(Boolean).map(n=>[norm(n),m.k])));
const keyForName=n=>dexNames.get(norm(n))||null;
const phases={pre:BB2_T("Unys · Avant la Ligue"),post:BB2_T("Unys · Après la Ligue"),johto:'Johto'};
const categoryNames={wild:BB2_T("Pokémon sauvages"),trainers:BB2_T("Dresseurs"),items:BB2_T("Objets"),tms:BB2_T("CT/CS"),legends:BB2_T("Légendaires")};
const main=el('main','ex-main');main.id='explore-zone';main.hidden=true;wild.after(main);
let active=null, saved=null, onlyMissing=false, onlyWildMissing=false, controls=new Map(), units=[], panels={}, summary=null, pageScroll=0;
function updateStorageStatus(){
 if(summary){summary.status.hidden=persistent;summary.status.textContent=persistent?'':BB2_T("Stockage indisponible : la progression reste disponible uniquement pendant cette visite.");}
}
function save(){
 try{localStorage.setItem(STORAGE,JSON.stringify(progress));persistent=true;}catch(e){persistent=false;}
 window.dispatchEvent(new Event('bb2-zone-progress'));
 updateStorageStatus();
}
// Mutually exclusive Bell Tower battles share one manual completion choice.
// Read either legacy checkbox; editing either updates both, including clearing.
const bellTowerChoiceKeys=new Set([
 'trainer:tour-carillon:dresseur-pokemon-ludvina:1',
 'trainer:tour-carillon:dresseur-pokemon-ludwig:1'
]);
const manualDone=k=>progress[k]===true||(bellTowerChoiceKeys.has(k)&&[...bellTowerChoiceKeys].some(key=>progress[key]===true));
function setManualDone(key,value){
 const keys=bellTowerChoiceKeys.has(key)?bellTowerChoiceKeys:[key];
 for(const k of keys){if(value)progress[k]=true;else delete progress[k];}
}
const autoDone=k=>{
 if(k.startsWith('legend:'))return !!window.bb2Profile?.isLegendCaught(zoneDex.get(k));
 if(k.startsWith('wild:'))return !!window.bb2Profile?.isWildCaught(zoneDex.get(k));

 if(k.startsWith('trainer:'))
  return !!window.bb2Profile?.isTrainerDefeated(k);

 if(k.startsWith('item:')||k.startsWith('tm:'))
  return !!window.bb2Profile?.isItemCollected(k);

 return false;
};
const done=k=>manualDone(k)||autoDone(k);
function wildKey(d,row){
 const n=row.querySelector('.name');
 // A form explicitly named by the guide is distinct, even where the dex key points to the base species.
 return 'wild:'+(canonicalZoneId.get(d.id)||d.id)+':'+norm(n?.dataset.bb2Fr||n?.textContent);
}
const zoneDex=new Map();
const keySets=data.map((d,i)=>{
 const keys=new Set();
 for(const row of routes[i].querySelectorAll('.method ol > li')){
  const key=wildKey(d,row),n=row.querySelector('.name'),k=keyForName(n?.dataset.bb2Fr||n?.textContent)||n?.dataset.obtainKey;
  keys.add(key);if(k)zoneDex.set(key,k);
 }
 for(const c of ['trainers','items','tms','legends'])for(const x of d[c])if(!x.optional)keys.add(x.key);
 return [...keys];
});
for(let i=0;i<keySets.length;i++)if(canonicalIndex(i)!==i)keySets[i]=keySets[canonicalIndex(i)];
const uniqueZoneIndices=keySets.map((_,i)=>i).filter(i=>canonicalIndex(i)===i);
// Stable source indices and map links are preserved; duplicate progress is counted only once.
// Wild keys and their dex mappings were collected in one pass above.
for(const d of data)for(const r of d.legends){const k=keyForName(legends[r.ref]?.querySelector('.lname')?.dataset.bb2Fr||legends[r.ref]?.querySelector('.lname')?.textContent);if(k)zoneDex.set(r.key,k);}
const extraTrainerRefs=Object.freeze({"771":"trainer:doc:meanville:champion-mashynn:1","26":"trainer:boss:unys:tcheren","37":"trainer:boss:unys:strykna","74":"trainer:boss:unys:artie","129":"trainer:boss:unys:inezia","150":"trainer:boss:unys:bardane","201":"trainer:boss:unys:carolina","295":"trainer:boss:unys:watson","320":"trainer:boss:unys:amana","637":"trainer:boss:johto:hector","681":"trainer:boss:johto:blanche","709":"trainer:boss:johto:fredo","21":"trainer:boss:school:trovato","22":"trainer:boss:school:tierno","23":"trainer:boss:school:sannah","18":"trainer:doc:amaillide:eleve-julius:1","19":"trainer:doc:amaillide:eleve-sari:1","20":"trainer:doc:amaillide:dresseur-pokemon-goyah:1","24":"trainer:doc:arene-de-pavonnay:gamin-osric:1","25":"trainer:doc:arene-de-pavonnay:fillette-mariko:1","34":"trainer:doc:arene-d-ondes-sur-mer:major-bob:1","35":"trainer:doc:arene-d-ondes-sur-mer:loubard-brutus:1","36":"trainer:doc:arene-d-ondes-sur-mer:guitariste-lou:1","38":"trainer:doc:pokewood:19-20-dresseur-aurore:1","39":"trainer:doc:volucite:employe-christian:1","40":"trainer:doc:volucite:employe-didier:1","41":"trainer:doc:volucite:employee-aurora:1","42":"trainer:doc:volucite:employe-ridge:1","43":"trainer:doc:volucite:eleve-bret:1","44":"trainer:doc:volucite:game-freak-morimoto:1","45":"trainer:doc:volucite:game-freak-nishino:1","46":"trainer:doc:volucite:loubard-ricky:1","47":"trainer:doc:volucite:danseur-jean-paul:1","48":"trainer:doc:volucite:guitariste-brigitte:1","49":"trainer:doc:volucite:pokefan-pippa:1","50":"trainer:doc:volucite:team-galaxie-sbire:1","70":"trainer:doc:arene-de-volucite:clown-jagoba:1","71":"trainer:doc:arene-de-volucite:clown-jack:1","72":"trainer:doc:arene-de-volucite:clown-garry:1","73":"trainer:doc:arene-de-volucite:clown-jenaro:1","99":"trainer:doc:meanville:team-plasma-sbire:1","100":"trainer:doc:meanville:team-plasma-sbire:2","103":"trainer:doc:meanville:chef-metro-chammal:1","104":"trainer:doc:meanville:chef-metro-chamsin:1","105":"trainer:doc:meanville:mademoiselle-carine:1","106":"trainer:doc:meanville:richard-roland:1","107":"trainer:doc:meanville:champion-voltere:1","126":"trainer:doc:arene-de-meanville:canon-tesla:1","127":"trainer:doc:arene-de-meanville:canon-fremy:1","128":"trainer:doc:arene-de-meanville:canon-ampera:1","130":"trainer:doc:arene-de-meanville:champion-valeriane:1","131":"trainer:doc:port-yoneuve:dresseur-pokemon-auric:1","132":"trainer:doc:port-yoneuve:fan-de-moto-raphael:1","133":"trainer:doc:port-yoneuve:dresseur-pokemon-rival:1","143":"trainer:doc:arene-de-port-yoneuve:ouvrier-orti:1","144":"trainer:doc:arene-de-port-yoneuve:ouvrier-tom:1","145":"trainer:doc:arene-de-port-yoneuve:ouvrier-gabino:1","146":"trainer:doc:arene-de-port-yoneuve:ouvrier-neal:1","147":"trainer:doc:arene-de-port-yoneuve:ouvrier-tibalt:1","148":"trainer:doc:arene-de-port-yoneuve:ouvrier-nobuo:1","149":"trainer:doc:arene-de-port-yoneuve:ouvrier-conner:1","153":"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:1","154":"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:2","155":"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:3","196":"trainer:doc:arene-de-parsemille:pilote-servando:1","197":"trainer:doc:arene-de-parsemille:pilote-connor:1","198":"trainer:doc:arene-de-parsemille:pilote-tariq:1","199":"trainer:doc:arene-de-parsemille:pilote-sigmund:1","200":"trainer:doc:arene-de-parsemille:pilote-george:1","202":"trainer:doc:arene-de-parsemille:champion-cornelia:1","258":"trainer:doc:entrelasque:team-plasma-lilien:1","259":"trainer:doc:entrelasque:team-plasma-sbire:1","280":"trainer:doc:centre-commercial-r9:serveur-ulrik:1","281":"trainer:doc:centre-commercial-r9:serveuse-madeleine:1","282":"trainer:doc:centre-commercial-r9:maitre-de-la-ligue-dianthea:1","290":"trainer:doc:arene-de-janusia:venerable-marko:1","291":"trainer:doc:arene-de-janusia:venerable-brett:1","292":"trainer:doc:arene-de-janusia:venerable-malo:1","293":"trainer:doc:arene-de-janusia:venerable-jamel:1","294":"trainer:doc:arene-de-janusia:venerable-danika:1","296":"trainer:doc:janusia:team-plasma-ombre:1","297":"trainer:doc:janusia:team-plasma-lilien:1","298":"trainer:doc:janusia:team-plasma-sbire:1","299":"trainer:doc:janusia:team-plasma-sbire:2","300":"trainer:doc:janusia:maitre-de-la-ligue-tarak:1","314":"trainer:doc:arene-de-papeloa:topdresseur-jorian:1","315":"trainer:doc:arene-de-papeloa:topdresseur-chantal:1","316":"trainer:doc:arene-de-papeloa:topdresseur-enzo:1","317":"trainer:doc:arene-de-papeloa:topdresseur-esperance:1","318":"trainer:doc:arene-de-papeloa:topdresseur-ezio:1","319":"trainer:doc:arene-de-papeloa:topdresseur-jemma:1","321":"trainer:doc:arene-de-papeloa:champion-donna:1","322":"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:1","323":"trainer:doc:fregate-plasma-route-21:team-plasma-lilien:1","324":"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:2","326":"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:3","327":"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:4","328":"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:5","329":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-nikolai:1","330":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-ombre:1","331":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:1","332":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:2","333":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-lilien:1","334":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:3","335":"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:4","336":"trainer:doc:fregate-plasma-grotte-cyclopeenne:medecin-kiritz:1","381":"trainer:doc:ligue-pokemon:conseil-4-anis:1","382":"trainer:doc:ligue-pokemon:conseil-4-kunz:1","383":"trainer:doc:ligue-pokemon:conseil-4-pieris:1","384":"trainer:doc:ligue-pokemon:conseil-4-percila:1","385":"trainer:doc:ligue-pokemon:maitre-de-la-ligue-iris:1","386":"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-anis:1","387":"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-kunz:1","388":"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-pieris:1","389":"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-percila:1","390":"trainer:doc:revanche-de-la-ligue-pokemon:maitre-de-la-ligue-iris:1","391":"trainer:doc:palais-de-n:dresseur-pokemon-n:1","485":"trainer:doc:renouet:employe-de-la-fondation-ther-employe:1","486":"trainer:doc:renouet:employe-de-la-fondation-ther-employe:2","528":"trainer:doc:phare-d-oliville:gentleman-louis:1","529":"trainer:doc:phare-d-oliville:marin-logan:1","530":"trainer:doc:phare-d-oliville:marin-noe:1","531":"trainer:doc:phare-d-oliville:ornithologue-tony:1","532":"trainer:doc:phare-d-oliville:ornithologue-tom:1","533":"trainer:doc:phare-d-oliville:fillette-aurore:1","534":"trainer:doc:phare-d-oliville:gentleman-tancred:1","535":"trainer:doc:phare-d-oliville:marin-alberto:1","536":"trainer:doc:phare-d-oliville:marin-jonas:1","633":"trainer:doc:ecorcia:scout-jean-loic:1","634":"trainer:doc:ecorcia:scout-foulque:1","635":"trainer:doc:ecorcia:scout-arnaud:1","636":"trainer:doc:ecorcia:jumelles-lia-liz:1","665":"trainer:doc:doublonville:fillette-barbara:1","666":"trainer:doc:doublonville:fillette-jennifer:1","667":"trainer:doc:doublonville:canon-victoria:1","668":"trainer:doc:doublonville:canon-carla:1","669":"trainer:doc:doublonville:pokemaniac-donald:1","670":"trainer:doc:doublonville:intello-teru:1","671":"trainer:doc:doublonville:pokemaniac-issac:1","672":"trainer:doc:doublonville:intello-eric:1","673":"trainer:doc:doublonville:team-flare-sbire:1","674":"trainer:doc:doublonville:admin-de-la-team-flare-brasenie:1","675":"trainer:doc:doublonville:team-flare-sbire:2","676":"trainer:doc:doublonville:scientifique-garett:1","677":"trainer:doc:doublonville:scientifique-trenton:1","678":"trainer:doc:doublonville:scientifique-orson:1","679":"trainer:doc:doublonville:scientifique-duncan:1","680":"trainer:doc:doublonville:boss-de-la-team-flare-lysandre:1","698":"trainer:doc:acajou:skieuse-luna:1","699":"trainer:doc:acajou:snowboardeur-elliot:1","700":"trainer:doc:acajou:snowboardeur-esteban:1","701":"trainer:doc:acajou:snowboardeur-kylian:1","702":"trainer:doc:acajou:skieuse-calipso:1","703":"trainer:doc:acajou:team-flare-sbire:1","704":"trainer:doc:acajou:team-flare-sbire:2","705":"trainer:doc:acajou:team-flare-xanthin:1","707":"trainer:doc:acajou:admin-de-la-team-flare-ancolie:1","708":"trainer:doc:acajou:team-flare-sbire:3","752":"trainer:doc:plateau-indigo:conseil-4-clement:1","753":"trainer:doc:plateau-indigo:conseil-4-koga:1","754":"trainer:doc:plateau-indigo:conseil-4-aldo:1","755":"trainer:doc:plateau-indigo:conseil-4-marion:1","756":"trainer:doc:plateau-indigo:maitre-de-la-ligue-peter:1","758":"trainer:doc:ruines-sinjoh:dresseur-pokemon-cynthia:1","759":"trainer:doc:monde-distorsion:boss-de-la-team-galaxie-helio:1","760":"trainer:doc:ailleurs:dresseur-boss-marilou:1","761":"trainer:doc:ailleurs:dresseur-boss-mac:1","762":"trainer:doc:ailleurs:dresseur-boss-saria:1","763":"trainer:doc:ailleurs:dresseur-boss-dimitar:1","764":"trainer:doc:ailleurs:dresseur-boss-nadia:1","765":"trainer:doc:ailleurs:dresseur-boss-miloje:1","766":"trainer:doc:ailleurs:dresseur-boss-marianne:1","767":"trainer:doc:ailleurs:dresseur-boss-yamato:1","768":"trainer:doc:ailleurs:dresseur-boss-lyra:1","769":"trainer:doc:ailleurs:dresseur-boss-harry:1","770":"trainer:doc:ultra-abysses:mere-chimere-elsa-mina:1","789":"trainer:black-tower:1","790":"trainer:black-tower:2","791":"trainer:black-tower:3","792":"trainer:black-tower:4","793":"trainer:black-tower:5","794":"trainer:black-tower:6","795":"trainer:black-tower:7","796":"trainer:black-tower:8","797":"trainer:black-tower:9","798":"trainer:black-tower:10"});
const trackedTrainerKeys=new Set([...data.flatMap(d=>d.trainers.filter(t=>!t.optional).map(t=>t.key)),...Object.values(extraTrainerRefs)]);
const trackedItemKeys=new Set(data.flatMap(d=>[
 ...d.items.filter(x=>!x.optional).map(x=>x.key),
 ...d.tms.map(x=>x.key)
]));
// Keep the index lightweight. Trainer cards stay lazy until the trainer list opens.
const missingTrainerCache=new WeakMap();
function getMissingExplore(includeCards=false){
 const zones=[],items=new Map(),refs=new Map();
 for(const i of uniqueZoneIndices){
  const d=data[i],route=routes[i],keys=keySets[i],remaining=keys.filter(k=>!done(k));
  const name=BB2_I18N.domain('locations',d.name,d.name)+(d.parts>1?' · '+(route.dataset.wlPart||d.part)+'/'+(route.dataset.wlParts||d.parts):'');
  const phase=phases[route.dataset.phase]||'';
  if(remaining.length||!keys.length)zones.push({i,name,phase,phaseId:route.dataset.phase,total:keys.length,left:remaining.length});
  for(const r of [...d.items,...d.tms]){
   if(!trackedItemKeys.has(r.key)||r.optional||done(r.key))continue;
   if(!items.has(r.key))items.set(r.key,{key:r.key,name:r.localizedTm?r.title:BB2_I18N.domain('items',r.title,r.title),icon:r.icon,places:[]});
   items.get(r.key).places.push({i,name,phase:route.dataset.phase});
  }
 }
 for(const d of data)for(const r of d.trainers)refs.set(r.key,r.ref);
 for(const [ref,key] of Object.entries(extraTrainerRefs))refs.set(key,Number(ref));
 const pending=[];
 for(const key of trackedTrainerKeys)if(!done(key)){
  const ref=refs.get(key),card=includeCards&&trainers[ref];
  if(!card){pending.push({ref});continue;}
  if(missingTrainerCache.has(card)){pending.push(missingTrainerCache.get(card));continue;}
  const name=['.tclass','.tname'].map(s=>card?.querySelector(s)?.textContent.trim()).filter(Boolean).join(' · ');
  const place=card?.closest('.place')?.querySelector('h2')?.textContent.trim();
  const entry={ref,name,place,card};
  missingTrainerCache.set(card,entry);
  pending.push(entry);
 }
 return {zones,items:[...items.values()],trainers:pending.sort((a,b)=>a.ref-b.ref)};
}
// Keep history language-neutral. Resolve card titles only when the log opens.
const syncEntries=new Map();
for(const d of data)for(const r of [...d.trainers,...d.items,...d.tms])syncEntries.set(r.key,r);
for(const [ref,key] of Object.entries(extraTrainerRefs))syncEntries.set(key,{ref:Number(ref)});
function syncName(key){
 if(key.startsWith('zone:')){
  const i=data.findIndex(d=>d.id===key.slice(5)),d=data[i];
  return d?BB2_I18N.domain('locations',d.name,d.name)+(d.parts>1?' · '+d.part+'/'+d.parts:''):key;
 }
 const r=syncEntries.get(key);
 if(!r)return key;
 if(key.startsWith('trainer:')){
  const card=trainers[r.ref];
  return card?.querySelector('.tname')?.textContent.trim()||r.title||'#'+(r.ref+1);
 }
 return r.localizedTm?r.title:BB2_I18N.domain('items',r.title,r.title);
}
function syncKeys(){
 const keys=new Set();
 for(const k of trackedTrainerKeys)if(autoDone(k))keys.add(k);
 for(const k of trackedItemKeys)if(autoDone(k))keys.add(k);
 for(const i of uniqueZoneIndices)if(keySets[i].length&&keySets[i].every(done))keys.add('zone:'+data[i].id);
 return keys;
}
window.bb2ExploreProgress={
 syncName,syncKeys,
 getMissingExplore,
 getExtraTrainerRefs:()=>extraTrainerRefs,
 getAllyTrainerRefs:()=>[...allyTrainerRefs],
 getTrainerState:key=>trackedTrainerKeys.has(key)?{done:done(key),automatic:autoDone(key),manual:manualDone(key)}:null,
 setTrainerManual:(key,value)=>{
  if(!trackedTrainerKeys.has(key))return false;
  setManualDone(key,value);
  save();refresh();refreshLaunchers();return true;
 },
 getStats:()=>({complete:uniqueZoneIndices.filter(i=>keySets[i].length&&keySets[i].every(done)).length,total:uniqueZoneIndices.length}),
 getItemStats:()=>({
  complete:[...trackedItemKeys].filter(done).length,
  total:trackedItemKeys.size
 }),
 getTrainerStats:()=>{
  const keys=[...trackedTrainerKeys];

  return {
   complete:keys.filter(done).length,
   automatic:keys.filter(autoDone).length,
   total:keys.length
  };
 },
 getCaptured:()=>[...new Set([...zoneDex].filter(([key])=>manualDone(key)).map(([,k])=>k))],
 // FR : utilisés par l'onglet Carte (carte.js).
 zone:i=>({done:keySets[i].filter(done).length,total:keySets[i].length}),
 isDone:k=>done(k),
 open:(i,key)=>open(i,launchers[i],key)
};
const launchers=[];
function refreshLaunchers(){
 launchers.forEach((b,i)=>{
  const ks=keySets[i],n=ks.filter(done).length;
  const text=(ks.length>0&&n===ks.length?BB2_T("✓ Zone complétée"):BB2_T("Explorer la zone"))+' · '+n+'/'+ks.length;
  if(b.textContent!==text)b.textContent=text;
  b.classList.toggle('ex-complete',ks.length>0&&n===ks.length);
  const label=BB2_T("Explorer ")+BB2_I18N.domain('locations',data[i].name,data[i].name)+(data[i].parts>1?BB2_T(" – secteur ")+(routes[i].dataset.wlPart||data[i].part):'')+' : '+n+BB2_T(" objectifs sur ")+ks.length;
  if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);
 });
}
routes.forEach((r,i)=>{
 const b=btn(BB2_T("Explorer la zone"),'ex-launch');r.querySelector('header').append(b);
 launchers.push(b);b.addEventListener('click',()=>open(i,b));
});
refreshLaunchers();
function bindCheck(key,label,unit,cat){
 const wrap=el('label','ex-check'),input=el('input');input.type='checkbox';input.checked=done(key);
 input.setAttribute('aria-label',label);
 wrap.append(input);if(label&&cat!=='wild')wrap.append(el('span','',label));
 if(!controls.has(key))controls.set(key,[]);
 controls.get(key).push(input);
 input.addEventListener('change',()=>{
  setManualDone(key,input.checked);
  save();refresh();
 });
 units.push({key,unit,cat});return wrap;
}
function cleanClone(source){
 const c=source.cloneNode(true);
 for(const n of [c,...c.querySelectorAll('*')]){
  n.removeAttribute('data-doc-search-hidden');n.removeAttribute('data-obtain-route');
  if(n.id)n.removeAttribute('id');
 }
 c.querySelectorAll('.bb2-tracker-cell,.tr-fold-btn').forEach(n=>n.remove());
 c.classList.remove('bb2-tracker-done','bb2-tracker-status-hidden','is-expanded','is-done');
 c.hidden=false;c.removeAttribute('data-phase');
 return c;
}
function headerNote(d){
 const p=el('p','ex-note',BB2_T("Les objectifs indiqués « secteur général » sont communs aux fiches du même lieu : le guide ne précise pas toujours l’étage ou la salle. Ils sont synchronisés entre ces fiches."));
 if(!['trainers','items','tms','legends'].some(c=>d[c].some(x=>x.shared)))p.hidden=true;
 return p;
}
function sharedNote(r){
 return el('p','ex-shared', BB2_T("Secteur général · ")+(r.localizedTm?r.place:BB2_I18N.domain('locations',r.place,r.place)));
}
function addPanel(cat,body){
 // FR : sur grand écran, les rubriques se rangent côte à côte (explore-zones.css) : toutes ouvertes, elles remplissent la largeur.
 const box=el('details','ex-panel');box.dataset.cat=cat;box.open=cat==='wild'||matchMedia('(min-width:1280px)').matches;
 const head=el('summary','ex-panel-head');head.append(el('strong','',categoryNames[cat]));
 const count=el('span','ex-panel-count');head.append(count);box.append(head,body);main.append(box);
 panels[cat]={box,count,body};return box;
}
function wildPanel(i,d){
 const grid=el('div','ex-wild-grid');
 const clone=cleanClone(routes[i].querySelector('.methods'));
 clone.querySelectorAll('.method,.method ol > li').forEach(n=>n.hidden=false);
 // Preserve season headings and show all season variants in the detailed view.
 const seasons=[BB2_I18N.t('wild.spring'),BB2_I18N.t('wild.summer'),BB2_I18N.t('wild.autumn'),BB2_I18N.t('wild.winter')];
 const seasonIcons=['🌸','☀️','🍂','❄️'];
 // The source is cloned after the wild catalogue adds its own badges.
 // Remove those copies before adding the compact, inline detail-view icons.
 clone.querySelectorAll('.wl-season-pills,.ex-season').forEach(n=>n.remove());
 for(const n of clone.querySelectorAll('[data-seasons]')){
  const indices=n.dataset.seasons.split(/\s+/).filter(x=>/^[0-3]$/.test(x)).map(Number);
  n.removeAttribute('data-seasons');n.hidden=false;
  if(n.matches('li')&&indices.length&&indices.length<4){
   const badges=el('small','ex-season');
   for(const idx of indices){
    const icon=el('span','wl-season-icon',seasonIcons[idx]);
    icon.title=seasons[idx];icon.setAttribute('role','img');icon.setAttribute('aria-label',seasons[idx]);badges.append(icon);
   }
   n.querySelector('.name')?.append(badges);
  }
 }
 const originalRows=[...routes[i].querySelectorAll('.method ol > li')];
 const clonedRows=[...clone.querySelectorAll('.method ol > li')];
 clonedRows.forEach((row,j)=>{
  const key=wildKey(d,originalRows[j]);const name=originalRows[j].querySelector('.name')?.textContent.trim()||'Pokémon';
  row.append(bindCheck(key,BB2_T("Marquer ")+name+BB2_T(" comme capturé"),row,'wild'));
 });
 window.bb2Wild?.enhanceExploreWild?.(clone);
 grid.append(clone);addPanel('wild',grid);
}
function trainerPanel(d){
 if(!d.trainers.length)return;
 const wrap=el('div','ex-trainer-wrap');
 const grid=el('div','ex-trainer-grid');
 if(window.bb2Trainers?.createExploreDisplayBar)wrap.append(window.bb2Trainers.createExploreDisplayBar(grid));
 wrap.append(grid);
 for(const r of d.trainers){
  if(!trainers[r.ref])continue;
  const card=el('div','ex-objective ex-trainer');
  if(r.shared)card.append(sharedNote(r));
  const clone=cleanClone(trainers[r.ref]);
  clone.querySelectorAll('.ml-hint').forEach(n=>n.remove());
  card.append(clone);
  if(window.bb2Trainers?.enhanceExploreCard)window.bb2Trainers.enhanceExploreCard(card);
  window.BB2MemoryLink?.addTrainerHint(card,r.key);
  card.append(bindCheck(r.key,BB2_T("Dresseur battu"),card,'trainers'));grid.append(card);
 }
 addPanel('trainers',wrap);
}
function itemPanel(d){
 if(!d.items.length)return;
 const grid=el('div','ex-item-grid');
 // Keep the checklist separate from repeatable and shop sources.
 const optional=el('div','ex-item-grid ex-optional-grid');
 for(const r of d.items){
  const card=el('article','ex-objective ex-item');
  const head=el('div','ex-item-head');
  const icon=el('span','ex-item-icon');
  if(r.icon){const im=el('img');im.src=r.icon;im.alt='';im.loading='lazy';icon.append(im);}
  const itemLabel=BB2_I18N.domain('items',r.title,r.title);
  const title=el('div','');title.append(el('strong','',itemLabel),el('small','ex-muted',BB2_I18N.domain('methods',r.method,r.method)+(r.quantity>1?' · ×'+r.quantity:'')));
  head.append(icon,title);card.append(head);
  if(r.shared)card.append(sharedNote(r));
  if(!r.guides?.length)card.append(el('p','ex-muted',BB2_I18N.domain('zoneTexts',r.place,BB2_I18N.domain('locations',r.place,r.place))));
  for(const g of r.guides||[]){
   const detail=el('div','ex-item-source');
   if(g.condition)detail.append(el('strong','ex-condition',BB2_I18N.domain('conditions',g.condition,g.condition)));
   detail.append(el('p','',BB2_I18N.domain('zoneTexts',g.text,g.text)));
   if(g.image){const img=el('img','ex-shot');img.src=g.image;img.alt=BB2_T("Emplacement : ")+itemLabel;img.loading='lazy';detail.append(img);}
   card.append(detail);
  }
  if(/^item:module-(aqua|cryo):/.test(r.key))card.append(el('p','ex-muted',BB2_I18N.t('update111.drives')));
  if(r.optional){card.append(el('small','ex-muted',BB2_T("Source facultative · hors progression")));optional.append(card);}
  else{card.append(bindCheck(r.key,BB2_T("Objet récupéré"),card,'items'));grid.append(card);}
 }
 const body=el('div','ex-panel-body');body.append(grid);
 if(optional.childElementCount){
  const extra=el('details','ex-optional');extra.append(el('summary','', BB2_T("Achats et objets renouvelables (")+optional.childElementCount+')'),optional);
  body.append(extra);
 }
 addPanel('items',body);
}
function tmPanel(d){
 if(!d.tms.length)return;
 const grid=el('div','ex-item-grid');
 for(const r of d.tms){
  const card=el('article','ex-objective ex-item');
  const head=el('div','ex-item-head');
  const icon=el('span','ex-item-icon');
  const old=tms[r.ref]?.querySelector('.kicon img');if(old)icon.append(old.cloneNode(true));
  const title=el('div');title.append(el('strong','',r.localizedTm?r.title:BB2_I18N.domain('items',r.title,r.title)),el('small','ex-muted',r.localizedTm?r.method:BB2_I18N.domain('methods',r.method,r.method)));
  head.append(icon,title);card.append(head);
  if(r.shared)card.append(sharedNote(r));
  card.append(el('p','',r.localizedTm?r.detail:BB2_I18N.domain('zoneTexts',r.detail,r.detail)),bindCheck(r.key,BB2_T("CT/CS récupérée"),card,'tms'));
  grid.append(card);
 }
 addPanel('tms',grid);
}
function legendPanel(d){
 if(!d.legends.length)return;
 const grid=el('div','ex-legend-grid legends');
 for(const r of d.legends){
  const source=legends[r.ref];if(!source)continue;
  const card=cleanClone(source);card.classList.add('ex-objective');
  if(r.shared)card.append(sharedNote(r));
  card.append(bindCheck(r.key,BB2_T("Pokémon capturé"),card,'legends'));grid.append(card);
 }
 addPanel('legends',grid);
}
function refresh(){
 if(active===null)return;
 for(const [k,inputs] of controls)for(const input of inputs){
  input.checked=done(k);
  input.disabled=autoDone(k)&&!manualDone(k);
  if(k.startsWith('trainer:')||k.startsWith('item:')||k.startsWith('tm:')){
    const automatic=autoDone(k);
    const label=k.startsWith('trainer:')?BB2_T("Dresseur battu"):k.startsWith('tm:')?BB2_T("CT/CS récupérée"):BB2_T("Objet récupéré");
    const detail=BB2_I18N.t("zones.confirmed_by_the_imported_save");

    input.title=automatic?detail:'';
    input.setAttribute('aria-label',
     automatic?label+' — '+detail:label);

    if(input.nextElementSibling){
     input.nextElementSibling.textContent=
      label+(automatic?' · Auto':'');
    }
   }else{
    input.title=input.disabled?BB2_T("Capturé dans le Pokédex"):(autoDone(k)?BB2_T("Capture également confirmée dans le Pokédex"):'');
   }
 }
 for(const u of units){
  const k=zoneDex.get(u.key);
  if(k&&(u.cat==='wild'||u.cat==='legends')){
   const target=u.cat==='wild'?u.unit.querySelector('.name'):u.unit.querySelector('.lname');
   if(target){
    let badge=target.querySelector('.pf-zone-owned');
    if(!badge){badge=el('small','pf-zone-owned');target.append(badge);}
    const status=(u.cat==='wild'&&done(u.key))?'':(window.bb2Profile?.zoneStatus(k,u.cat==='legends')||'');
    badge.textContent=status;badge.hidden=!status;
   }
  }
  const wasDone=u.unit.classList.contains('ex-done');
  const isNowDone=done(u.key);
  u.unit.classList.toggle('ex-done',isNowDone);
  if(u.cat==='trainers'&&wasDone!==isNowDone){
   const tr=u.unit.querySelector('.trainer');
   if(tr){
    tr.classList.remove('is-expanded');
    const fb=tr.querySelector('.tr-fold-btn');
    if(fb){fb.setAttribute('aria-expanded','false');fb.textContent='▸';}
   }
  }
  u.unit.hidden=(onlyMissing||(onlyWildMissing&&u.cat==='wild'))&&isNowDone;
 }
 // Hide empty encounter methods while filtering, but preserve alternate-method explanations otherwise.
 for(const m of main.querySelectorAll('.ex-wild-grid .method')){
  const rows=[...m.querySelectorAll('ol > li')];
  m.hidden=m.dataset.wlMerged==='1'||((onlyMissing||onlyWildMissing)&&rows.length>0&&rows.every(r=>r.hidden));
 }
 for(const cat of Object.keys(panels)){
  const keys=[...new Set(units.filter(u=>u.cat===cat).map(u=>u.key))],n=keys.filter(done).length;
  // Hide the entire completed category, not just its individual objectives.
  // Categories containing only optional information remain accessible.
  panels[cat].box.hidden=onlyMissing&&keys.length>0&&n===keys.length;
  panels[cat].count.textContent=n+' / '+keys.length;
  const stat=summary.stats.querySelector('[data-stat="'+cat+'"]');
  if(stat)stat.querySelector('strong').textContent=n+' / '+keys.length;
 }
 const keys=keySets[active],n=keys.filter(done).length,percent=keys.length?Math.round(n/keys.length*100):0;
 summary.pct.textContent=percent+' %';summary.bar.value=percent;
 summary.bar.setAttribute('aria-label',BB2_T("Progression de la zone : ")+percent+' %');
 summary.number.textContent=n+' / '+keys.length+BB2_T(" objectifs terminés")+(keys.length&&n===keys.length?BB2_T(" · Zone complétée !"):'');
 refreshLaunchers();
}
function rememberExploreFilters(){try{localStorage.setItem('bb2-explore-filters-v1',JSON.stringify({all:onlyMissing,wild:onlyWildMissing}));}catch{}}
let openingZone=false;
async function open(i,button,key){
 if(active!==null||openingZone)return false;
 if(canonicalIndex(i)!==i){i=canonicalIndex(i);button=launchers[i];}
 if(data[i].trainers.length&&!window.BB2Lazy.isLoaded('trainers')){
  openingZone=true;button.disabled=true;
  try{await window.BB2Lazy.ensure('trainers');}
  catch{alert(BB2_I18N.t("zones.unable_to_load_trainers_please_try_again"));return false;}
  finally{openingZone=false;button.disabled=false;}
  if(wild.hidden||active!==null)return false;
 }

 active=i;try{const f=JSON.parse(localStorage.getItem('bb2-explore-filters-v1')||'{}');onlyMissing=f.all===true;onlyWildMissing=f.wild===true;}catch{onlyMissing=false;onlyWildMissing=false;}controls=new Map();units=[];panels={};
 const d=data[i];saved={x:wild.scrollLeft,y:window.scrollY,focus:button,bars:[...document.querySelectorAll('[data-for]')].map(a=>[a,a.hidden])};
 // Keep source elements untouched (including search and story filters).
 wild.hidden=true;for(const [a] of saved.bars)a.hidden=true;
 main.replaceChildren();main.hidden=false;
 const top=el('div','ex-top'),back=btn(BB2_T("← Retour aux rencontres sauvages"));back.addEventListener('click',()=>close(true));top.append(back);
 const heading=el('h1','',BB2_I18N.domain('locations',d.name,d.name)+(d.parts>1?BB2_T(" · Secteur ")+(routes[i].dataset.wlPart||d.part)+'/'+(routes[i].dataset.wlParts||d.parts):''));
 top.append(heading,el('p','ex-muted',phases[routes[i].dataset.phase]||''));main.append(top);
 const dashboard=el('section','ex-dashboard');
 const line=el('div','ex-progress-head');const pct=el('strong','ex-pct');line.append(el('strong','',BB2_T("Progression de la zone")),pct);
 const bar=el('progress','ex-progress');bar.max=100;
 const number=el('p','ex-muted'),stats=el('div','ex-stats');
 dashboard.append(line,bar,number,stats);main.append(dashboard);
 const actions=el('div','ex-actions'),label=el('label','ex-toggle'),missing=el('input');missing.type='checkbox';missing.checked=onlyMissing;
 label.append(missing,el('span','',BB2_T("Masquer les objectifs terminés")));
 missing.addEventListener('change',()=>{onlyMissing=missing.checked;rememberExploreFilters();refresh();});
 const reset=btn(BB2_T("Réinitialiser la zone"),'ex-btn ex-reset');
 reset.addEventListener('click',()=>{
  if(!confirm(BB2_T("Réinitialiser les coches manuelles de cette fiche ? Les captures confirmées dans le Pokédex resteront cochées. Les objectifs partagés avec d’autres secteurs seront également réinitialisés.")))return;
  for(const k of keySets[i])setManualDone(k,false);save();refresh();
 });
 const wildLabel=el('label','ex-toggle'),wildMissing=el('input');wildMissing.type='checkbox';wildMissing.checked=onlyWildMissing;
 wildLabel.append(wildMissing,el('span','',BB2_I18N.t('companion.missing_wild')));
 wildMissing.addEventListener('change',()=>{onlyWildMissing=wildMissing.checked;rememberExploreFilters();refresh();});
 actions.append(label,wildLabel,reset);main.append(actions,headerNote(d));
 wildPanel(i,d);trainerPanel(d);itemPanel(d);tmPanel(d);legendPanel(d);
 for(const cat of Object.keys(panels)){
  const a=el('div','ex-stat');a.dataset.stat=cat;a.append(el('span','ex-muted',categoryNames[cat]),el('strong'));stats.append(a);
 }
 const status=el('p','ex-save');main.append(status);
 summary={pct,bar,number,stats,status};updateStorageStatus();refresh();
 const target=key&&units.find(u=>u.key===key&&!u.unit.hidden);
 if(target){
  panels[target.cat].box.open=true;
  target.unit.tabIndex=-1;
  target.unit.focus({preventScroll:true});
  target.unit.scrollIntoView({block:'center'});
 }else{window.scrollTo(0,0);back.focus({preventScroll:true});}
 return true;
}
function close(restore){
 if(active===null)return;
 const old=saved;main.hidden=true;main.replaceChildren();active=null;saved=null;summary=null;controls.clear();units=[];panels={};
 for(const [a,hidden] of old.bars)a.hidden=hidden;
 wild.hidden=false;
 if(restore){
  const snap=wild.style.scrollSnapType;wild.style.scrollSnapType='none';
  wild.scrollLeft=old.x;window.scrollTo(0,old.y);
  requestAnimationFrame(()=>{wild.scrollLeft=old.x;window.scrollTo(0,old.y);wild.style.scrollSnapType=snap;old.focus.focus({preventScroll:true});window.dispatchEvent(new Event('resize'));});
 }
 if(!restore){wild.scrollLeft=old.x;window.scrollTo(0,old.y);}
 window.dispatchEvent(new Event('bb2-zone-close'));
}
document.addEventListener('click',e=>{
 const tab=e.target.closest('[data-tab]');
 if(active!==null&&tab){
  if(tab.dataset.tab==='wild'){e.preventDefault();e.stopImmediatePropagation();close(true);}
  else close(false);
 }
},true);
document.addEventListener('keydown',e=>{if(active!==null&&e.key==='Escape'){e.preventDefault();close(true);}});
window.addEventListener('bb2-profile-progress',()=>{if(active===null)refreshLaunchers();else refresh();});
 window.dispatchEvent(new Event('bb2-zone-progress'));
window.addEventListener('storage',e=>{if(e.key===STORAGE){try{progress=JSON.parse(e.newValue||'{}')||{};}catch{}if(!window.bb2Profile){if(active===null)refreshLaunchers();else refresh();}window.dispatchEvent(new Event('bb2-zone-progress'));}});
})();
