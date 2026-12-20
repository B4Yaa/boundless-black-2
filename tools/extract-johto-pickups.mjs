// BB2 v1.1.0, BB2-ROM-Extractor 6.3.0 "events" output. Keep private dumps outside docs.
// node tools/extract-johto-pickups.mjs <FR-events> [EN-events] > pickups.json
import fs from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

// Map headers matched via the encounter tables. Shared water tables use the
// land encounters to distinguish sectors. Include linked rooms with no wilds.
export const maps=
{
 "oliville-1": [1024, 1025],
 "route-39-1": [1046],
 "route-40-1": [1061],
 "route-41-1": [1080],
 "irisia-1": [1079],
 "route-47-1": [1246],
 "grotte-falaise-1": [1247],
 "route-48-1": [1228],
 "route-38-1": [1045],
 "rosalia-1": [1044],
 "tour-cendree-1": [1092],
 "tour-cendree-2": [1093],
 "tour-carillon-1": [1207, 1208, 1209, 1210, 1211, 1212, 1213, 1214, 1215],
 "route-37-1": [1043],
 "route-36-1": [1042],
 "mauville-1": [1034],
 "tour-chetiflor-1": [1107, 1108],
 "tour-chetiflor-2": [1109],
 "route-31-1": [1033],
 "antre-noir-1": [1225],
 "antre-noir-2": [1227],
 "route-30-1": [1032],
 "route-29-1": [1027],
 "route-32-1": [1036],
 "ruines-d-alpha-1": [1049],
 "ruines-d-alpha-2": [1257, 1264, 1265, 1266, 1267],
 "caves-jumelles-1": [1113],
 "caves-jumelles-2": [1114],
 "caves-jumelles-3": [1115],
 "route-33-1": [1037],
 "puits-ramoloss-1": [1122, 1123, 1124],
 "bois-aux-chenes-1": [1120],
 "route-34-1": [1039],
 "route-35-1": [1041],
 "parc-naturel-1": [1129],
 "route-42-1": [1050],
 "mont-creuset-1": [1204],
 "mont-creuset-2": [1222],
 "mont-creuset-3": [1223],
 "mont-creuset-4": [1224],
 "route-43-1": [1052],
 "lac-colere-1": [1053],
 "route-44-1": [1054],
 "ebenelle-1": [1055],
 "antre-du-dragon-1": [1182],
 "route-45-1": [1168],
 "route-46-1": [1048],
 "route-27-1": [1178],
 "chutes-tohjo-1": [1218],
 "route-26-1": [1179],
 "route-victoire-johto-1": [1219, 1220],
 "route-victoire-johto-2": [1221],
 "route-28-1": [1234],
 "mont-argente-1": [617],
 "mont-argente-1f-1": [622],
 "mont-argente-contreforts-1": [623],
 "mont-argente-salle-a-1": [624],
 "mont-argente-salle-b-1": [625],
 "mont-argente-3f-1": [621],
 "mont-argente-versants-1": [620],
 "mont-argente-grotte-1": [619],
 "portail-falaise-1": [1184],
 "route-de-glace-1": [1238, 1239, 1241],
 "route-de-glace-2": [1240],
 "tourb-iles-1": [1249, 1250],
 "tourb-iles-2": [1251, 1252]
};
const machines=new Set([1027,1031,1039,1042,1045,1099]);
const word=hex=>Buffer.from(hex,'hex').readUInt16LE();
function localScript(buf,script){
 const pos=4*(script-1);
 if(pos<0||pos+4>buf.length||pos>=buf.readUInt32LE(0)+2)return '';
 // Relative pointers can be out of order. Only inspect the command prefix.
 const start=pos+4+buf.readUInt32LE(pos);
 return buf.subarray(start,start+24).toString('hex');
}
export function extract(dir){
 const read=name=>JSON.parse(fs.readFileSync(resolve(dir,name+'.json'),'utf8'));
 const headers=read('map_scripts').zones,events=read('map_events').entries,scripts=read('scripts_raw').entries;
 const rows=[];
 for(const [zone,ids] of Object.entries(maps))for(const map of ids){
  const header=headers[map],ev=events[header.entityId],buf=Buffer.from(scripts[header.scriptId].rawHex,'hex');
  let calls=0;
  for(const entry of [...ev.npcs,...ev.interactables,...ev.triggers]){
   const {scriptId:script,x,z,spawnFlag,modelId}=entry,code=localScript(buf,script);
   // Lock, set item + quantity, call common script 7400 (ball), or
   // set item + quantity + event flag, call common script 2811 (hidden).
   const ball=/^2e0028000c80(....)28000d80(....)1c00e81c/.exec(code);
   const secret=/^2e0028000080(....)28000180(....)28000280(....)1c00fb0a/.exec(code);
   let itemId,flag,quantity;
   if(ball||secret){
    calls++;
    const match=ball||secret;
    itemId=word(match[1]);quantity=word(match[2]);flag=secret?word(secret[3]):spawnFlag;
    if(ball)assert.equal(modelId,110);
    if(machines.has(itemId))continue; // Already covered by the TM checklist.
    assert(itemId>0&&itemId<1024);
   }else if(map===625&&script===7394&&spawnFlag===12542){
    // Mt. Silver room B uses the standard terrain table (Tyranitarite).
    itemId=652;quantity=1;flag=spawnFlag;
   }else{
    assert.notEqual(modelId,110,'Unrecognized ball on map '+map);
    continue;
   }
   rows.push({zone,quantity,pickup:{map,script,itemId,flag,x,z,hidden:!!secret}});
  }
  assert.equal(calls,(buf.toString('hex').match(/1c00(?:e81c|fb0a)/g)||[]).length,'Unmatched pickup call on map '+map);
 }
 return rows.sort((a,b)=>a.pickup.flag-b.pickup.flag);
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [dir,...others]=process.argv.slice(2);
 assert(dir,'Provide at least one extracted events directory');
 const rows=extract(dir);
 for(const other of others)assert.deepEqual(extract(other),rows);
 console.log(JSON.stringify(rows,null,2));
}
