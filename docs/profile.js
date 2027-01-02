/* Player profile — separate from the existing per-location checklist. */
(()=>{
'use strict';
const data=BB2Core.getDex().mons;
const byKey=new Map(data.map(m=>[m.k,m]));
const byName=new Map(data.flatMap(m=>[m.n,m.frName].filter(Boolean).map(n=>[n.normalize('NFC').toLowerCase(),m.k])));
const sid=k=>Number(k.split('-')[0]);
const bases=data.filter(m=>m.k.endsWith('-0'));
const known=new Set(bases.map(m=>sid(m.k)));
// Regional identities are stable ROM keys, independent of interface language.
// Galarian Darmanitan Zen Mode is the same permanent identity as standard Galarian Darmanitan.
const livingRegional=new Set(["19-1","20-1","26-1","27-1","28-1","37-1","38-1","50-1","51-1","52-1","52-2","53-1","58-1","59-1","74-1","75-1","76-1","77-1","78-1","79-1","80-1","83-1","88-1","89-1","100-1","101-1","103-1","105-1","110-1","122-1","128-1","128-2","128-3","144-1","145-1","146-1","157-1","194-1","199-1","211-1","215-1","222-1","263-1","264-1","503-1","549-1","554-1","555-2","562-1","570-1","571-1","618-1","628-1","875-1","876-1","951-1","975-1"]);
const livingCatalogue=data.filter(m=>m.k.endsWith('-0')||livingRegional.has(m.k)).map(m=>({key:m.k,dex:m.d})).sort((a,b)=>a.dex-b.dex||Number(a.key.split('-')[1])-Number(b.key.split('-')[1]));
// The profile metric counts distinct National Dex numbers, not sorting targets.
const livingNational=new Map(data.filter(m=>m.k.endsWith('-0')).map(m=>[sid(m.k),m.d]));
function livingCount(imported){
 if(!imported||imported.boxesRead!==40||imported.partyRead!==true||imported.unrecognized>0||!Array.isArray(imported.boxMons)||!Array.isArray(imported.partyMons))return null;
 const owned=new Set();
 for(const m of [...imported.boxMons,...imported.partyMons]){if(!m||m.egg)continue;const dex=livingNational.get(m.id??sid(m.key||''));if(Number.isInteger(dex)&&dex>=1&&dex<=1025)owned.add(dex);}
 return owned.size;
}
const livingTitle={fr:'Progression du Living Dex',en:'Living Dex progress',it:'Progresso del Living Dex',es:'Progreso del Living Dex',ja:'リビング図鑑の進捗'}[window.BB2_LANG]||'Living Dex progress';
const livingHint={fr:'Espèces actuellement possédées (PC + équipe), un seul Pokémon par numéro national, toutes formes confondues. Les œufs et les doublons ne comptent pas.',en:'Currently owned species (PC + party), one per National Pokédex number regardless of form. Eggs and duplicates do not count.',it:'Specie attualmente possedute (PC + squadra), una per numero del Pokédex nazionale, indipendentemente dalla forma. Uova e doppioni esclusi.',es:'Especies que posees actualmente (PC + equipo), una por número de la Pokédex nacional, independientemente de la forma. No cuentan huevos ni duplicados.',ja:'現在所持しているポケモン（PC＋手持ち）。姿にかかわらず全国図鑑番号ごとに1匹として数え、タマゴと重複は除外。'}[window.BB2_LANG]||'PC + party';

const multi=new Set(data.filter(m=>!m.k.endsWith('-0')).map(m=>sid(m.k)));
const KEY='bb2-fr-profile-v1';
// RetroArch SRAM uses the raw BB2 save layout; no conversion or memory access.
const SAVE_EXTENSIONS=['.sav','.dsv','.srm'];
const isSaveName=f=>SAVE_EXTENSIONS.some(ext=>f.name.toLowerCase().endsWith(ext));
const isSaveSize=f=>/\.srm$/i.test(f.name)?f.size===1048576:[1048576,1048698].includes(f.size);
// Aura Break variants are treated as unavailable capture objectives in BB2.
// Credit their matching Power Construct form for checklist completion only.
const linkedCaptureForms=new Map([['1008-0','1008-2'],['1008-3','1008-1']]);
const linkedCaptureForm=k=>linkedCaptureForms.get(k)||null;
// Rotom can freely switch appliances in the Route 9 mall. Credit all six checklist
// entries from one captured Rotom, without fabricating exact-form or shiny evidence.
const rotomForms=new Set(['479-0','479-1','479-2','479-3','479-4','479-5']);
const isRotomForm=k=>rotomForms.has(k);
function rotomAutoCompleted(){return importCaught.has(479)||[...rotomForms].some(k=>confirmedKeys.has(k)||zoneKeys.has(k));}
function rotomCompleted(){return rotomAutoCompleted()||speciesOwned.has(479)||[...rotomForms].some(k=>owned(k));}
function rotomCompletionHint(){
 const labels={fr:'Formes interchangeables · Motisma obtenu',en:'Interchangeable forms · Rotom obtained',it:'Forme intercambiabili · Rotom ottenuto',es:'Formas intercambiables · Rotom obtenido',ja:'フォルムチェンジ可能・ロトム入手済み'};
 return labels[window.BB2_LANG]||labels.en;
}
function setRotomManual(value){
 // One manual control for the group. Imported or zone evidence remains authoritative.
 if(rotomAutoCompleted())return;
 for(const k of rotomForms)delete state.manual[k];
 delete state.legacySpecies[479];
 if(value)state.manual['479-0']=true;
}
// Shiny assets have the same native dimensions as the existing dex sprites.
const shinyAssetKeys=new Set(["1-0","10-0","100-0","100-1","1000-0","1001-0","1002-0","1003-0","1003-1","1004-0","1004-1","1005-0","1005-1","1006-0","1007-0","1008-0","1008-1","1008-2","1008-3","1008-4","1008-5","1009-0","101-0","101-1","1010-0","1011-0","1011-1","1012-0","1013-0","1013-1","1014-0","1015-0","1016-0","1017-0","1018-0","1019-0","102-0","1020-0","1021-0","1022-0","1023-0","1024-0","1025-0","1026-0","1027-0","1028-0","1029-0","103-0","103-1","1030-0","1030-1","1031-0","1032-0","1032-1","1033-0","1034-0","1035-0","1036-0","1037-0","1038-0","1039-0","104-0","1040-0","1041-0","1042-0","1043-0","1044-0","1045-0","1046-0","1046-1","1047-0","1048-0","1048-1","1048-2","1049-0","105-0","105-1","1050-0","1051-0","1051-1","1051-2","1051-3","1052-0","1053-0","1054-0","1054-1","1054-2","1054-3","1055-0","1056-0","1057-0","1058-0","1059-0","106-0","1060-0","1061-0","1062-0","1063-0","1064-0","1065-0","1065-1","1066-0","1067-0","1068-0","1069-0","107-0","1070-0","1071-0","1072-0","1073-0","1074-0","1075-0","1076-0","1077-0","1078-0","1079-0","108-0","1080-0","1081-0","1082-0","1083-0","1084-0","1084-1","1084-2","1085-0","109-0","11-0","110-0","110-1","111-0","112-0","113-0","114-0","115-0","115-1","116-0","117-0","118-0","119-0","12-0","12-1","120-0","121-0","122-0","122-1","123-0","124-0","125-0","126-0","127-0","127-1","128-0","128-1","128-2","128-3","129-0","13-0","130-0","130-1","131-0","131-1","132-0","133-0","133-1","134-0","135-0","136-0","137-0","138-0","139-0","14-0","140-0","141-0","142-0","142-1","143-0","143-1","144-0","144-1","145-0","145-1","146-0","146-1","147-0","148-0","149-0","15-0","15-1","150-0","150-1","150-2","151-0","152-0","153-0","154-0","155-0","156-0","157-0","157-1","158-0","159-0","16-0","160-0","161-0","162-0","163-0","164-0","165-0","166-0","167-0","168-0","169-0","17-0","170-0","171-0","172-0","173-0","174-0","175-0","176-0","177-0","178-0","179-0","18-0","18-1","180-0","181-0","181-1","182-0","183-0","184-0","185-0","186-0","187-0","188-0","189-0","19-0","19-1","190-0","191-0","192-0","193-0","194-0","194-1","195-0","196-0","197-0","198-0","199-0","199-1","2-0","20-0","20-1","200-0","201-0","202-0","203-0","204-0","205-0","206-0","207-0","208-0","208-1","209-0","21-0","210-0","211-0","211-1","212-0","212-1","213-0","214-0","214-1","215-0","215-1","216-0","217-0","218-0","219-0","22-0","220-0","221-0","222-0","222-1","223-0","224-0","225-0","226-0","227-0","228-0","229-0","229-1","23-0","230-0","231-0","232-0","233-0","234-0","235-0","236-0","237-0","238-0","239-0","24-0","240-0","241-0","242-0","243-0","244-0","245-0","246-0","247-0","248-0","248-1","249-0","25-0","25-1","25-10","25-11","25-12","25-13","25-14","25-15","25-2","25-3","25-4","25-5","25-6","25-7","25-8","25-9","250-0","251-0","252-0","253-0","254-0","254-1","255-0","256-0","257-0","257-1","258-0","259-0","26-0","26-1","26-2","26-3","260-0","260-1","261-0","262-0","263-0","263-1","264-0","264-1","265-0","266-0","267-0","268-0","269-0","27-0","27-1","270-0","271-0","272-0","273-0","274-0","275-0","276-0","277-0","278-0","279-0","28-0","28-1","280-0","281-0","282-0","282-1","283-0","284-0","285-0","286-0","287-0","288-0","289-0","29-0","290-0","291-0","292-0","293-0","294-0","295-0","296-0","297-0","298-0","299-0","3-0","3-1","3-2","30-0","300-0","301-0","302-0","302-1","303-0","303-1","304-0","305-0","306-0","306-1","307-0","308-0","308-1","309-0","31-0","310-0","310-1","311-0","312-0","313-0","314-0","315-0","316-0","317-0","318-0","319-0","319-1","32-0","320-0","321-0","322-0","323-0","323-1","324-0","325-0","326-0","327-0","328-0","329-0","33-0","330-0","331-0","332-0","333-0","334-0","334-1","335-0","336-0","337-0","338-0","339-0","34-0","340-0","341-0","342-0","343-0","344-0","345-0","346-0","347-0","348-0","349-0","35-0","350-0","351-0","351-1","351-2","351-3","352-0","353-0","354-0","354-1","355-0","356-0","357-0","358-0","359-0","359-1","36-0","360-0","361-0","362-0","362-1","363-0","364-0","365-0","366-0","367-0","368-0","369-0","37-0","37-1","370-0","371-0","372-0","373-0","373-1","374-0","375-0","376-0","376-1","377-0","378-0","379-0","38-0","38-1","380-0","380-1","381-0","381-1","382-0","382-1","383-0","383-1","384-0","384-1","385-0","386-0","386-1","386-2","386-3","387-0","388-0","389-0","39-0","390-0","391-0","392-0","393-0","394-0","395-0","396-0","397-0","398-0","398-1","399-0","4-0","40-0","400-0","401-0","402-0","403-0","404-0","405-0","406-0","407-0","408-0","409-0","41-0","410-0","411-0","412-0","413-0","413-1","413-2","414-0","415-0","416-0","417-0","418-0","419-0","42-0","420-0","421-0","422-0","423-0","424-0","425-0","426-0","427-0","428-0","428-1","429-0","43-0","430-0","431-0","432-0","433-0","434-0","435-0","436-0","437-0","438-0","439-0","44-0","440-0","441-0","442-0","443-0","444-0","445-0","445-1","446-0","447-0","448-0","448-1","449-0","45-0","450-0","451-0","452-0","453-0","454-0","455-0","456-0","457-0","458-0","459-0","46-0","460-0","460-1","461-0","462-0","463-0","464-0","465-0","466-0","467-0","468-0","469-0","47-0","470-0","471-0","472-0","473-0","474-0","475-0","475-1","476-0","477-0","478-0","479-0","479-1","479-2","479-3","479-4","479-5","48-0","480-0","481-0","482-0","483-0","483-1","484-0","484-1","485-0","486-0","487-0","487-1","488-0","489-0","49-0","490-0","491-0","491-1","492-0","492-1","493-0","493-17","494-0","495-0","496-0","497-0","498-0","499-0","5-0","50-0","50-1","500-0","501-0","502-0","503-0","503-1","504-0","505-0","506-0","507-0","508-0","509-0","51-0","51-1","510-0","511-0","512-0","513-0","514-0","515-0","516-0","517-0","518-0","519-0","52-0","52-1","52-2","52-3","520-0","521-0","522-0","523-0","524-0","525-0","526-0","527-0","528-0","529-0","53-0","53-1","530-0","531-0","531-1","532-0","533-0","534-0","535-0","536-0","537-0","538-0","539-0","54-0","540-0","541-0","542-0","543-0","544-0","545-0","545-1","546-0","547-0","548-0","549-0","549-1","55-0","550-0","550-1","550-2","551-0","552-0","553-0","554-0","554-1","555-0","555-1","555-2","555-3","556-0","557-0","558-0","559-0","56-0","560-0","560-1","561-0","562-0","562-1","563-0","564-0","565-0","566-0","567-0","568-0","569-0","569-1","57-0","570-0","570-1","571-0","571-1","572-0","573-0","574-0","575-0","576-0","577-0","578-0","579-0","58-0","58-1","580-0","581-0","582-0","583-0","584-0","585-0","586-0","587-0","588-0","589-0","59-0","59-1","590-0","591-0","592-0","593-0","594-0","595-0","596-0","597-0","598-0","599-0","6-0","6-1","6-2","6-3","60-0","600-0","601-0","602-0","603-0","604-0","604-1","605-0","606-0","607-0","608-0","609-0","61-0","610-0","611-0","612-0","613-0","614-0","615-0","616-0","617-0","618-0","618-1","619-0","62-0","620-0","621-0","622-0","623-0","624-0","625-0","626-0","627-0","628-0","628-1","629-0","63-0","630-0","631-0","632-0","633-0","634-0","635-0","636-0","637-0","638-0","639-0","64-0","640-0","641-0","641-1","642-0","642-1","643-0","644-0","645-0","645-1","646-0","646-1","646-2","647-0","648-0","648-1","649-0","65-0","65-1","66-0","67-0","68-0","68-1","69-0","7-0","70-0","71-0","710-0","711-0","712-0","712-3","713-0","714-0","715-0","716-0","717-0","717-5","718-0","719-0","72-0","720-0","721-0","722-0","723-0","723-1","724-0","724-1","724-2","725-0","726-0","727-0","728-0","729-0","73-0","730-0","731-0","732-0","733-0","734-0","735-0","736-0","737-0","738-0","738-1","739-0","74-0","74-1","740-0","741-0","742-0","743-0","744-0","744-1","745-0","746-0","747-0","748-0","749-0","75-0","75-1","750-0","751-0","752-0","753-0","754-0","755-0","756-0","757-0","757-1","758-0","759-0","76-0","76-1","760-0","761-0","761-1","762-0","763-0","764-0","765-0","766-0","767-0","768-0","769-0","77-0","77-1","770-0","771-0","772-0","773-0","774-0","775-0","776-0","777-0","778-0","779-0","78-0","78-1","780-0","781-0","782-0","783-0","784-0","785-0","786-0","786-1","787-0","788-0","789-0","79-0","79-1","790-0","791-0","792-0","793-0","794-0","795-0","795-1","796-0","797-0","798-0","799-0","8-0","80-0","80-1","80-2","800-0","801-0","802-0","802-1","803-0","804-0","805-0","806-0","807-0","808-0","809-0","81-0","810-0","811-0","812-0","813-0","814-0","815-0","816-0","816-1","817-0","818-0","819-0","82-0","820-0","821-0","822-0","823-0","824-0","825-0","826-0","827-0","828-0","828-1","829-0","83-0","83-1","830-0","830-1","830-2","831-0","832-0","833-0","834-0","835-0","836-0","837-0","838-0","839-0","84-0","840-0","841-0","842-0","842-1","843-0","844-0","845-0","846-0","846-1","847-0","848-0","849-0","85-0","850-0","851-0","852-0","852-1","853-0","854-0","855-0","856-0","856-1","857-0","858-0","859-0","86-0","860-0","861-0","862-0","863-0","864-0","864-1","865-0","865-1","865-2","866-0","867-0","868-0","868-1","868-2","868-3","869-0","87-0","870-0","871-0","872-0","873-0","873-1","874-0","875-0","875-1","876-0","876-1","877-0","877-1","878-0","879-0","88-0","88-1","880-0","881-0","882-0","883-0","884-0","885-0","886-0","887-0","888-0","889-0","889-1","89-0","89-1","890-0","890-1","891-0","892-0","893-0","894-0","895-0","896-0","897-0","898-0","899-0","9-0","9-1","9-2","90-0","900-0","901-0","902-0","903-0","903-1","904-0","905-0","906-0","907-0","908-0","909-0","91-0","910-0","911-0","912-0","912-1","913-0","914-0","914-1","915-0","916-0","917-0","918-0","919-0","92-0","920-0","921-0","921-1","922-0","923-0","924-0","925-0","926-0","927-0","928-0","929-0","929-1","929-2","929-3","93-0","930-0","930-1","930-2","930-3","931-0","932-0","932-1","933-0","934-0","935-0","936-0","937-0","938-0","938-1","939-0","939-1","94-0","94-1","94-2","940-0","941-0","941-1","941-2","941-3","941-4","941-5","942-0","943-0","944-0","945-0","945-1","946-0","947-0","948-0","948-1","949-0","95-0","950-0","951-0","951-1","952-0","953-0","954-0","955-0","956-0","957-0","958-0","959-0","96-0","960-0","961-0","962-0","962-1","962-2","962-3","963-0","964-0","965-0","966-0","967-0","967-1","968-0","969-0","97-0","970-0","970-1","970-10","970-11","970-12","970-13","970-14","970-15","970-16","970-17","970-2","970-3","970-4","970-5","970-6","970-7","970-8","970-9","971-0","972-0","973-0","974-0","975-0","975-1","976-0","977-0","978-0","979-0","98-0","980-0","981-0","982-0","983-0","984-0","985-0","986-0","987-0","987-1","988-0","989-0","99-0","99-1","990-0","990-1","991-0","992-0","993-0","994-0","995-0","996-0","997-0","998-0","999-0"]);
for(let i=1;i<=16;i++)shinyAssetKeys.add('493-'+i);
const empty=()=>({version:2,imported:null,manual:{},legacySpecies:{},badgeProfiles:{},huntClaims:{}});
 // Hunt declarations never enter the save reader's confirmed shiny arrays.
 const huntIdentity=x=>x?.trainer&&x.trainerId!=null?JSON.stringify([x.trainer,x.trainerId]):null;
 function validHuntClaims(xs){
  const out={};
  for(const [id,c] of Object.entries(xs||{})){
   if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!c||!byKey.has(c.key)||!['pending','confirmed','rejected'].includes(c.status)||!Number.isFinite(c.at))continue;
   out[id]={key:c.key,trainer:typeof c.trainer==='string'?c.trainer:null,at:c.at,baseline:Number.isFinite(c.baseline)?c.baseline:0,status:c.status};
  }
  return out;
 }
 function declareHuntShiny(key,id){
  if(!byKey.has(key)||typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id))return null;
  if(Object.prototype.hasOwnProperty.call(state.huntClaims,id))return state.huntClaims[id].status;
  state.huntClaims[id]={key,trainer:huntIdentity(state.imported),at:Date.now(),baseline:state.imported?.fileModifiedAt||0,status:'pending'};
  persist();refresh(true);return 'pending';
 }
 function reconcileHuntShinies(f,decoded){
  const identity=huntIdentity(decoded);
  if(!identity||decoded.boxesRead!==40||!decoded.partyRead||!Array.isArray(decoded.shinyForms)||!Array.isArray(decoded.shinySpecies))return;
  const exact=new Set(validKeys(decoded.shinyForms)),modified=Number(f.lastModified);
  if(!Number.isFinite(modified))return;
  for(const c of Object.values(state.huntClaims)){
   if(c.status!=='pending'||(c.trainer&&c.trainer!==identity)||modified<=c.baseline)continue;
   // Ignore old imports and repeated reads of the pre-declaration save.
   // Allow two seconds for filesystem timestamp precision.
   if(modified<c.at-2000&&!exact.has(c.key))continue;
   c.trainer=identity;c.status=exact.has(c.key)?'confirmed':'rejected';
  }
 }
const formLabels={base:BB2_T("Formes classiques"),alola:BB2_T("Formes d’Alola"),galar:BB2_T("Formes de Galar"),hisui:BB2_T("Formes de Hisui"),paldea:BB2_T("Formes de Paldea"),mega:BB2_T("Méga-Évolutions"),gigamax:BB2_T("Gigamax"),other:BB2_T("Autres formes")};
const formKind=m=>{
 const formName=m.frName||m.n;
 if(m.k.endsWith('-0'))return 'base';
 if(/^Méga[- ]/i.test(formName))return 'mega';
 if(/Gigamax/i.test(formName))return 'gigamax';
 if(!/Casquette/i.test(formName)){
  for(const [k,pattern] of [['alola',/d['’]Alola(?:$|[ (])/i],['galar',/de Galar(?:$|[ (])/i],['hisui',/de Hisui(?:$|[ (])/i],['paldea',/de Paldea(?:$|[ (])/i]])if(pattern.test(formName))return k;
 }
 return 'other';
};
const forms=data.filter(m=>formKind(m)!=='base');
// BB2 v1.0.9: ROM item IDs -> exact temporary battle forms.
// A shared stone completes all forms it enables; Rayquaza has no mapped stone.
const battleFormGemIds=new Map(Object.entries({"94-1":639,"282-1":640,"181-1":641,"3-1":642,"6-1":643,"9-1":644,"150-1":645,"150-2":646,"257-1":647,"308-1":648,"229-1":649,"306-1":650,"354-1":651,"248-1":652,"212-1":653,"127-1":654,"142-1":655,"448-1":656,"460-1":657,"115-1":658,"130-1":659,"359-1":660,"6-2":661,"65-1":662,"214-1":663,"303-1":664,"310-1":665,"445-1":666,"380-1":667,"381-1":668,"260-1":669,"254-1":670,"302-1":671,"334-1":672,"475-1":673,"531-1":674,"376-1":675,"319-1":676,"80-2":677,"208-1":678,"18-1":679,"362-1":680,"967-1":681,"323-1":682,"428-1":683,"373-1":684,"15-1":685,"36-1":686,"71-1":687,"121-1":688,"149-1":689,"154-1":690,"160-1":691,"227-1":692,"478-1":693,"485-1":694,"491-1":695,"500-1":696,"530-1":697,"545-1":698,"560-1":699,"604-1":700,"609-1":701,"811-1":702,"814-1":703,"712-1":704,"802-1":705,"717-6":706,"816-1":707,"948-1":708,"738-1":709,"922-1":710,"1008-5":711,"946-1":712,"1032-1":713,"864-1":714,"26-2":715,"26-3":716,"358-1":717,"359-2":718,"398-1":719,"445-2":720,"448-2":721,"623-1":722,"868-2":723,"868-3":723,"908-1":724,"742-1":725,"1013-1":726,"921-1":727,"1005-1":728,"941-3":729,"941-4":729,"941-5":729,"852-1":730,"25-15":850,"68-1":851,"143-1":852,"133-1":853,"6-3":854,"12-1":855,"3-2":856,"9-2":857,"52-3":858,"94-2":859,"99-1":860,"131-1":861,"569-1":862,"1046-1":863,"987-1":864,"912-1":865,"990-1":866,"757-1":867,"889-1":868,"744-1":869,"786-1":870,"795-1":871,"842-1":872,"932-1":873,"846-1":874,"856-1":875,"828-1":876,"830-2":877,"962-2":878,"962-3":878,"914-1":879}));
// Item-dependent types are derived from the obtained base and CURRENT bag contents.
// IDs are from the BB2 ROM team-names catalogue, in the engine's type order.
const typePlateIds=[303,306,304,305,309,308,310,313,298,299,301,300,307,302,311,312,798];
const typeFormItems=new Map(typePlateIds.flatMap((id,i)=>[['493-'+(i+1),id],['970-'+(i+1),781+i]]));
function typeFormBase(k){return k?.split('-')[0]+'-0';}
function typeFormBag(imported){
 if(imported?.itemBagRead!==true)return new Set();
 return new Set([...(Array.isArray(imported.itemBagIds)?imported.itemBagIds:[]),...(imported.live===true&&Array.isArray(imported.liveBagIds)?imported.liveBagIds:[])]);
}
let typeFormBagIds=new Set();
function typeFormCompleted(k){return typeFormItems.has(k)&&owned(typeFormBase(k))&&typeFormBagIds.has(typeFormItems.get(k));}
function typeFormHint(k){
 const messages={fr:['Pokémon de base non obtenu','Objet absent du sac','Pokémon de base + objet dans le sac','Importez une sauvegarde pour vérifier le sac'],en:['Base Pokémon not obtained','Item missing from bag','Base Pokémon + item in bag','Import a save to verify the bag'],it:['Pokémon base non ottenuto','Strumento assente dalla Borsa','Pokémon base + strumento nella Borsa','Importa un salvataggio per verificare la Borsa'],es:['Pokémon base no obtenido','Objeto ausente de la mochila','Pokémon base + objeto en la mochila','Importa una partida para comprobar la mochila'],ja:['基本のポケモン未入手','バッグに道具がない','基本のポケモンとバッグの道具を確認済み','セーブデータを読み込んでバッグを確認']};
 const l=messages[window.BB2_LANG]||messages.en;
 return l[!owned(typeFormBase(k))?0:typeFormCompleted(k)?2:state.imported?.itemBagRead===true?1:3];
}

let battleFormGemEvidence=new Set(),battleFormInventoryComplete=false;
function readBattleFormGems(imported){
 const ids=new Set([
  ...(imported?.itemBagRead===true&&Array.isArray(imported.itemBagIds)?imported.itemBagIds:[]),
  ...(Array.isArray(imported?.heldItemIds)?imported.heldItemIds:[])
 ]);
 return {keys:new Set([...battleFormGemIds].filter(([,id])=>ids.has(id)).map(([key])=>key)),
  complete:imported?.itemBagRead===true&&Array.isArray(imported.itemBagIds)&&Array.isArray(imported.heldItemIds)&&imported.partyRead===true&&imported.boxesRead===40&&imported.unrecognized===0};
}
function gemFormLocked(k){return battleFormGemIds.has(k)&&(battleFormInventoryComplete||battleFormGemEvidence.has(k));}
function gemFormCompleted(k){return battleFormGemEvidence.has(k)||(!battleFormInventoryComplete&&state.manual[k]===true);}
const validKeys=xs=>Array.isArray(xs)?[...new Set(xs.filter(k=>byKey.has(k)))]:[];
const validSpecies=xs=>Array.isArray(xs)?[...new Set(xs.filter(id=>known.has(id)))]:[];

// Pokédex species ownership proves the normal form when every listed alternative
// is a temporary gem-enabled battle form. Keep independently obtainable forms exact.
const separateFormSpecies=new Set(data.filter(m=>!m.k.endsWith('-0')&&!battleFormGemIds.has(m.k)&&!typeFormItems.has(m.k)).map(m=>sid(m.k)));
const dexConfirmsBase=(key,caught)=>key.endsWith('-0')&&!separateFormSpecies.has(sid(key))&&caught.has(sid(key));
let state=empty(),storageOK=true,latestSave=null,liveSession=null;
function load(){
 try{const x=JSON.parse(localStorage.getItem(KEY)||'null');
 if(x&&(x.version===1||x.version===2)&&x.manual&&typeof x.manual==='object'){
  const manual=Object.fromEntries(Object.entries(x.manual).filter(([k,v])=>byKey.has(k)&&typeof v==='boolean'));
  let imported=x.imported;
  if(imported&&(!Array.isArray(imported.caught)||!Array.isArray(imported.seen)))imported=null;
  const legacySpecies=Object.fromEntries(Object.entries(x.legacySpecies||{}).filter(([k,v])=>known.has(Number(k))&&typeof v==='boolean'));
  // Old base checkboxes for multi-form species tracked species, not exact forms.
  if(x.version===1)for(const k of Object.keys(manual))if(k.endsWith('-0')&&multi.has(sid(k))){
   legacySpecies[sid(k)]=manual[k];delete manual[k];
  }
  if(imported){imported.present=validKeys(imported.present);imported.confirmed=validKeys([...(imported.confirmed||[]),...imported.present]);}
  const badgeProfiles=Object.fromEntries(Object.entries(x.badgeProfiles||{}).filter(([k,v])=>v&&typeof v==='object').map(([k,v])=>[k,Object.fromEntries(Object.entries(v).filter(([id,val])=>/^[uj][0-7]$/.test(id)&&typeof val==='boolean'))]));
  return {version:2,manual,imported,legacySpecies,badgeProfiles,huntClaims:validHuntClaims(x.huntClaims)};
 }}catch{storageOK=false;}
 return empty();
}
state=load();
let zoneKeys=new Set(),importCaught=new Set(),importSeen=new Set(),speciesOwned=new Set(),speciesSeen=new Set(),exactOwned=new Set(),presentKeys=new Set(),confirmedKeys=new Set();
let shinyIds=new Set(),shinyRows=new Set(),exactShiny=new Set(),pendingShiny=new Set();
function build(){
 zoneKeys=new Set(window.bb2ExploreProgress?.getCaptured()||[]);
 importCaught=new Set(state.imported?.caught||[]);
 importSeen=new Set(state.imported?.seen||[]);
 presentKeys=new Set(validKeys(state.imported?.present));
 confirmedKeys=new Set(validKeys([...(state.imported?.confirmed||[]),...presentKeys]));
 exactOwned=new Set();
 typeFormBagIds=typeFormBag(state.imported);
 ({keys:battleFormGemEvidence,complete:battleFormInventoryComplete}=readBattleFormGems(state.imported));
 for(const m of data){
  const k=m.k,id=sid(k);
  if(battleFormGemIds.has(k)||typeFormItems.has(k))continue; // Item ownership is not capture evidence.
  const confirmed=zoneKeys.has(k)||confirmedKeys.has(k)||dexConfirmsBase(k,importCaught)||((k==='493-0'||k==='970-0')&&[...confirmedKeys].some(v=>typeFormItems.has(v)&&typeFormBase(v)===k));
  if((linkedCaptureForm(k)||k==='1008-4'?undefined:state.manual[k])??confirmed)exactOwned.add(k);
 }
 speciesOwned=new Set();
 for(const m of bases){
  const k=m.k,id=sid(k);
  if(multi.has(id)?(state.legacySpecies[id]??importCaught.has(id)):(state.manual[k]??importCaught.has(id)))speciesOwned.add(id);
 }
 for(const k of exactOwned)speciesOwned.add(sid(k));
 speciesSeen=new Set([...importSeen,...speciesOwned]);
 // Exact shiny forms are read from actual PK5 records. Old species-only
 // confirmations retain their marker but must never guess a form's sprite.
 shinyIds=new Set(validSpecies(state.imported?.shinyConfirmed??state.imported?.shinySpecies));
 exactShiny=new Set(validKeys(state.imported?.shinyFormsConfirmed??state.imported?.shinyForms).filter(k=>shinyIds.has(sid(k))));
 shinyRows=new Set(exactShiny);
 const exactIds=new Set([...exactShiny].map(sid));
 const representative=new Map();
 for(const m of data){
  const id=sid(m.k);if(!shinyIds.has(id)||exactIds.has(id)||linkedCaptureForm(m.k)||['mega','gigamax'].includes(formKind(m)))continue;
  const rank=(owned(m.k)?4:0)+(m.k.endsWith('-0')?3:2);
  if(!representative.has(id)||representative.get(id).rank<rank)representative.set(id,{k:m.k,rank});
 }
 for(const {k} of representative.values())shinyRows.add(k);
  const identity=huntIdentity(state.imported);
  pendingShiny=new Set(Object.values(state.huntClaims).filter(c=>c.status==='pending'&&(!c.trainer||c.trainer===identity)).map(c=>c.key));
  for(const k of pendingShiny){shinyRows.add(k);shinyIds.add(sid(k));}
}
function owned(k){return exactOwned.has(k);}
// Perfect Zygarde is a battle transformation, not an additional capture.
function zygardePerfectCompleted(){return importCaught.has(1008)||speciesOwned.has(1008);}
function zygardePerfectHint(){
 const labels={fr:'Forme de combat · Zygarde obtenu',en:'Battle form · Zygarde obtained',it:'Forma di lotta · Zygarde ottenuto',es:'Forma de combate · Zygarde obtenido',ja:'戦闘時のフォルム・ジガルデ入手済み'};
 return labels[window.BB2_LANG]||labels.en;
}
function isLegendCaught(k){
 // The Route 42 catalogue uses the unobtainable 10% key (1008-3),
 // while the actual Power Construct encounter is 1008-1.
 if(k==='1008-3'||k==='1008-1')return owned('1008-1')||owned('1008-3');
 if(k==='1008-0'||k==='1008-2')return owned('1008-0')||owned('1008-2');
 return owned(k)||(isRotomForm(k)&&rotomCompleted());
}
function completed(k){return typeFormItems.has(k)?typeFormCompleted(k):battleFormGemIds.has(k)?gemFormCompleted(k):k==='1008-4'?zygardePerfectCompleted():owned(k)||owned(linkedCaptureForm(k))||(isRotomForm(k)&&rotomCompleted());}
function linkedCaptureNote(k){
 const linked=linkedCaptureForm(k);
 return linked?BB2_I18N.t('profile.linked_form_completion',{name:byKey.get(linked).n}):'';
}
function status(k,legend=false){
 if(!byKey.has(k))return '';
 if(owned(k)||(legend&&isLegendCaught(k)))return BB2_T("Déjà obtenu");
 if(isRotomForm(k)&&rotomCompleted())return rotomCompletionHint();
 if(speciesOwned.has(sid(k)))return BB2_T("Espèce obtenue · forme non confirmée");
 return '';
}
const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
const button=(txt,cls='pf-btn')=>{const b=el('button',cls,txt);b.type='button';return b;};
const fmt=n=>n.toLocaleString(BB2_I18N.locale);
const gen=id=>[151,251,386,493,649,721,809,905,1025].findIndex(x=>id<=x)+1;
// Distinct encounters in the legendary catalogue, not every battle form.
// The internal species ID for Zygarde is 1008 (national dex #718).
function specialObjective(key){
 const id=sid(key);
 if(id===144||id===145||id===146)return key;
 if(id===1008){
  if(key==='1008-0'||key==='1008-2')return '1008-2'; // 50%, either ability
  if(key==='1008-1'||key==='1008-3')return '1008-3'; // 10%, either ability
  return null; // Complete/Mega forms do not establish which encounter was caught
 }
 return id;
}
const specials={legendaire:new Set(),fabuleux:new Set(),paradoxe:new Set(),ultra:new Set()};
document.querySelectorAll('#legendaries .legend').forEach(a=>{
 const k=byName.get((a.querySelector('.lname')?.dataset.bb2Fr||a.querySelector('.lname')?.textContent||'').trim().normalize('NFC').toLowerCase());
 if(!k)return;
 const objective=specialObjective(k);
 if(objective!==null)for(const kind of (a.dataset.legendKind||'').split(' '))specials[kind]?.add(objective);
});
const allSpecials=new Set(Object.values(specials).flatMap(ids=>[...ids]));
const objectiveSpecies=id=>typeof id==='number'?id:sid(id);
const specialObjectivesBySpecies=new Map();
for(const objective of allSpecials){
 const id=objectiveSpecies(objective);
 if(!specialObjectivesBySpecies.has(id))specialObjectivesBySpecies.set(id,new Set());
 specialObjectivesBySpecies.get(id).add(objective);
}
// Preserve species-only Pokédex evidence without guessing a regional form.
// A numeric ID for a split species represents ONE unresolved capture, and
// is replaced (never added) when an exact form is confirmed. Pending hunt
// declarations are deliberately excluded from this calculation.
function getSpecialCaught(){
 const imported=state.imported;
 const species=new Set(imported?importCaught:speciesOwned);
 const keys=imported?new Set([...confirmedKeys,...presentKeys,...validKeys(imported.shinyFormsConfirmed??imported.shinyForms)]):exactOwned;
 if(imported)for(const id of validSpecies(imported.shinyConfirmed??imported.shinySpecies))species.add(id);
 const exact=new Set(),resolvedSpecies=new Set();
 for(const key of keys){
  const id=sid(key),objective=specialObjective(key);
  species.add(id);
  if(allSpecials.has(objective)){exact.add(objective);resolvedSpecies.add(id);}
 }
 for(const id of species){
  if(specialObjectivesBySpecies.has(id)&&!resolvedSpecies.has(id))exact.add(id);
 }
 return exact;
}
function countSpecialCaught(objectives,caught){
 const matched=new Set();
 for(const objective of objectives){
  if(caught.has(objective))matched.add(objective);
  else if(caught.has(objectiveSpecies(objective)))matched.add(objectiveSpecies(objective));
 }
 return matched.size;
}
const root=document.getElementById('pf-root'),dex=document.getElementById('dex'),q=document.getElementById('dexq'),table=dex.querySelector('.dextable');
let rows=[...table.querySelectorAll('tr[data-k]')];
const checks=new Map();
// The loader extracts this small sprite index without constructing the full table.
const normalSprites=window.BB2_DEX_SPRITES||new Map(rows.map(r=>[r.dataset.k,r.querySelector('.dic img')?.getAttribute('src')||'']));
let dexChecksMounted=false,dexChecksDirty=true;
let filter='all',generation='all',formFilter='all',shinyFilter=false,legendOnly=false;
let legendRows=new Set(),legendScopeRows=new Set();
const dexFilterKey='bb2-dex-filters-v1';
function rememberDexFilters(){try{localStorage.setItem(dexFilterKey,JSON.stringify({filter,generation,formFilter,shinyFilter,legendOnly,query:q.value}));}catch{}}
function restoreDexFilters(){try{const x=JSON.parse(localStorage.getItem(dexFilterKey)||'null');if(!x)return;if(buttons.has(x.filter))filter=x.filter;if([...genSelect.options].some(o=>o.value===x.generation))generation=x.generation;if([...formSelect.options].some(o=>o.value===x.formFilter))formFilter=x.formFilter;shinyFilter=x.shinyFilter===true;legendOnly=x.legendOnly===true;q.value=typeof x.query==='string'?x.query.slice(0,200):'';applyFilter();}catch{}}

function specialDexKeys(){
 const reps=new Map();for(const m of data){if(!confirmedKeys.has(m.k)&&!owned(m.k))continue;const id=sid(m.k),rank=(confirmedKeys.has(m.k)?4:0)+(!linkedCaptureForm(m.k)&&!['mega','gigamax'].includes(formKind(m))?2:0)+(m.k.endsWith('-0')?1:0);if(!reps.has(id)||reps.get(id).rank<rank)reps.set(id,{k:m.k,rank});}
 const representative=id=>reps.get(id)?.k||id+'-0';
 return new Set([...getSpecialCaught()].map(o=>{
  if(typeof o==='number'){
   const k=representative(o);
   // A species-only Zygarde capture must not create an extra Complete/Mega objective.
   return allSpecials.has(specialObjective(k))?k:o+'-0';
  }
  if(o==='1008-3'&&(owned('1008-1')||confirmedKeys.has('1008-1')))return '1008-1';
  if(o==='1008-2'&&(owned('1008-0')||confirmedKeys.has('1008-0'))&&!owned(o)&&!confirmedKeys.has(o))return '1008-0';
  return o;
 }));
}
// Exactly one row per capture objective, independent of the current save.
// Preserve the captured representative used by the Profile shortcut when known.
function specialScopeKeys(){
 const representatives=new Map();
 for(const k of legendRows){const objective=specialObjective(k);if(allSpecials.has(objective))representatives.set(objective,k);}
 return new Set([...allSpecials].map(o=>representatives.get(o)??(typeof o==='number'?o+'-0':o==='1008-3'?'1008-1':o)));
}
function refreshProfileRows(){legendRows=specialDexKeys();legendScopeRows=specialScopeKeys();}
function selectDexFilter(kind){filter=kind;applyFilter();}
function toggleLegendFilter(){legendOnly=!legendOnly;applyFilter();}

// Classify every form by the national number of its species, as in the Profile.
function matches(r){
 const k=r.dataset.k,m=byKey.get(k);
 if(shinyFilter&&!shinyRows.has(k))return false;
 // Legendary scope follows the Profile objectives, not all alternate forms.
 // Its capture status deliberately uses the same evidence as the Profile.
 if(legendOnly&&!legendScopeRows.has(k))return false;
 const captured=legendOnly?legendRows.has(k):completed(k)||(shinyFilter&&shinyRows.has(k));
 return (generation==='all'||(m&&String(gen(m.d))===generation))&& (formFilter==='all'||(m&&(formFilter==='alternatives'?formKind(m)!=='base':formKind(m)===formFilter)))&&
 (filter==='all'||(filter==='owned'&&captured)||(filter==='missing'&&!captured)||(filter==='seen'&&speciesSeen.has(sid(k))&&(!multi.has(sid(k))||completed(k)||confirmedKeys.has(k)||zoneKeys.has(k))));
}
const bar=el('div','pf-dex-tools'),line=el('div','pf-dex-line');
const count=el('strong','pf-dex-count'),meter=el('progress','pf-meter');meter.max=bases.length;meter.setAttribute('aria-label',BB2_T("Progression du Pokédex national"));
line.append(count,meter);
const filters=el('div','pf-dex-filters');
const buttons=new Map();
for(const [k,l] of [['all',BB2_T("Tous")],['owned',BB2_T("Capturés")],['missing',BB2_T("Non capturés")],['seen',BB2_T("Espèces vues")]]){
 const b=button(l);b.addEventListener('click',()=>selectDexFilter(k));buttons.set(k,b);filters.append(b);
}
const legendButton=button(BB2_I18N.t('wild.legendaries')+' ('+fmt(allSpecials.size)+')','pf-btn pf-legend-filter');
legendButton.id='pf-dex-legend';
legendButton.title=BB2_T("Légendaires, fabuleux, paradoxes et Ultra-Chimères, sans doublons");
legendButton.setAttribute('aria-pressed','false');
legendButton.addEventListener('click',toggleLegendFilter);
filters.append(legendButton);
const shinyButton=button(window.BB2_LANG==='ja'?'★ 色違い':'★ Shiny','pf-btn pf-shiny-filter');
shinyButton.setAttribute('aria-pressed','false');
shinyButton.addEventListener('click',()=>{shinyFilter=!shinyFilter;applyFilter();});
filters.append(shinyButton);
const genLabel=el('label','pf-gen-label',BB2_T("Génération"));
const genSelect=el('select');genSelect.id='pf-dex-generation';genLabel.htmlFor=genSelect.id;
for(const [v,l] of [['all',BB2_T("Toutes")],...Array.from({length:9},(_,i)=>[String(i+1),BB2_T("Génération ")+(i+1)])]){
 const opt=el('option','',l);opt.value=v;genSelect.append(opt);
}
genSelect.addEventListener('change',()=>{generation=genSelect.value;applyFilter();});
const genControl=el('div','pf-gen-control');genControl.append(genLabel,genSelect);filters.append(genControl);
const formLabel=el('label','pf-gen-label',BB2_T("Forme")),formSelect=el('select');formSelect.id='pf-dex-form';formLabel.htmlFor=formSelect.id;
for(const [v,l] of [['all',BB2_T("Toutes")],['alternatives',BB2_T("Toutes les formes alternatives")],...Object.entries(formLabels)]){
 const opt=el('option','',l);opt.value=v;formSelect.append(opt);
}
formSelect.addEventListener('change',()=>{formFilter=formSelect.value;applyFilter();});
const formControl=el('div','pf-gen-control');formControl.append(formLabel,formSelect);filters.append(formControl);
const formCount=el('p','pf-muted');
bar.append(line,filters,formCount);formCount.title=BB2_I18N.t("profile.form_checklist_help")+" "+BB2_I18N.t("profile.battle_form_gems");
const shinyEmpty=el('div','pf-shiny-empty');shinyEmpty.hidden=true;
shinyEmpty.setAttribute('role','status');shinyEmpty.setAttribute('aria-live','polite');
const shinyEmptyTitle=el('strong'),shinyEmptyText=el('p','pf-muted');
shinyEmpty.append(el('span','pf-shiny-empty-icon','✦'),shinyEmptyTitle,shinyEmptyText);
const shinyResults=el('p','pf-shiny-results');shinyResults.hidden=true;shinyResults.setAttribute('role','status');
bar.append(shinyResults,shinyEmpty);
dex.querySelector('.dexbar').append(bar);
function mountDexChecks(){
 if(dexChecksMounted)return;
 window.BB2_prepareDexRows?.();
 rows=[...table.querySelectorAll('tr[data-k]')];
 dexChecksMounted=true;
 const th=el('th','pf-dex-col',BB2_T("Obtenu"));table.tHead.rows[0].append(th);
for(const r of rows){
 const k=r.dataset.k,m=byKey.get(k),td=el('td','pf-dex-col'),label=el('label','pf-dex-check'),input=el('input');input.type='checkbox';
 input.setAttribute('aria-label',BB2_T("Forme obtenue : ")+m.n);
 if(linkedCaptureForm(k)){
  input.disabled=true;
  input.setAttribute('aria-label',m.n+' · '+linkedCaptureNote(k));
  label.title=linkedCaptureNote(k);
 }
 const hint=el('small','pf-dex-hint');
 const mark=el('span','pf-dex-shiny-star','★');mark.hidden=true;
 mark.title=BB2_T("Espèce obtenue en shiny · forme exacte non précisée");mark.setAttribute('role','img');mark.setAttribute('aria-label',BB2_T("Espèce obtenue en shiny"));
 mark.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();});
 const checkLine=el('span','pf-dex-check-line');checkLine.append(input,mark);
 label.append(checkLine,hint);td.append(label);r.append(td);
 const sprite=r.querySelector('.dic img'),normalSrc=sprite?.getAttribute('src');
 if(sprite)sprite.addEventListener('error',()=>{
  if(sprite.dataset.pfShiny==='true'){sprite.dataset.pfShiny='false';sprite.setAttribute('src',normalSrc);}
 });
 checks.set(k,{input,hint,r,mark,sprite,normalSrc});
 input.addEventListener('change',()=>{
  if(isRotomForm(k)){setRotomManual(input.checked);persist();refresh(true);return;}
  if(linkedCaptureForm(k)||k==='1008-4'||gemFormLocked(k)||typeFormItems.has(k))return;
  state.manual[k]=input.checked;persist();refresh(true);
 });
}
}
function updateShinyEmpty(){
 const visible=shinyFilter?rows.filter(r=>!r.hidden).length:0;
 shinyResults.hidden=!shinyFilter||!visible;
 const visibleSpecies=shinyFilter?new Set(rows.filter(r=>!r.hidden&&shinyRows.has(r.dataset.k)).map(r=>sid(r.dataset.k))).size:0;
 shinyResults.textContent=fmt(visibleSpecies)+' / '+fmt(shinyIds.size)+BB2_T(" espèces shiny affichées");
 shinyEmpty.hidden=!shinyFilter||visible>0;
 if(shinyEmpty.hidden)return;
 if(!Array.isArray(state.imported?.shinySpecies)){
  shinyEmptyTitle.textContent=BB2_T("Aucun shiny importé pour le moment");
  shinyEmptyText.textContent=BB2_T("Importez ou actualisez votre sauvegarde depuis le Profil pour découvrir vos Pokémon chromatiques.");
 }else if(!shinyIds.size){
  shinyEmptyTitle.textContent=BB2_T("Aucun shiny n’a été capturé pour le moment.");
  shinyEmptyText.textContent=BB2_T("Courage, votre premier Pokémon chromatique vous attend ! ✨");
 }else{
  shinyEmptyTitle.textContent=BB2_T("Aucun shiny ne correspond aux filtres actuels.");
  shinyEmptyText.textContent=BB2_T("Essayez une autre recherche, génération ou forme.");
 }
}
q.addEventListener('input',updateShinyEmpty);
let dexFilterPending=false;
function applyFilter(){
 rememberDexFilters();
 for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(filter===k));
 legendButton.setAttribute('aria-pressed',String(legendOnly));
 shinyButton.setAttribute('aria-pressed',String(shinyFilter));
 genSelect.value=generation;formSelect.value=formFilter;
 // Restored filters and save updates need not touch a hidden table.
 if(dex.hidden){dexFilterPending=true;return;}
 dexFilterPending=false;
 // Use the existing search handler, which also closes expanded details.
 q.dispatchEvent(new Event('input',{bubbles:true}));
}
const trainerMap=new Map(Object.entries({"trainer:route-20:gamin-morgan:1":{"id":164,"region":"unys"},"trainer:route-20:fillette-beryl:1":{"id":165,"region":"unys"},"trainer:route-20:gamin-wilhem:1":{"id":392,"region":"unys"},"trainer:route-20:montagnard-jurgen:1":{"id":206,"region":"unys"},"trainer:route-20:petit-romeo:1":{"id":173,"region":"unys"},"trainer:route-20:petite-babeth:1":{"id":174,"region":"unys"},"trainer:route-20:maitresse-leontine:1":{"id":176,"region":"unys"},"trainer:route-20:jumelles-anna-lea:1":{"id":175,"region":"unys"},"trainer:route-20:pokemon-ranger-carla:1":{"id":387,"region":"unys"},"trainer:route-20:pokemon-ranger-juste:1":{"id":388,"region":"unys"},"trainer:route-20:pokemon-ranger-ann:1":{"id":389,"region":"unys"},"trainer:ranch-d-amaillide:gamin-vic:1":{"id":180,"region":"unys"},"trainer:ranch-d-amaillide:fillette-aurelia:1":{"id":181,"region":"unys"},"trainer:ranch-d-amaillide:nettoyeur-ewan:1":{"id":182,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:gamin-mike:1":{"id":745,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:ouvrier-mathias:1":{"id":203,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:ouvrier-javier:1":{"id":204,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:ouvrier-norbert:1":{"id":205,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:fillette-tekla:1":{"id":738,"region":"unys"},"trainer:z-i-d-ondes-sur-mer:gamin-yuki:1":{"id":746,"region":"unys"},"trainer:egouts-de-volucite:nettoyeur-lambert:1":{"id":461,"region":"unys"},"trainer:egouts-de-volucite:nettoyeur-ivan:1":{"id":462,"region":"unys"},"trainer:egouts-de-volucite:scientifique-herve:1":{"id":463,"region":"unys"},"trainer:egouts-de-volucite:scientifique-anaelle:1":{"id":464,"region":"unys"},"trainer:egouts-de-volucite:ouvrier-francois:1":{"id":465,"region":"unys"},"trainer:egouts-de-volucite:ouvrier-aristide:1":{"id":466,"region":"unys"},"trainer:egouts-de-volucite:medecin-pablo:1":{"id":679,"region":"unys"},"trainer:chemin-enfoui:montagnard-kevin:1":{"id":561,"region":"unys"},"trainer:chemin-enfoui:montagnard-nicolas:1":{"id":562,"region":"unys"},"trainer:chemin-enfoui:randonneur-loic:1":{"id":563,"region":"unys"},"trainer:chemin-enfoui:randonneur-boris:1":{"id":564,"region":"unys"},"trainer:chemin-enfoui:randonneur-albe:1":{"id":565,"region":"unys"},"trainer:chemin-enfoui:randonneur-ophelie:1":{"id":566,"region":"unys"},"trainer:chemin-enfoui:scientifique-florent:1":{"id":567,"region":"unys"},"trainer:chemin-enfoui:scientifique-gabrielle:1":{"id":568,"region":"unys"},"trainer:chemin-enfoui:kinesiste-conan:1":{"id":569,"region":"unys"},"trainer:chemin-enfoui:kinesiste-gertrude:1":{"id":570,"region":"unys"},"trainer:route-4:pecheur-anselme:1":{"id":210,"region":"unys"},"trainer:route-4:pecheur-luigi:1":{"id":211,"region":"unys"},"trainer:route-4:policier-brian:1":{"id":212,"region":"unys"},"trainer:route-4:policier-dalek:1":{"id":214,"region":"unys"},"trainer:route-4:policier-nelson:1":{"id":215,"region":"unys"},"trainer:route-4:loubard-farouk:1":{"id":216,"region":"unys"},"trainer:route-4:loubard-pip:1":{"id":217,"region":"unys"},"trainer:route-4:motard-havel:1":{"id":218,"region":"unys"},"trainer:route-4:loubards-rob-pat:1":{"id":220,"region":"unys"},"trainer:route-4:gamin-troilos:1":{"id":284,"region":"unys"},"trainer:route-4:eleveur-pokemon-joanie:1":{"id":296,"region":"unys"},"trainer:route-4:dresseur-pokemon-nikolai:1":{"id":358,"region":"unys"},"trainer:desert-delassant:randonneur-plutus:1":{"id":662,"region":"unys"},"trainer:desert-delassant:randonneur-basile:1":{"id":663,"region":"unys"},"trainer:desert-delassant:randonneur-luka:1":{"id":664,"region":"unys"},"trainer:desert-delassant:randonneur-haruko:1":{"id":665,"region":"unys"},"trainer:desert-delassant:pokemon-ranger-baptiste:1":{"id":666,"region":"unys"},"trainer:desert-delassant:pokemon-ranger-mylene:1":{"id":667,"region":"unys"},"trainer:desert-delassant:kinesiste-alexis:1":{"id":668,"region":"unys"},"trainer:desert-delassant:kinesiste-selina:1":{"id":669,"region":"unys"},"trainer:desert-delassant:infirmiere-pomodoro:1":{"id":670,"region":"unys"},"trainer:chateau-enfoui:kinesiste-montserrat:1":{"id":510,"region":"unys"},"trainer:chateau-enfoui:kinesiste-elias:1":{"id":511,"region":"unys"},"trainer:chateau-enfoui:kinesiste-law:1":{"id":512,"region":"unys"},"trainer:route-5:pompom-girls-lia-alia:1":{"id":252,"region":"unys"},"trainer:route-5:boulangere-maika:1":{"id":253,"region":"unys"},"trainer:route-5:peintre-harpo:1":{"id":254,"region":"unys"},"trainer:route-5:danseur-hatem:1":{"id":255,"region":"unys"},"trainer:route-5:musicien-tancrede:1":{"id":256,"region":"unys"},"trainer:route-5:pokemon-ranger-sally:1":{"id":293,"region":"unys"},"trainer:route-5:fan-de-moto-raphael:1":{"id":339,"region":"unys"},"trainer:route-16:supporters-ala-kais:1":{"id":257,"region":"unys"},"trainer:route-16:randonneur-yvan:1":{"id":258,"region":"unys"},"trainer:route-16:randonneur-hajer:1":{"id":259,"region":"unys"},"trainer:route-16:cycliste-larry:1":{"id":260,"region":"unys"},"trainer:route-16:cycliste-manuella:1":{"id":261,"region":"unys"},"trainer:route-16:controleur-evrard:1":{"id":262,"region":"unys"},"trainer:bois-des-illusions:pokemon-ranger-zia:1":{"id":297,"region":"unys"},"trainer:bois-des-illusions:pokemon-ranger-ladislas:1":{"id":298,"region":"unys"},"trainer:bois-des-illusions:eleveur-pokemon-lewis:1":{"id":299,"region":"unys"},"trainer:bois-des-illusions:venerable-cottin:1":{"id":142,"region":"unys"},"trainer:route-6:scientifique-luc:1":{"id":263,"region":"unys"},"trainer:route-6:scientifique-marisa:1":{"id":264,"region":"unys"},"trainer:route-6:eleve-wael:1":{"id":265,"region":"unys"},"trainer:route-6:eleve-nawres:1":{"id":266,"region":"unys"},"trainer:route-6:soeur-parasol-tara:1":{"id":267,"region":"unys"},"trainer:route-6:soeur-parasol-marlene:1":{"id":268,"region":"unys"},"trainer:route-6:pokemon-ranger-renaud:1":{"id":292,"region":"unys"},"trainer:route-6:eleveur-pokemon-gladis:1":{"id":752,"region":"unys"},"trainer:grotte-electrolithe:guitariste-elena:1":{"id":537,"region":"unys"},"trainer:grotte-electrolithe:guitariste-jade:1":{"id":538,"region":"unys"},"trainer:grotte-electrolithe:montagnard-johnny:1":{"id":539,"region":"unys"},"trainer:grotte-electrolithe:montagnard-ratziel:1":{"id":540,"region":"unys"},"trainer:grotte-electrolithe:scientifique-otto:1":{"id":541,"region":"unys"},"trainer:grotte-electrolithe:scientifique-christelle:1":{"id":542,"region":"unys"},"trainer:grotte-electrolithe:pokemon-ranger-emmanuelle:1":{"id":543,"region":"unys"},"trainer:grotte-electrolithe:pokemon-ranger-iwan:1":{"id":544,"region":"unys"},"trainer:grotte-electrolithe:topdresseur-alexia:1":{"id":545,"region":"unys"},"trainer:grotte-electrolithe:topdresseur-auffray:1":{"id":546,"region":"unys"},"trainer:grotte-electrolithe:topdresseur-shinji:1":{"id":547,"region":"unys"},"trainer:grotte-electrolithe:topdresseur-christiane:1":{"id":548,"region":"unys"},"trainer:grotte-electrolithe:medecin-leonce:1":{"id":671,"region":"unys"},"trainer:grotte-parsemille:montagnard-avner:1":{"id":680,"region":"unys"},"trainer:grotte-parsemille:montagnard-thierry:1":{"id":681,"region":"unys"},"trainer:grotte-parsemille:topdresseur-tim:1":{"id":682,"region":"unys"},"trainer:grotte-parsemille:topdresseur-maite:1":{"id":683,"region":"unys"},"trainer:route-7:fillette-laura:1":{"id":269,"region":"unys"},"trainer:route-7:gamin-yves:1":{"id":270,"region":"unys"},"trainer:route-7:maitresse-sousou:1":{"id":271,"region":"unys"},"trainer:route-7:petit-rami:1":{"id":272,"region":"unys"},"trainer:route-7:petite-roya:1":{"id":273,"region":"unys"},"trainer:route-7:jumelles-rym-rima:1":{"id":274,"region":"unys"},"trainer:route-7:clown-patrice:1":{"id":275,"region":"unys"},"trainer:route-7:clown-ian:1":{"id":276,"region":"unys"},"trainer:route-7:eleveur-pokemon-ramzi:1":{"id":302,"region":"unys"},"trainer:tour-des-cieux:eleve-helene:1":{"id":455,"region":"unys"},"trainer:tour-des-cieux:serveuse-enola:1":{"id":457,"region":"unys"},"trainer:tour-des-cieux:maitresse-dorothee:1":{"id":458,"region":"unys"},"trainer:tour-des-cieux:employee-eulalie:1":{"id":459,"region":"unys"},"trainer:tour-des-cieux:gouvernante-alisa:1":{"id":460,"region":"unys"},"trainer:tour-des-cieux:pokefan-christiane:1":{"id":549,"region":"unys"},"trainer:tour-des-cieux:pokefan-augustin:1":{"id":550,"region":"unys"},"trainer:tour-des-cieux:gentleman-pedro:1":{"id":551,"region":"unys"},"trainer:tour-des-cieux:mondaine-grace:1":{"id":552,"region":"unys"},"trainer:tour-des-cieux:kinesiste-vincent:1":{"id":553,"region":"unys"},"trainer:tour-des-cieux:kinesiste-cathy:1":{"id":554,"region":"unys"},"trainer:tour-des-cieux:kinesiste-mario:1":{"id":555,"region":"unys"},"trainer:tour-des-cieux:kinesiste-aude:1":{"id":556,"region":"unys"},"trainer:tour-des-cieux:infirmiere-yukiko:1":{"id":673,"region":"unys"},"trainer:mont-renenvers:cycliste-sylviane:1":{"id":467,"region":"unys"},"trainer:mont-renenvers:cycliste-sebastien:1":{"id":468,"region":"unys"},"trainer:mont-renenvers:randonneur-fei:1":{"id":513,"region":"unys"},"trainer:mont-renenvers:pokemon-ranger-matteo:1":{"id":515,"region":"unys"},"trainer:mont-renenvers:pokemon-ranger-solange:1":{"id":517,"region":"unys"},"trainer:mont-renenvers:topdresseur-florette:1":{"id":520,"region":"unys"},"trainer:mont-renenvers:montagnard-klinskopf:1":{"id":521,"region":"unys"},"trainer:mont-renenvers:montagnard-hohneck:1":{"id":522,"region":"unys"},"trainer:mont-renenvers:karateka-pietro:1":{"id":523,"region":"unys"},"trainer:mont-renenvers:combattante-chang:1":{"id":524,"region":"unys"},"trainer:mont-renenvers:medecin-alberto:1":{"id":672,"region":"unys"},"trainer:mont-renenvers:topdresseur-flavien:1":{"id":786,"region":"unys"},"trainer:mont-renenvers:randonneur-teri:1":{"id":789,"region":"unys"},"trainer:manoir-de-l-etrange:randonneur-aymeric:1":{"id":390,"region":"unys"},"trainer:manoir-de-l-etrange:kinesiste-aristee:1":{"id":391,"region":"unys"},"trainer:baie-vaguelone:topdresseur-maiora:1":{"id":313,"region":"unys"},"trainer:baie-vaguelone:nageur-matthew:1":{"id":314,"region":"unys"},"trainer:baie-vaguelone:nageur-briand:1":{"id":315,"region":"unys"},"trainer:baie-vaguelone:nageur-henri:1":{"id":316,"region":"unys"},"trainer:baie-vaguelone:nageuse-ainara:1":{"id":317,"region":"unys"},"trainer:baie-vaguelone:nageuse-marieta:1":{"id":318,"region":"unys"},"trainer:route-14:gentleman-teucer:1":{"id":277,"region":"unys"},"trainer:route-14:mondaine-leonore:1":{"id":278,"region":"unys"},"trainer:route-14:topdresseur-wilfried:1":{"id":279,"region":"unys"},"trainer:route-14:topdresseur-gaelle:1":{"id":280,"region":"unys"},"trainer:route-14:karateka-armand:1":{"id":281,"region":"unys"},"trainer:route-14:combattante-nao:1":{"id":282,"region":"unys"},"trainer:route-14:pecheur-emilio:1":{"id":283,"region":"unys"},"trainer:route-14:randonneur-menmon:1":{"id":285,"region":"unys"},"trainer:grotte-littorale:karateka-eustache:1":{"id":469,"region":"unys"},"trainer:grotte-littorale:combattante-louise:1":{"id":470,"region":"unys"},"trainer:grotte-littorale:karateka-richie:1":{"id":471,"region":"unys"},"trainer:grotte-littorale:combattante-maki:1":{"id":472,"region":"unys"},"trainer:grotte-littorale:pokemon-ranger-jonah:1":{"id":473,"region":"unys"},"trainer:grotte-littorale:pokemon-ranger-carol:1":{"id":474,"region":"unys"},"trainer:grotte-littorale:karateka-max:1":{"id":580,"region":"unys"},"trainer:route-13:topdresseur-angele:1":{"id":133,"region":"unys"},"trainer:route-13:topdresseur-miguel:1":{"id":134,"region":"unys"},"trainer:route-13:pecheur-kleber:1":{"id":286,"region":"unys"},"trainer:route-13:pecheur-seb:1":{"id":287,"region":"unys"},"trainer:route-13:pecheur-glaucos:1":{"id":288,"region":"unys"},"trainer:route-13:pecheur-querelle:1":{"id":289,"region":"unys"},"trainer:route-13:soeur-parasol-julie:1":{"id":290,"region":"unys"},"trainer:route-13:pokemon-ranger-daryl:1":{"id":294,"region":"unys"},"trainer:route-13:pokemon-ranger-diana:1":{"id":295,"region":"unys"},"trainer:route-13:karateka-bigrond:1":{"id":730,"region":"unys"},"trainer:route-13:combattante-adriana:1":{"id":731,"region":"unys"},"trainer:route-12:supporters-eri-rika:1":{"id":291,"region":"unys"},"trainer:route-12:karateka-hayate:1":{"id":300,"region":"unys"},"trainer:route-12:combattante-natsu:1":{"id":301,"region":"unys"},"trainer:pont-du-hameau:gentleman-ernest:1":{"id":177,"region":"unys"},"trainer:pont-du-hameau:boulangere-amelia:1":{"id":335,"region":"unys"},"trainer:pont-du-hameau:gamin-iban:1":{"id":336,"region":"unys"},"trainer:pont-du-hameau:peintre-alfonse:1":{"id":338,"region":"unys"},"trainer:pont-du-hameau:pecheur-aaron:1":{"id":349,"region":"unys"},"trainer:pont-du-hameau:basketteur-parker:1":{"id":726,"region":"unys"},"trainer:pont-du-hameau:tenniswoman-zilia:1":{"id":727,"region":"unys"},"trainer:pont-du-hameau:tenniswoman-europa:1":{"id":728,"region":"unys"},"trainer:pont-du-hameau:basketteur-lonny:1":{"id":729,"region":"unys"},"trainer:route-11:eleveur-pokemon-evelyne:1":{"id":303,"region":"unys"},"trainer:route-11:pokemon-ranger-cleo:1":{"id":304,"region":"unys"},"trainer:route-11:pokemon-ranger-hiro:1":{"id":305,"region":"unys"},"trainer:route-9:motard-gabriel:1":{"id":219,"region":"unys"},"trainer:route-9:loubards-pit-paul:1":{"id":328,"region":"unys"},"trainer:route-9:loubard-bob:1":{"id":329,"region":"unys"},"trainer:route-9:loubard-bernard:1":{"id":330,"region":"unys"},"trainer:route-9:motard-michael:1":{"id":331,"region":"unys"},"trainer:route-10:combattante-amy:1":{"id":860,"region":"unys"},"trainer:route-10:karateka-corey:1":{"id":861,"region":"unys"},"trainer:route-10:montagnard-bret:1":{"id":862,"region":"unys"},"trainer:route-10:topdresseur-johan:1":{"id":863,"region":"unys"},"trainer:route-10:topdresseur-cheyenne:1":{"id":864,"region":"unys"},"trainer:route-10:venerable-chester:1":{"id":865,"region":"unys"},"trainer:route-10:venerable-karla:1":{"id":866,"region":"unys"},"trainer:route-21:nageur-devon:1":{"id":308,"region":"unys"},"trainer:route-21:nageuse-aduna:1":{"id":309,"region":"unys"},"trainer:route-21:nageur-andoni:1":{"id":310,"region":"unys"},"trainer:route-21:nageuse-aiko:1":{"id":311,"region":"unys"},"trainer:route-21:pecheur-kenzo:1":{"id":312,"region":"unys"},"trainer:route-21:karateka-brad:1":{"id":326,"region":"unys"},"trainer:route-21:medecin-dean:1":{"id":327,"region":"unys"},"trainer:route-22:topdresseur-thea:1":{"id":43,"region":"unys"},"trainer:route-22:topdresseur-lucas:1":{"id":44,"region":"unys"},"trainer:route-22:randonneur-negua:1":{"id":306,"region":"unys"},"trainer:route-22:randonneur-odon:1":{"id":307,"region":"unys"},"trainer:route-22:eleveur-pokemon-spencer:1":{"id":333,"region":"unys"},"trainer:route-22:montagnard-denis:1":{"id":334,"region":"unys"},"trainer:route-23:montagnard-xavier:1":{"id":475,"region":"unys"},"trainer:route-23:montagnard-gildas:1":{"id":476,"region":"unys"},"trainer:route-23:karateka-paulus:1":{"id":477,"region":"unys"},"trainer:route-23:combattante-korin:1":{"id":478,"region":"unys"},"trainer:route-23:topdresseur-celia:1":{"id":479,"region":"unys"},"trainer:route-23:topdresseur-taiki:1":{"id":480,"region":"unys"},"trainer:route-23:karateka-ryu:1":{"id":481,"region":"unys"},"trainer:route-23:combattante-flavie:1":{"id":482,"region":"unys"},"trainer:route-23:pokemon-ranger-rena:1":{"id":483,"region":"unys"},"trainer:route-23:pokemon-ranger-steeven:1":{"id":484,"region":"unys"},"trainer:route-23:topdresseur-isaac:1":{"id":485,"region":"unys"},"trainer:route-23:topdresseur-valentine:1":{"id":486,"region":"unys"},"trainer:autel-abondance:gamin-kamel:1":{"id":557,"region":"unys"},"trainer:autel-abondance:fillette-alicia:1":{"id":558,"region":"unys"},"trainer:autel-abondance:gamin-gontran:1":{"id":559,"region":"unys"},"trainer:autel-abondance:jumelles-leia-isa:1":{"id":560,"region":"unys"},"trainer:route-victoire:topdresseur-yog:1":{"id":594,"region":"unys"},"trainer:route-victoire:kinesiste-satsuki:1":{"id":595,"region":"unys"},"trainer:route-victoire:topdresseur-carina:1":{"id":596,"region":"unys"},"trainer:route-victoire:kinesiste-titou:1":{"id":597,"region":"unys"},"trainer:route-victoire:topdresseur-paulin:1":{"id":598,"region":"unys"},"trainer:route-victoire:topdresseur-cherry:1":{"id":599,"region":"unys"},"trainer:route-victoire:venerable-katarina:1":{"id":600,"region":"unys"},"trainer:route-victoire:medecin-nigel:1":{"id":601,"region":"unys"},"trainer:route-victoire:topdresseur-bo:1":{"id":602,"region":"unys"},"trainer:route-victoire:topdresseur-salome:1":{"id":603,"region":"unys"},"trainer:route-victoire:venerable-alain:1":{"id":604,"region":"unys"},"trainer:route-victoire:venerable-susie:1":{"id":605,"region":"unys"},"trainer:route-victoire:topdresseur-carole:1":{"id":606,"region":"unys"},"trainer:route-victoire:karateka-jullion:1":{"id":607,"region":"unys"},"trainer:route-victoire:topdresseur-rene:1":{"id":608,"region":"unys"},"trainer:route-victoire:combattante-tina:1":{"id":609,"region":"unys"},"trainer:route-victoire:topdresseur-daniel:1":{"id":610,"region":"unys"},"trainer:route-victoire:topdresseur-aurore:1":{"id":611,"region":"unys"},"trainer:route-victoire:venerable-sammy:1":{"id":612,"region":"unys"},"trainer:route-victoire:randonneur-mayoi:1":{"id":613,"region":"unys"},"trainer:route-victoire:venerable-claude:1":{"id":614,"region":"unys"},"trainer:route-victoire:venerable-crystale:1":{"id":615,"region":"unys"},"trainer:route-victoire:venerable-romuald:1":{"id":657,"region":"unys"},"trainer:route-victoire:pokemon-ranger-eddie:1":{"id":658,"region":"unys"},"trainer:route-victoire:pokemon-ranger-charla:1":{"id":659,"region":"unys"},"trainer:route-15:pokefan-amilcar:1":{"id":652,"region":"unys"},"trainer:route-15:pokefan-coralie:1":{"id":653,"region":"unys"},"trainer:route-15:scientifique-noemie:1":{"id":654,"region":"unys"},"trainer:route-15:randonneur-franck:1":{"id":655,"region":"unys"},"trainer:route-15:randonneur-sofia:1":{"id":656,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:pokemon-ranger-quentin:1":{"id":639,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:pokemon-ranger-godfroy:1":{"id":640,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:pokemon-ranger-crevette:1":{"id":641,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:pokemon-ranger-josianne:1":{"id":642,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:venerable-raymond:1":{"id":643,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:venerable-rosa:1":{"id":644,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:gamin-keita:1":{"id":645,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:gamin-chuk:1":{"id":646,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:maitresse-cassandre:1":{"id":647,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:petit-petite-sigfried:1":{"id":648,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:petit-petite-claudius:1":{"id":649,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:petit-petite-akari:1":{"id":650,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:jumelles-eve-lyn:1":{"id":651,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:maitresse-michelle:1":{"id":790,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:petit-petite-kenny:1":{"id":791,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:gamin-kevin:1":{"id":792,"region":"unys"},"trainer:foret-d-empoigne-interieur-de-la-foret:fillette-anne:1":{"id":793,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:eleve-nico:1":{"id":633,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:eleve-kelly:1":{"id":634,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:topdresseur-melvil:1":{"id":635,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:topdresseur-joelle:1":{"id":636,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:karateka-ismael:1":{"id":637,"region":"unys"},"trainer:foret-d-empoigne-exterieur-de-la-foret:combattante-li:1":{"id":638,"region":"unys"},"trainer:route-3:fillette-diane:1":{"id":337,"region":"unys"},"trainer:route-3:eleve-stephane:1":{"id":393,"region":"unys"},"trainer:route-3:eleve-emma:1":{"id":394,"region":"unys"},"trainer:route-3:maitresse-genevieve:1":{"id":395,"region":"unys"},"trainer:route-3:petit-petite-carlos:1":{"id":396,"region":"unys"},"trainer:route-3:petit-petite-lea:1":{"id":397,"region":"unys"},"trainer:route-3:petit-petite-lucius:1":{"id":398,"region":"unys"},"trainer:route-3:pecheur-hugo:1":{"id":399,"region":"unys"},"trainer:route-3:pecheur-gurvan:1":{"id":400,"region":"unys"},"trainer:route-3:supporters-mami-bee:1":{"id":753,"region":"unys"},"trainer:veine-souterraine:venerable-talga:1":{"id":42,"region":"unys"},"trainer:veine-souterraine:montagnard-guillaume:1":{"id":674,"region":"unys"},"trainer:veine-souterraine:combattante-caro:1":{"id":675,"region":"unys"},"trainer:veine-souterraine:combattante-xiao:1":{"id":676,"region":"unys"},"trainer:veine-souterraine:karateka-arnaud:1":{"id":677,"region":"unys"},"trainer:veine-souterraine:karateka-daisuke:1":{"id":678,"region":"unys"},"trainer:ogoesse:topdresseur-clifford:1":{"id":493,"region":"unys"},"trainer:ogoesse:dresseur-pokemon-armando:1":{"id":494,"region":"unys"},"trainer:ogoesse:dresseur-pokemon-noa:1":{"id":495,"region":"unys"},"trainer:ogoesse:dresseur-pokemon-rachid:1":{"id":496,"region":"unys"},"trainer:vestiges-du-reve:gamin-mickey:1":{"id":593,"region":"unys"},"trainer:vestiges-du-reve:eleve-marcel:1":{"id":739,"region":"unys"},"trainer:vestiges-du-reve:eleve-marite:1":{"id":740,"region":"unys"},"trainer:vestiges-du-reve:kinesiste-edurra:1":{"id":741,"region":"unys"},"trainer:vestiges-du-reve:kinesiste-rodrigo:1":{"id":742,"region":"unys"},"trainer:vestiges-du-reve:scientifique-rika:1":{"id":743,"region":"unys"},"trainer:vestiges-du-reve:scientifique-hebert:1":{"id":744,"region":"unys"},"trainer:route-2:gamin-eusebe:1":{"id":401,"region":"unys"},"trainer:route-2:fillette-mali:1":{"id":402,"region":"unys"},"trainer:route-2:venerable-brenda:1":{"id":403,"region":"unys"},"trainer:route-2:venerable-cyril:1":{"id":404,"region":"unys"},"trainer:route-2:gamin-mande:1":{"id":407,"region":"unys"},"trainer:route-2:fillette-cerise:1":{"id":408,"region":"unys"},"trainer:route-1:randonneur-james:1":{"id":405,"region":"unys"},"trainer:route-1:randonneur-calipso:1":{"id":406,"region":"unys"},"trainer:route-1:pokemon-ranger-rick:1":{"id":409,"region":"unys"},"trainer:route-1:pokemon-ranger-alison:1":{"id":410,"region":"unys"},"trainer:route-1:topdresseur-marius:1":{"id":411,"region":"unys"},"trainer:route-1:topdresseur-miranda:1":{"id":412,"region":"unys"},"trainer:route-17:pecheur-harold:1":{"id":413,"region":"unys"},"trainer:route-17:pecheur-dilan:1":{"id":414,"region":"unys"},"trainer:route-17:nageur-davy:1":{"id":415,"region":"unys"},"trainer:route-17:nageur-edmond:1":{"id":416,"region":"unys"},"trainer:route-17:nageuse-tatiana:1":{"id":417,"region":"unys"},"trainer:route-17:nageuse-xaviere:1":{"id":418,"region":"unys"},"trainer:route-18:montagnard-valerian:1":{"id":419,"region":"unys"},"trainer:route-18:venerable-calvin:1":{"id":420,"region":"unys"},"trainer:route-18:venerable-chester:1":{"id":421,"region":"unys"},"trainer:route-18:venerable-maya:1":{"id":422,"region":"unys"},"trainer:route-18:venerable-albertine:1":{"id":423,"region":"unys"},"trainer:route-18:karateka-florian:1":{"id":424,"region":"unys"},"trainer:route-18:combattante-mia:1":{"id":425,"region":"unys"},"trainer:labo-p2:scientifique-benoit:1":{"id":135,"region":"unys"},"trainer:labo-p2:dresseur-pokemon-nikolai:1":{"id":813,"region":"unys"},"trainer:labo-p2:presidente-de-la-fondation-aether-elsa-mina:1":{"id":848,"region":"unys"},"trainer:mont-fore:ouvrier-cliff:1":{"id":492,"region":"unys"},"trainer:mont-fore:ouvrier-albin:1":{"id":525,"region":"unys"},"trainer:mont-fore:ouvrier-nohan:1":{"id":526,"region":"unys"},"trainer:mont-fore:ouvrier-bernardo:1":{"id":527,"region":"unys"},"trainer:mont-fore:ouvrier-elliot:1":{"id":528,"region":"unys"},"trainer:mont-fore:ouvrier-ryan:1":{"id":529,"region":"unys"},"trainer:mont-fore:montagnard-jeannot:1":{"id":530,"region":"unys"},"trainer:mont-fore:montagnard-francis:1":{"id":531,"region":"unys"},"trainer:mont-fore:venerable-horace:1":{"id":532,"region":"unys"},"trainer:mont-fore:venerable-julia:1":{"id":533,"region":"unys"},"trainer:mont-fore:venerable-donald:1":{"id":534,"region":"unys"},"trainer:mont-fore:venerable-terra:1":{"id":535,"region":"unys"},"trainer:mont-fore:infirmiere-fabiola:1":{"id":725,"region":"unys"},"trainer:route-bardane:montagnard-martial:1":{"id":487,"region":"unys"},"trainer:route-bardane:montagnard-frederic:1":{"id":488,"region":"unys"},"trainer:route-bardane:ouvrier-haniel:1":{"id":489,"region":"unys"},"trainer:route-bardane:ouvrier-fabio:1":{"id":490,"region":"unys"},"trainer:route-bardane:ouvrier-corentin:1":{"id":491,"region":"unys"},"trainer:route-bardane:ouvrier-nestor:1":{"id":506,"region":"unys"},"trainer:route-bardane:ouvrier-martin:1":{"id":507,"region":"unys"},"trainer:route-bardane:pokemon-ranger-benjamin:1":{"id":508,"region":"unys"},"trainer:route-bardane:pokemon-ranger-alice:1":{"id":509,"region":"unys"},"trainer:flocombe:gamin-tarek:1":{"id":571,"region":"unys"},"trainer:route-8:fillette-moemi:1":{"id":572,"region":"unys"},"trainer:route-8:soeur-parasol-annabelle:1":{"id":573,"region":"unys"},"trainer:route-8:soeur-parasol-lise:1":{"id":574,"region":"unys"},"trainer:route-8:pecheur-takuma:1":{"id":575,"region":"unys"},"trainer:tourbiere-flocombe:pecheur-joachim:1":{"id":576,"region":"unys"},"trainer:tourbiere-flocombe:pecheur-gaultier:1":{"id":577,"region":"unys"},"trainer:tourbiere-flocombe:pokemon-ranger-manfred:1":{"id":578,"region":"unys"},"trainer:tourbiere-flocombe:pokemon-ranger-simone:1":{"id":579,"region":"unys"},"trainer:oliville:canon-oriane:1":{"id":1044,"region":"johto"},"trainer:route-39:kinesiste-damien:1":{"id":1012,"region":"johto"},"trainer:route-39:marin-jacob:1":{"id":1032,"region":"johto"},"trainer:route-39:pokefan-djamil:1":{"id":1033,"region":"johto"},"trainer:route-39:pokefan-tatiana:1":{"id":1034,"region":"johto"},"trainer:route-40:nageur-vladimir:1":{"id":1028,"region":"johto"},"trainer:route-40:nageuse-simone:1":{"id":1029,"region":"johto"},"trainer:route-40:nageur-boris:1":{"id":1030,"region":"johto"},"trainer:route-40:nageuse-anna:1":{"id":1031,"region":"johto"},"trainer:route-41:nageur-helmut:1":{"id":1045,"region":"johto"},"trainer:route-41:nageur-johan:1":{"id":1046,"region":"johto"},"trainer:route-41:nageur-sigmund:1":{"id":1047,"region":"johto"},"trainer:route-41:nageur-matthew:1":{"id":1048,"region":"johto"},"trainer:route-41:nageur-otto:1":{"id":1049,"region":"johto"},"trainer:route-41:nageuse-ludmila:1":{"id":1050,"region":"johto"},"trainer:route-41:nageuse-susie:1":{"id":1051,"region":"johto"},"trainer:route-41:nageuse-ute:1":{"id":1052,"region":"johto"},"trainer:route-41:nageuse-birgit:1":{"id":1053,"region":"johto"},"trainer:route-41:nageuse-wendy:1":{"id":1054,"region":"johto"},"trainer:irisia:karateka-hiro:1":{"id":1055,"region":"johto"},"trainer:irisia:karateka-lao:1":{"id":1056,"region":"johto"},"trainer:irisia:karateka-ryu:1":{"id":1057,"region":"johto"},"trainer:irisia:karateka-ping:1":{"id":1058,"region":"johto"},"trainer:irisia:homme-mysterieux-eusine:1":{"id":1060,"region":"johto"},"trainer:route-47:montagnard-gabin:1":{"id":1263,"region":"johto"},"trainer:route-47:campeur-titouan:1":{"id":1264,"region":"johto"},"trainer:route-47:jeune-couple-ludo-dalia:1":{"id":1265,"region":"johto"},"trainer:route-47:duo-serge-dom:1":{"id":1266,"region":"johto"},"trainer:route-38:canon-cleo:1":{"id":1015,"region":"johto"},"trainer:route-38:eleve-mathys:1":{"id":1062,"region":"johto"},"trainer:route-38:ornithologue-toby:1":{"id":1063,"region":"johto"},"trainer:route-38:fillette-rekka:1":{"id":1064,"region":"johto"},"trainer:route-38:marin-isaac:1":{"id":1065,"region":"johto"},"trainer:route-38:fillette-mira:1":{"id":1202,"region":"johto"},"trainer:rosalia:medium-marilou:1":{"id":1066,"region":"johto"},"trainer:rosalia:medium-rika:1":{"id":1067,"region":"johto"},"trainer:rosalia:medium-serena:1":{"id":1068,"region":"johto"},"trainer:rosalia:medium-marthe:1":{"id":1069,"region":"johto"},"trainer:rosalia:danseuse-en-kimono-umeko:1":{"id":1267,"region":"johto"},"trainer:rosalia:danseuse-en-kimono-sakura:1":{"id":1268,"region":"johto"},"trainer:rosalia:danseuse-en-kimono-komomo:1":{"id":1269,"region":"johto"},"trainer:rosalia:danseuse-en-kimono-satsuki:1":{"id":1270,"region":"johto"},"trainer:rosalia:danseuse-en-kimono-tamao:1":{"id":1271,"region":"johto"},"trainer:tour-cendree:crache-feu-bilou:1":{"id":1071,"region":"johto"},"trainer:tour-cendree:crache-feu-pipo:1":{"id":1072,"region":"johto"},"trainer:tour-carillon:dresseur-pokemon-ludvina:1":{"id":1254,"region":"johto"},"trainer:tour-carillon:dresseur-pokemon-ludwig:1":{"id":1255,"region":"johto"},"trainer:route-37:kinesiste-ulrik:1":{"id":1011,"region":"johto"},"trainer:route-37:canon-rafika:1":{"id":1013,"region":"johto"},"trainer:route-37:canon-eulalie:1":{"id":1014,"region":"johto"},"trainer:route-37:jumelles-lison-lisa:1":{"id":1074,"region":"johto"},"trainer:route-36:kinesiste-freddy:1":{"id":1010,"region":"johto"},"trainer:route-36:eleve-aime:1":{"id":1132,"region":"johto"},"trainer:mauville:ornithologue-ben:1":{"id":1084,"region":"johto"},"trainer:mauville:ornithologue-elie:1":{"id":1085,"region":"johto"},"trainer:tour-chetiflor:sage-quentin:1":{"id":1075,"region":"johto"},"trainer:tour-chetiflor:sage-horst:1":{"id":1076,"region":"johto"},"trainer:tour-chetiflor:sage-briand:1":{"id":1077,"region":"johto"},"trainer:tour-chetiflor:sage-alfonse:1":{"id":1078,"region":"johto"},"trainer:tour-chetiflor:sage-achille:1":{"id":1079,"region":"johto"},"trainer:tour-chetiflor:sage-batiste:1":{"id":1080,"region":"johto"},"trainer:tour-chetiflor:ancien-jehan:1":{"id":1081,"region":"johto"},"trainer:route-31:scout-francis:1":{"id":1082,"region":"johto"},"trainer:route-30:scout-jean-raoul:1":{"id":1000,"region":"johto"},"trainer:route-30:gamin-mande:1":{"id":1001,"region":"johto"},"trainer:route-30:gamin-farouk:1":{"id":1186,"region":"johto"},"trainer:route-29:venerable-odette:1":{"id":1203,"region":"johto"},"trainer:route-29:venerable-gerard:1":{"id":1204,"region":"johto"},"trainer:route-32:gamin-romeo:1":{"id":1002,"region":"johto"},"trainer:route-32:pecheur-cesar:1":{"id":1003,"region":"johto"},"trainer:route-32:pecheur-loic:1":{"id":1004,"region":"johto"},"trainer:route-32:gamin-momo:1":{"id":1005,"region":"johto"},"trainer:route-32:pique-niqueuse-elisabeth:1":{"id":1087,"region":"johto"},"trainer:route-32:pecheur-auffray:1":{"id":1088,"region":"johto"},"trainer:route-32:campeur-raymond:1":{"id":1089,"region":"johto"},"trainer:route-32:ornithologue-joe:1":{"id":1090,"region":"johto"},"trainer:ruines-d-alpha:kinesiste-jason:1":{"id":1017,"region":"johto"},"trainer:caves-jumelles:montagnard-abelard:1":{"id":1092,"region":"johto"},"trainer:caves-jumelles:montagnard-sammy:1":{"id":1093,"region":"johto"},"trainer:caves-jumelles:crache-feu-luigi:1":{"id":1094,"region":"johto"},"trainer:caves-jumelles:crache-feu-andrea:1":{"id":1095,"region":"johto"},"trainer:caves-jumelles:pokemaniac-raynal:1":{"id":1096,"region":"johto"},"trainer:caves-jumelles:montagnard-gerard:1":{"id":1097,"region":"johto"},"trainer:caves-jumelles:montagnard-michel:1":{"id":1098,"region":"johto"},"trainer:caves-jumelles:pokemaniac-evan:1":{"id":1099,"region":"johto"},"trainer:caves-jumelles:pokemaniac-denis:1":{"id":1100,"region":"johto"},"trainer:caves-jumelles:topdresseur-gerry:1":{"id":1101,"region":"johto"},"trainer:caves-jumelles:topdresseur-gurvan:1":{"id":1102,"region":"johto"},"trainer:caves-jumelles:topdresseur-emma:1":{"id":1103,"region":"johto"},"trainer:route-33:montagnard-olwen:1":{"id":1091,"region":"johto"},"trainer:route-34:gamin-gontran:1":{"id":1006,"region":"johto"},"trainer:route-34:policier-nicolas:1":{"id":1007,"region":"johto"},"trainer:route-34:pokefan-brandon:1":{"id":1008,"region":"johto"},"trainer:route-34:pique-niqueuse-albertine:1":{"id":1118,"region":"johto"},"trainer:route-34:gamin-ian:1":{"id":1119,"region":"johto"},"trainer:route-34:campeur-matthias:1":{"id":1120,"region":"johto"},"trainer:route-34:topdresseur-maria:1":{"id":1121,"region":"johto"},"trainer:route-34:topdresseur-irene:1":{"id":1122,"region":"johto"},"trainer:route-34:topdresseur-amy:1":{"id":1123,"region":"johto"},"trainer:route-35:policier-baptiste:1":{"id":1009,"region":"johto"},"trainer:route-35:pique-niqueuse-kala:1":{"id":1124,"region":"johto"},"trainer:route-35:campeur-amilcar:1":{"id":1125,"region":"johto"},"trainer:route-35:pique-niqueuse-brooke:1":{"id":1126,"region":"johto"},"trainer:route-35:campeur-yvan:1":{"id":1127,"region":"johto"},"trainer:route-35:clown-anthony:1":{"id":1128,"region":"johto"},"trainer:route-35:scout-henri:1":{"id":1129,"region":"johto"},"trainer:route-35:ornithologue-greg:1":{"id":1130,"region":"johto"},"trainer:route-35:crache-feu-bimbo:1":{"id":1131,"region":"johto"},"trainer:parc-naturel:pokefan-jade:1":{"id":1133,"region":"johto"},"trainer:parc-naturel:fillette-jezebel:1":{"id":1134,"region":"johto"},"trainer:parc-naturel:pokefan-william:1":{"id":1135,"region":"johto"},"trainer:parc-naturel:eleve-timeo:1":{"id":1136,"region":"johto"},"trainer:route-42:montagnard-moise:1":{"id":1018,"region":"johto"},"trainer:route-42:pecheur-conan:1":{"id":1154,"region":"johto"},"trainer:route-42:pokemaniac-seb:1":{"id":1155,"region":"johto"},"trainer:mont-creuset:pokemaniac-augustin:1":{"id":1256,"region":"johto"},"trainer:mont-creuset:intello-gauvain:1":{"id":1257,"region":"johto"},"trainer:mont-creuset:intello-guillaume:1":{"id":1258,"region":"johto"},"trainer:mont-creuset:karateka-fei:1":{"id":1259,"region":"johto"},"trainer:route-43:pecheur-eugene:1":{"id":1019,"region":"johto"},"trainer:route-43:campeur-remi:1":{"id":1156,"region":"johto"},"trainer:route-43:pique-niqueuse-flavie:1":{"id":1157,"region":"johto"},"trainer:route-43:pokemaniac-wilfrid:1":{"id":1158,"region":"johto"},"trainer:route-43:pokemaniac-robert:1":{"id":1159,"region":"johto"},"trainer:route-43:pokemaniac-thomas:1":{"id":1160,"region":"johto"},"trainer:lac-colere:pecheur-panis:1":{"id":1020,"region":"johto"},"trainer:lac-colere:pecheur-lucas:1":{"id":1021,"region":"johto"},"trainer:lac-colere:topdresseur-sally:1":{"id":1023,"region":"johto"},"trainer:route-44:kinesiste-gabriel:1":{"id":1024,"region":"johto"},"trainer:route-44:pecheur-marius:1":{"id":1025,"region":"johto"},"trainer:route-44:topdresseur-alizee:1":{"id":1026,"region":"johto"},"trainer:route-44:topdresseur-abib:1":{"id":1027,"region":"johto"},"trainer:route-44:pecheur-renan:1":{"id":1183,"region":"johto"},"trainer:route-44:pokemaniac-franck:1":{"id":1184,"region":"johto"},"trainer:route-44:ornithologue-alban:1":{"id":1185,"region":"johto"},"trainer:ebenelle:topdresseur-pablo:1":{"id":1208,"region":"johto"},"trainer:ebenelle:topdresseur-linda:1":{"id":1209,"region":"johto"},"trainer:ebenelle:topdresseur-yves:1":{"id":1210,"region":"johto"},"trainer:ebenelle:topdresseur-alix:1":{"id":1211,"region":"johto"},"trainer:ebenelle:topdresseur-marin:1":{"id":1212,"region":"johto"},"trainer:antre-du-dragon:topdresseur-tilio:1":{"id":1199,"region":"johto"},"trainer:antre-du-dragon:topdresseur-enola:1":{"id":1200,"region":"johto"},"trainer:antre-du-dragon:jumelles-line-lana:1":{"id":1201,"region":"johto"},"trainer:antre-du-dragon:admin-lance:1":{"id":1207,"region":"johto"},"trainer:route-45:montagnard-juste:1":{"id":1161,"region":"johto"},"trainer:route-45:topdresseur-jean:1":{"id":1162,"region":"johto"},"trainer:route-45:montagnard-noa:1":{"id":1163,"region":"johto"},"trainer:route-45:topdresseur-karin:1":{"id":1164,"region":"johto"},"trainer:route-45:karateka-jacky:1":{"id":1165,"region":"johto"},"trainer:route-45:montagnard-firmin:1":{"id":1166,"region":"johto"},"trainer:route-45:montagnard-lucien:1":{"id":1167,"region":"johto"},"trainer:route-46:montagnard-edgar:1":{"id":1016,"region":"johto"},"trainer:route-46:campeur-laurent:1":{"id":1240,"region":"johto"},"trainer:route-46:pique-niqueuse-erin:1":{"id":1241,"region":"johto"},"trainer:route-27:topdresseur-leia:1":{"id":1187,"region":"johto"},"trainer:route-27:topdresseur-felix:1":{"id":1188,"region":"johto"},"trainer:route-27:ornithologue-brett:1":{"id":1189,"region":"johto"},"trainer:route-27:topdresseur-hatem:1":{"id":1190,"region":"johto"},"trainer:route-27:kinesiste-nataniel:1":{"id":1191,"region":"johto"},"trainer:route-27:topdresseur-audrey:1":{"id":1192,"region":"johto"},"trainer:route-26:pecheur-mateo:1":{"id":1193,"region":"johto"},"trainer:route-26:kinesiste-anselme:1":{"id":1194,"region":"johto"},"trainer:route-26:topdresseur-cathy:1":{"id":1195,"region":"johto"},"trainer:route-26:topdresseur-sean:1":{"id":1196,"region":"johto"},"trainer:route-26:topdresseur-jack:1":{"id":1197,"region":"johto"},"trainer:route-26:topdresseur-carina:1":{"id":1198,"region":"johto"},"trainer:doc:volucite:employee-aurora:1":{"id":691,"region":"unys"},"trainer:doc:volucite:employe-ridge:1":{"id":692,"region":"unys"},"trainer:doc:arene-de-volucite:clown-jagoba:1":{"id":734,"region":"unys"},"trainer:doc:arene-de-volucite:clown-garry:1":{"id":736,"region":"unys"},"trainer:doc:arene-de-volucite:clown-jenaro:1":{"id":737,"region":"unys"},"trainer:doc:arene-de-parsemille:pilote-servando:1":{"id":149,"region":"unys"},"trainer:doc:arene-de-parsemille:pilote-connor:1":{"id":150,"region":"unys"},"trainer:doc:arene-de-parsemille:pilote-tariq:1":{"id":151,"region":"unys"},"trainer:doc:arene-de-parsemille:pilote-sigmund:1":{"id":152,"region":"unys"},"trainer:doc:arene-de-parsemille:pilote-george:1":{"id":332,"region":"unys"},"trainer:mont-renenvers:team-galaxie-sbire:1":{"id":853,"region":"unys"},"trainer:doc:centre-commercial-r9:serveur-ulrik:1":{"id":11,"region":"unys"},"trainer:doc:centre-commercial-r9:serveuse-madeleine:1":{"id":12,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-jorian:1":{"id":350,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-chantal:1":{"id":351,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-enzo:1":{"id":352,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-esperance:1":{"id":353,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-ezio:1":{"id":354,"region":"unys"},"trainer:doc:arene-de-papeloa:topdresseur-jemma:1":{"id":355,"region":"unys"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:3":{"id":807,"region":"unys"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:4":{"id":809,"region":"unys"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:medecin-kiritz:1":{"id":811,"region":"unys"},"trainer:doc:phare-d-oliville:gentleman-louis:1":{"id":1035,"region":"johto"},"trainer:doc:phare-d-oliville:marin-logan:1":{"id":1036,"region":"johto"},"trainer:doc:phare-d-oliville:marin-noe:1":{"id":1037,"region":"johto"},"trainer:doc:phare-d-oliville:ornithologue-tony:1":{"id":1038,"region":"johto"},"trainer:doc:phare-d-oliville:ornithologue-tom:1":{"id":1039,"region":"johto"},"trainer:doc:phare-d-oliville:fillette-aurore:1":{"id":1040,"region":"johto"},"trainer:doc:phare-d-oliville:gentleman-tancred:1":{"id":1041,"region":"johto"},"trainer:doc:phare-d-oliville:marin-alberto:1":{"id":1042,"region":"johto"},"trainer:doc:phare-d-oliville:marin-jonas:1":{"id":1043,"region":"johto"},"trainer:doc:ecorcia:scout-jean-loic:1":{"id":1104,"region":"johto"},"trainer:doc:ecorcia:scout-foulque:1":{"id":1105,"region":"johto"},"trainer:doc:ecorcia:scout-arnaud:1":{"id":1106,"region":"johto"},"trainer:doc:ecorcia:jumelles-lia-liz:1":{"id":1107,"region":"johto"},"trainer:puits-ramoloss:team-flare-sbire:2":{"id":1111,"region":"johto"},"trainer:doc:doublonville:fillette-barbara:1":{"id":1137,"region":"johto"},"trainer:doc:doublonville:fillette-jennifer:1":{"id":1138,"region":"johto"},"trainer:doc:doublonville:canon-victoria:1":{"id":1139,"region":"johto"},"trainer:doc:doublonville:canon-carla:1":{"id":1140,"region":"johto"},"trainer:doc:doublonville:pokemaniac-donald:1":{"id":1142,"region":"johto"},"trainer:doc:doublonville:intello-teru:1":{"id":1143,"region":"johto"},"trainer:doc:doublonville:pokemaniac-issac:1":{"id":1144,"region":"johto"},"trainer:doc:doublonville:intello-eric:1":{"id":1145,"region":"johto"},"trainer:doc:doublonville:scientifique-garett:1":{"id":1221,"region":"johto"},"trainer:doc:doublonville:scientifique-trenton:1":{"id":1223,"region":"johto"},"trainer:doc:doublonville:scientifique-orson:1":{"id":1230,"region":"johto"},"trainer:doc:doublonville:scientifique-duncan:1":{"id":1231,"region":"johto"},"trainer:doc:acajou:skieuse-luna:1":{"id":1148,"region":"johto"},"trainer:doc:acajou:snowboardeur-elliot:1":{"id":1149,"region":"johto"},"trainer:doc:acajou:snowboardeur-esteban:1":{"id":1150,"region":"johto"},"trainer:doc:acajou:snowboardeur-kylian:1":{"id":1151,"region":"johto"},"trainer:doc:acajou:skieuse-calipso:1":{"id":1152,"region":"johto"},"trainer:doc:arene-de-pavonnay:gamin-osric:1":{"id":171,"region":"unys"},"trainer:doc:arene-de-pavonnay:fillette-mariko:1":{"id":172,"region":"unys"},"trainer:doc:volucite:loubard-ricky:1":{"id":754,"region":"unys"},"trainer:doc:volucite:danseur-jean-paul:1":{"id":755,"region":"unys"},"trainer:doc:volucite:guitariste-brigitte:1":{"id":756,"region":"unys"},"trainer:doc:janusia:team-plasma-sbire:2":{"id":587,"region":"unys"},"trainer:route-20:pokemon-ranger-abdel:1":{"id":386,"region":"unys"}}));

const bossRules=new Map(Object.entries({"trainer:boss:unys:tcheren":{"region":"unys","bit":0},"trainer:boss:unys:strykna":{"region":"unys","bit":1},"trainer:boss:unys:artie":{"region":"unys","bit":2},"trainer:boss:unys:inezia":{"region":"unys","bit":3},"trainer:boss:unys:bardane":{"region":"unys","bit":4},"trainer:boss:unys:carolina":{"region":"unys","bit":5},"trainer:boss:unys:watson":{"region":"unys","bit":6},"trainer:boss:unys:amana":{"region":"unys","bit":7},"trainer:mauville:champion-albert:1":{"region":"johto","bit":0},"trainer:boss:johto:hector":{"region":"johto","bit":1},"trainer:boss:johto:blanche":{"region":"johto","bit":2},"trainer:rosalia:champion-mortimer:1":{"region":"johto","bit":3},"trainer:irisia:champion-chuck:1":{"region":"johto","bit":4},"trainer:oliville:champion-jasmine:1":{"region":"johto","bit":5},"trainer:boss:johto:fredo":{"region":"johto","bit":6},"trainer:ebenelle:champion-sandra:1":{"region":"johto","bit":7},"trainer:boss:school:trovato":{"event":"school"},"trainer:boss:school:tierno":{"event":"school"},"trainer:boss:school:sannah":{"event":"school"},"trainer:pavonnay:dresseur-pokemon-rival:1":{"event":"rivalPavonnay"},"trainer:ranch-d-amaillide:dresseur-pokemon-rival:1":{"event":"rivalRanch"},"trainer:vaguelone:dresseur-pokemon-rival:1":{"event":"rivalVaguelone"},"trainer:doc:entrelasque:team-plasma-lilien:1":{"event":"lacunos"},"trainer:doc:janusia:team-plasma-ombre:1":{"event":"opelucid"},"trainer:doc:janusia:team-plasma-lilien:1":{"event":"opelucid"},"trainer:doc:fregate-plasma-route-21:team-plasma-lilien:1":{"event":"plasmaFinal"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-nikolai:1":{"event":"colressFinal"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-ombre:1":{"event":"plasmaFinal"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-lilien:1":{"event":"plasmaFinal"},"trainer:grotte-cyclopeenne:team-plasma-ghetis:1":{"event":"ghetsis"},"trainer:route-victoire:dresseur-pokemon-rival:1":{"event":"rivalVictoryRoad"},"trainer:doc:ligue-pokemon:conseil-4-anis:1":{"event":"firstLeague"},"trainer:doc:ligue-pokemon:conseil-4-kunz:1":{"event":"firstLeague"},"trainer:doc:ligue-pokemon:conseil-4-pieris:1":{"event":"firstLeague"},"trainer:doc:ligue-pokemon:conseil-4-percila:1":{"event":"firstLeague"},"trainer:doc:ligue-pokemon:maitre-de-la-ligue-iris:1":{"event":"firstLeague"},"trainer:doc:pokewood:19-20-dresseur-aurore:1":{"flag":12755},"trainer:doc:volucite:employe-didier:1":{"flag":362},"trainer:doc:volucite:game-freak-morimoto:1":{"flag":2739},"trainer:doc:volucite:game-freak-nishino:1":{"flag":2762},"trainer:doc:volucite:pokefan-pippa:1":{"flag":12498},"trainer:doc:meanville:chef-metro-chammal:1":{"flag":764},"trainer:doc:meanville:chef-metro-chamsin:1":{"flag":764},"trainer:doc:meanville:champion-voltere:1":{"flag":12531},"trainer:doc:port-yoneuve:dresseur-pokemon-rival:1":{"flag":2779},"trainer:route-6:champion-lem:1":{"flag":12756},"trainer:doc:arene-de-parsemille:champion-cornelia:1":{"flag":12757},"trainer:doc:centre-commercial-r9:maitre-de-la-ligue-dianthea:1":{"flag":12648},"trainer:doc:janusia:maitre-de-la-ligue-tarak:1":{"flag":12651},"trainer:doc:arene-de-papeloa:champion-donna:1":{"flag":12649},"trainer:mont-argente-sommet:19-20-dresseur-red:1":{"flag":2810},"trainer:doc:plateau-indigo:conseil-4-clement:1":{"flag":13841},"trainer:doc:plateau-indigo:conseil-4-koga:1":{"flag":13842},"trainer:doc:plateau-indigo:conseil-4-aldo:1":{"flag":13843},"trainer:doc:plateau-indigo:conseil-4-marion:1":{"flag":13844},"trainer:doc:amaillide:eleve-julius:1":{"var":16550,"value":1},"trainer:doc:amaillide:eleve-sari:1":{"var":16550,"value":1},"trainer:doc:volucite:eleve-bret:1":{"var":16637,"value":1},"trainer:doc:arene-de-volucite:clown-jack:1":{"var":16541,"value":1},"trainer:doc:port-yoneuve:fan-de-moto-raphael:1":{"var":16535,"value":2},"trainer:doc:arene-de-port-yoneuve:ouvrier-orti:1":{"var":16574,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-tom:1":{"var":16573,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-gabino:1":{"var":16571,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-neal:1":{"var":16572,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-tibalt:1":{"var":16570,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-nobuo:1":{"var":16569,"value":1},"trainer:doc:arene-de-port-yoneuve:ouvrier-conner:1":{"var":16575,"value":1},"trainer:egouts-de-volucite:team-plasma-sbire:1":{"event":"sewers"},"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:2":{"event":"driftveilFrigate"},"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:3":{"event":"driftveilFrigate"},"trainer:doc:entrelasque:team-plasma-sbire:1":{"event":"lacunos"},"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:3":{"event":"plasmaFinal"},"trainer:grotte-cyclopeenne:team-plasma-sbire:1":{"event":"ghetsis"},"trainer:doc:arene-d-ondes-sur-mer:major-bob:1":{"flag":12465},"trainer:vaguelone:champion-ondine:1":{"flag":12647},"trainer:doc:arene-de-meanville:champion-valeriane:1":{"var":20529,"value":1},"trainer:flocombe:champion-zhu:1":{"var":20572,"value":1},"trainer:route-18:champion-lovis-le-teigneux:1":{"flag":849},"trainer:doc:port-yoneuve:dresseur-pokemon-auric:1":{"flag":715},"trainer:vaguelone:dresseur-pokemon-cynthia:1":{"flag":2745},"trainer:tour-chetiflor:19-20-dresseur-silver:1":{"var":20747,"value":1},"trainer:puits-ramoloss:admin-de-la-team-flare-myosotis:1":{"var":20749,"value":9},"trainer:rosalia:team-rocket-sbire:1":{"var":20745,"min":2,"max":3},"trainer:antre-du-dragon:team-rocket-sbire:1":{"var":20855,"value":1},"trainer:rosalia:19-20-dresseur-a-z:1":{"var":20877,"min":2,"max":3},"trainer:route-victoire-johto:19-20-dresseur-silver:1":{"var":20866,"value":1},"trainer:doc:doublonville:admin-de-la-team-flare-brasenie:1":{"flag":13760},"trainer:doc:acajou:team-flare-xanthin:1":{"var":20847,"min":4,"max":10},"trainer:doc:acajou:admin-de-la-team-flare-ancolie:1":{"var":20847,"min":9,"max":10},"trainer:doc:acajou:team-flare-sbire:3":{"var":20847,"min":9,"max":10},"trainer:grotte-littorale:team-plasma-nikolai:1":{"var":20543,"min":5,"max":9},"trainer:doc:monde-distorsion:boss-de-la-team-galaxie-helio:1":{"var":20543,"min":8,"max":9},"trainer:veine-souterraine:team-skull-sbire:1":{"var":20552,"min":3,"max":11},"trainer:veine-souterraine:team-skull-sbire:2":{"var":20552,"min":3,"max":11},"trainer:ogoesse:19-20-dresseur-gladio:1":{"var":20552,"min":4,"max":11},"trainer:vestiges-du-reve:boss-de-la-team-skull-guzma:1":{"var":20552,"min":5,"max":11},"trainer:vestiges-du-reve:admin-de-la-team-skull-apocyne:1":{"var":20552,"min":5,"max":11},"trainer:doc:renouet:employe-de-la-fondation-ther-employe:1":{"var":20552,"min":7,"max":11},"trainer:doc:renouet:employe-de-la-fondation-ther-employe:2":{"var":20552,"min":7,"max":11},"trainer:doc:ultra-abysses:mere-chimere-elsa-mina:1":{"var":20555,"min":3,"max":5},"trainer:route-4:dresseur-pokemon-nikolai:1":{"flag":757},"trainer:labo-p2:dresseur-pokemon-nikolai:1":{"flag":2793},"trainer:route-20:team-plasma-sbire:1":{"var":16556,"min":7,"max":8},"trainer:ondes-sur-mer:team-plasma-sbire:1":{"var":16556,"min":6,"max":8},"trainer:doc:volucite:employe-christian:1":{"flag":210},"trainer:doc:volucite:team-galaxie-sbire:1":{"flag":12518},"trainer:doc:meanville:team-plasma-sbire:1":{"var":16576,"value":4},"trainer:doc:meanville:team-plasma-sbire:2":{"var":16576,"value":4},"trainer:doc:meanville:mademoiselle-carine:1":{"flag":378},"trainer:doc:meanville:richard-roland:1":{"flag":377},"trainer:doc:fregate-plasma-port-yoneuve:team-plasma-sbire:1":{"var":16624,"min":2,"max":4},"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:4":{"event":"plasmaFinal"},"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:5":{"event":"plasmaFinal"},"trainer:rosalia:team-rocket-sbire:2":{"var":20861,"min":3,"max":10},"trainer:rosalia:team-rocket-sbire:3":{"var":20861,"min":3,"max":10},"trainer:bois-aux-chenes:team-rocket-sbire:1":{"var":20832,"value":1},"trainer:doc:doublonville:boss-de-la-team-flare-lysandre:1":{"var":20856,"min":8,"max":20},"trainer:ebenelle:team-rocket-sbire:1":{"flag":16310},"trainer:grotte-littorale:team-galaxie-sbire:1":{"ids":[850,851],"region":"unys"},"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:1":{"ids":[343,436,437,801,802],"region":"unys"},"trainer:doc:fregate-plasma-route-21:team-plasma-sbire:2":{"ids":[426,427,428,429,800,812],"region":"unys"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:1":{"ids":[431,445,446,447,448,449,808],"region":"unys"},"trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:2":{"ids":[452,453,454,810],"region":"unys"},"trainer:vestiges-du-reve:team-skull-sbire:1":{"ids":[838,840,842],"region":"unys"},"trainer:vestiges-du-reve:team-skull-sbire:2":{"ids":[839,841,843],"region":"unys"},"trainer:tour-carillon:team-rocket-sbire:1":{"ids":[1252,1253],"region":"johto"},"trainer:puits-ramoloss:team-flare-sbire:1":{"ids":[1109,1110],"region":"johto"},"trainer:doc:doublonville:team-flare-sbire:1":{"ids":[1215,1217,1218,1219,1220,1222,1224,1226,1227,1228,1233,1234],"region":"johto"},"trainer:doc:doublonville:team-flare-sbire:2":{"ids":[1216,1229,1232],"region":"johto"},"trainer:doc:acajou:team-flare-sbire:1":{"ids":[1168,1172,1173,1174,1177,1178],"region":"johto"},"trainer:doc:acajou:team-flare-sbire:2":{"ids":[1169],"region":"johto"},"trainer:doc:palais-de-n:dresseur-pokemon-n:1":{"var":16660,"min":2,"max":3},"trainer:doc:amaillide:dresseur-pokemon-goyah:1":{"flag":428},"trainer:route-5:dresseur-pokemon-tcheren:1":{"flag":438},"trainer:route-1:dresseur-pokemon-bianca:1":{"var":16694,"value":2},"trainer:doc:janusia:team-plasma-sbire:1":{"ids":[585,586],"region":"unys"},"trainer:doc:ruines-sinjoh:dresseur-pokemon-cynthia:1":{"var":20873,"min":1,"max":3},"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-anis:1":{"event":"rematchAnis"},"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-kunz:1":{"event":"rematchKunz"},"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-pieris:1":{"event":"rematchPieris"},"trainer:doc:revanche-de-la-ligue-pokemon:conseil-4-percila:1":{"event":"rematchPercila"},"trainer:doc:revanche-de-la-ligue-pokemon:maitre-de-la-ligue-iris:1":{"event":"rematchIris"},"trainer:doc:plateau-indigo:maitre-de-la-ligue-peter:1":{"flag":13611},"trainer:flocombe:team-plasma-ombre:1":{"shadowWin":1},"trainer:flocombe:team-plasma-ombre:2":{"shadowWin":2},"trainer:flocombe:team-plasma-ombre:3":{"shadowWin":3}}));
const gymBadgeFallback=new Map(Object.entries({"trainer:doc:arene-de-pavonnay:gamin-osric:1":{"region":"unys","bit":0},"trainer:doc:arene-de-pavonnay:fillette-mariko:1":{"region":"unys","bit":0},"trainer:doc:arene-d-ondes-sur-mer:loubard-brutus:1":{"region":"unys","bit":1},"trainer:doc:arene-d-ondes-sur-mer:guitariste-lou:1":{"region":"unys","bit":1},"trainer:doc:arene-de-volucite:clown-jagoba:1":{"region":"unys","bit":2},"trainer:doc:arene-de-volucite:clown-jack:1":{"region":"unys","bit":2},"trainer:doc:arene-de-volucite:clown-garry:1":{"region":"unys","bit":2},"trainer:doc:arene-de-volucite:clown-jenaro:1":{"region":"unys","bit":2},"trainer:doc:arene-de-meanville:canon-tesla:1":{"region":"unys","bit":3},"trainer:doc:arene-de-meanville:canon-fremy:1":{"region":"unys","bit":3},"trainer:doc:arene-de-meanville:canon-ampera:1":{"region":"unys","bit":3},"trainer:doc:arene-de-port-yoneuve:ouvrier-orti:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-tom:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-gabino:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-neal:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-tibalt:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-nobuo:1":{"region":"unys","bit":4},"trainer:doc:arene-de-port-yoneuve:ouvrier-conner:1":{"region":"unys","bit":4},"trainer:doc:arene-de-parsemille:pilote-servando:1":{"region":"unys","bit":5},"trainer:doc:arene-de-parsemille:pilote-connor:1":{"region":"unys","bit":5},"trainer:doc:arene-de-parsemille:pilote-tariq:1":{"region":"unys","bit":5},"trainer:doc:arene-de-parsemille:pilote-sigmund:1":{"region":"unys","bit":5},"trainer:doc:arene-de-parsemille:pilote-george:1":{"region":"unys","bit":5},"trainer:doc:arene-de-janusia:venerable-marko:1":{"region":"unys","bit":6},"trainer:doc:arene-de-janusia:venerable-brett:1":{"region":"unys","bit":6},"trainer:doc:arene-de-janusia:venerable-malo:1":{"region":"unys","bit":6},"trainer:doc:arene-de-janusia:venerable-jamel:1":{"region":"unys","bit":6},"trainer:doc:arene-de-janusia:venerable-danika:1":{"region":"unys","bit":6},"trainer:doc:arene-de-papeloa:topdresseur-jorian:1":{"region":"unys","bit":7},"trainer:doc:arene-de-papeloa:topdresseur-chantal:1":{"region":"unys","bit":7},"trainer:doc:arene-de-papeloa:topdresseur-enzo:1":{"region":"unys","bit":7},"trainer:doc:arene-de-papeloa:topdresseur-esperance:1":{"region":"unys","bit":7},"trainer:doc:arene-de-papeloa:topdresseur-ezio:1":{"region":"unys","bit":7},"trainer:doc:arene-de-papeloa:topdresseur-jemma:1":{"region":"unys","bit":7},"trainer:mauville:ornithologue-ben:1":{"region":"johto","bit":0},"trainer:mauville:ornithologue-elie:1":{"region":"johto","bit":0},"trainer:doc:ecorcia:scout-jean-loic:1":{"region":"johto","bit":1},"trainer:doc:ecorcia:scout-foulque:1":{"region":"johto","bit":1},"trainer:doc:ecorcia:scout-arnaud:1":{"region":"johto","bit":1},"trainer:doc:ecorcia:jumelles-lia-liz:1":{"region":"johto","bit":1},"trainer:doc:doublonville:fillette-barbara:1":{"region":"johto","bit":2},"trainer:doc:doublonville:fillette-jennifer:1":{"region":"johto","bit":2},"trainer:doc:doublonville:canon-victoria:1":{"region":"johto","bit":2},"trainer:doc:doublonville:canon-carla:1":{"region":"johto","bit":2},"trainer:rosalia:medium-marilou:1":{"region":"johto","bit":3},"trainer:rosalia:medium-rika:1":{"region":"johto","bit":3},"trainer:rosalia:medium-serena:1":{"region":"johto","bit":3},"trainer:rosalia:medium-marthe:1":{"region":"johto","bit":3},"trainer:irisia:karateka-hiro:1":{"region":"johto","bit":4},"trainer:irisia:karateka-lao:1":{"region":"johto","bit":4},"trainer:irisia:karateka-ryu:1":{"region":"johto","bit":4},"trainer:irisia:karateka-ping:1":{"region":"johto","bit":4},"trainer:oliville:canon-oriane:1":{"region":"johto","bit":5},"trainer:doc:acajou:skieuse-luna:1":{"region":"johto","bit":6},"trainer:doc:acajou:snowboardeur-elliot:1":{"region":"johto","bit":6},"trainer:doc:acajou:snowboardeur-esteban:1":{"region":"johto","bit":6},"trainer:doc:acajou:snowboardeur-kylian:1":{"region":"johto","bit":6},"trainer:doc:acajou:skieuse-calipso:1":{"region":"johto","bit":6},"trainer:ebenelle:topdresseur-pablo:1":{"region":"johto","bit":7},"trainer:ebenelle:topdresseur-linda:1":{"region":"johto","bit":7},"trainer:ebenelle:topdresseur-yves:1":{"region":"johto","bit":7},"trainer:ebenelle:topdresseur-alix:1":{"region":"johto","bit":7},"trainer:ebenelle:topdresseur-marin:1":{"region":"johto","bit":7}}));
// Mandatory route gates: later Unova badges prove the earlier battle.
// Keep the regular trainer/event detection as the primary alternative.
// Route 5 and Driftveil Charles are separate fights: only Route 5 is mandatory.
const storyBadgeFallback=new Map([
 ['trainer:route-20:montagnard-jurgen:1',1], // Jerome: before Roxie
 ['trainer:route-4:dresseur-pokemon-nikolai:1',3], // Colress: before Elesa
 ['trainer:route-5:fan-de-moto-raphael:1',4] // Charles: before Clay
]);
// Virbank's three scripted Worker battles set quest flags, not regular trainer bits.
// IDs and flags from the original field script virbank_complex_2.s; confirmed on BB2 saves.
const workerQuestFlags=new Map([
 ['trainer:z-i-d-ondes-sur-mer:ouvrier-mathias:1',0x0133],
 ['trainer:z-i-d-ondes-sur-mer:ouvrier-javier:1',0x0134],
 ['trainer:z-i-d-ondes-sur-mer:ouvrier-norbert:1',0x0135]
]);
// Only repeatable Pokémon Breeders reset their battle flag on map reload.
bossRules.set("trainer:doc:meanville:champion-mashynn:1",{flag:12468});
const breederKeys=new Set([...trainerMap.keys()].filter(k=>/:eleve(?:ur|use)-pokemon-/.test(k)));
const redKey='trainer:mont-argente-sommet:19-20-dresseur-red:1';
const breederPrefix='bb2-repeatable-trainer-wins-v1:';
const breederCache=new Map();
function breederIdentity(decoded){return typeof decoded?.shadowIdentity==='string'&&decoded.shadowIdentity?decoded.shadowIdentity:null;}
function breederWins(decoded){
 const id=breederIdentity(decoded);if(!id)return new Set();
 const wins=breederCache.get(id)||new Set();
 try{const saved=JSON.parse(localStorage.getItem(breederPrefix+id)||'[]');if(Array.isArray(saved))for(const k of saved)if(breederKeys.has(k)||k===redKey)wins.add(k);}catch{}
 breederCache.set(id,wins);return wins;
}
function rememberBreederWins(decoded){
 const id=breederIdentity(decoded);if(!id)return;
 const wins=breederWins(decoded);let changed=false;
 // Mt. Silver script 1293 sets this flag on the victory branch only.
 if(decoded.trainerEventFlags?.[0xafa]===true&&!wins.has(redKey)){wins.add(redKey);changed=true;}
 for(const k of breederKeys){const e=trainerMap.get(k),ids=e.region==='johto'?decoded.trainerWinsJohto:decoded.trainerWinsUnys;
  if(Array.isArray(ids)&&ids.includes(e.id)&&!wins.has(k)){wins.add(k);changed=true;}}
 if(changed)try{localStorage.setItem(breederPrefix+id,JSON.stringify([...wins]));}catch{}
}
const towerBosses=new Map([
 ['trainer:black-tower:1',['black',1]],
 ['trainer:black-tower:2',['black',2]],
 ['trainer:black-tower:3',['black',3]],
 ['trainer:black-tower:4',['black',4]],
 ['trainer:black-tower:5',['black',5]],
 ['trainer:black-tower:6',['black',6]],
 ['trainer:black-tower:7',['black',7]],
 ['trainer:black-tower:8',['black',8]],
 ['trainer:black-tower:9',['black',9]],
 ['trainer:black-tower:10',['black',10]],
 ['trainer:doc:ailleurs:dresseur-boss-marilou:1',['white',1]],
 ['trainer:doc:ailleurs:dresseur-boss-mac:1',['white',2]],
 ['trainer:doc:ailleurs:dresseur-boss-saria:1',['white',3]],
 ['trainer:doc:ailleurs:dresseur-boss-dimitar:1',['white',4]],
 ['trainer:doc:ailleurs:dresseur-boss-nadia:1',['white',5]],
 ['trainer:doc:ailleurs:dresseur-boss-miloje:1',['white',6]],
 ['trainer:doc:ailleurs:dresseur-boss-marianne:1',['white',7]],
 ['trainer:doc:ailleurs:dresseur-boss-yamato:1',['white',8]],
 ['trainer:doc:ailleurs:dresseur-boss-lyra:1',['white',9]],
 ['trainer:doc:ailleurs:dresseur-boss-harry:1',['white',10]],
]);
function isTrainerDefeated(key){
 if(key===redKey&&(state.imported?.trainerEventFlags?.[0xafa]===true||breederWins(state.imported).has(key)))return true;
 const boss=towerBosses.get(key);
 if(boss)return state.imported?.tower?.[boss[0]]>=boss[1];
 // Celestial Tower (scripts 676/678/680/682): the quest advances only after each scripted win.
 // Stage 1 is acceptance; stages 2..5 prove successive wins; 6/7 retain all four.
 const celestialStage=state.imported?.trainerEventVars?.[16622];
 const celestialIndex=[
  'trainer:tour-des-cieux:serveuse-enola:1',
  'trainer:tour-des-cieux:maitresse-dorothee:1',
  'trainer:tour-des-cieux:employee-eulalie:1',
  'trainer:tour-des-cieux:gouvernante-alisa:1'
 ].indexOf(key);
 if(celestialIndex>=0&&state.imported?.storyEvents?.firstLeague===true&&
    Number.isInteger(celestialStage)&&celestialStage>=celestialIndex+2&&celestialStage<=7)return true;
 // Mt. Mortar 1731:8 sets 0x350d on victory before checking party space.
 // 0x350c belongs to this gift alone. Owning a Tyrogue proves neither event.
 if(key==='trainer:mont-creuset:karateka-fei:1'){
  const flags=state.imported?.trainerEventFlags;
  if(flags?.[0x350d]===true||flags?.[0x350c]===true)return true;
 }
 // Li/Jehan uses a scripted reward flag even when the regular victory bit is absent.
 if(key==='trainer:tour-chetiflor:ancien-jehan:1'&&state.imported?.trainerEventFlags?.[0x3476]===true)return true;
 // Scripted battles with a separate post-victory step. Keep the
 // ordinary flag fallback for versions that also record the battle.
 const id=trainerMap.get(key)?.id;
 const vars=state.imported?.trainerEventVars;
 // Route 34, script 1361. The last step is the reward, not another fight.
 const stage=vars?.[0x5162];
 if(Number.isInteger(stage)&&stage>=1&&stage<=3&&
    (id===1121||id===1122||(id===1123&&stage>=2)))return true;
 // P2 Lab script 478 and Route 5 script 658 (both battle variants).
 if(id===135&&[3,4].includes(vars?.[0x408f]))return true;
 if(id===848&&[8,9,10,11].includes(vars?.[0x5048]))return true;
 if(id===339&&state.imported?.trainerEventFlags?.[0x2f8]===true)return true;
 if(id===177&&vars?.[0x40d4]===1)return true; // Village Bridge, 510
 if(id===493&&vars?.[0x40f9]===4)return true; // Striaton, 30
 if(id===580&&state.imported?.trainerEventFlags?.[0x363]===true)return true; // Seaside Cave, 1030
 if(id>=754&&id<=756&&[1,2,3].includes(vars?.[0x4147])&&vars[0x4147]>=id-753)return true; // Castelia, 1002
 if(id===1207&&[1,2,3,4].includes(vars?.[0x5175]))return true; // Dragon's Den, 1649
 if((id===1254||id===1255)&&[4,5,6].includes(vars?.[0x517e]))return true; // Bell Tower, 1715
 const workerFlag=workerQuestFlags.get(key);
 if(workerFlag!==undefined&&state.imported?.trainerEventFlags?.[workerFlag]===true)return true;
 const requiredBadge=storyBadgeFallback.get(key);
 const unysMask=state.imported?.unysBadgeMask;
 if(requiredBadge!==undefined&&Number.isInteger(unysMask)&&!!(unysMask&(1<<requiredBadge)))return true;
 const gym=gymBadgeFallback.get(key);
 if(gym){
  const mask=gym.region==='johto'?state.imported?.johtoBadgeMask:state.imported?.unysBadgeMask;
  if(Number.isInteger(mask)&&!!(mask&(1<<gym.bit)))return true;
 }
 const rule=bossRules.get(key);
 if(rule){
  const imported=state.imported;
  if(rule.shadowWin!==undefined)return imported?.storyEvents?.shadowItemCollected===true||(imported?.shadowTracker?.candidates??0)>=rule.shadowWin;
  if(rule.event==='school')return imported?.schoolBattlesComplete===true;
  if(rule.event)return imported?.storyEvents?.[rule.event]===true;
  if(rule.flag!==undefined)return imported?.trainerEventFlags?.[rule.flag]===true;
  if(Array.isArray(rule.ids)){
   const wins=rule.region==='johto'?imported?.trainerWinsJohto:imported?.trainerWinsUnys;
   return Array.isArray(wins)&&rule.ids.some(id=>wins.includes(id));
  }
  if(rule.var!==undefined){
   const value=imported?.trainerEventVars?.[rule.var];
   if(!Number.isInteger(value))return false;
   return rule.min!==undefined?value>=rule.min&&value<=rule.max:value===rule.value;
  }
  const mask=rule.region==='johto'?imported?.johtoBadgeMask:imported?.unysBadgeMask;
  return Number.isInteger(mask)&&!!(mask&(1<<rule.bit));
 }
 const entry=trainerMap.get(key);
 if(!entry)return false;
 // Ecruteak Dance Theater, script 1483: the five scripted fights can leave
 // all ordinary win bits clear. The script sets 0x5198 after both rewards.
 if(entry.region==='johto'&&entry.id>=1267&&entry.id<=1271){
  const d=state.imported;
  if((d?.itemEventVars?.[0x5198]??d?.trainerEventVars?.[0x5198])===1)return true;
  // A single item, a held item or a manual checklist tick is insufficient.
  const pair=bag=>Array.isArray(bag)&&bag.includes(474)&&bag.includes(482);
  if((d?.itemBagRead!==false&&pair(d?.itemBagIds))||(d?.live===true&&pair(d.liveBagIds)))return true;
 }

 const ids=entry.region==='johto'
  ?state.imported?.trainerWinsJohto
  :state.imported?.trainerWinsUnys;

 return (Array.isArray(ids)&&ids.includes(entry.id))||(/:eleve(?:ur|use)-pokemon-/.test(key)&&breederWins(state.imported).has(key));
}


// Completion credit for story-only opponents that can no longer be fought.
// Keep the ordinary battle detection separate: a skipped fight is not a win bit.
// Explicit keys only; never credit an entire city, gym or trainer class.
const eventTrainerCompletionGroups=[
 {boss:'trainer:doc:doublonville:boss-de-la-team-flare-lysandre:1',keys:[
  'trainer:doc:doublonville:team-flare-sbire:1',
  'trainer:doc:doublonville:team-flare-sbire:2',
  'trainer:doc:doublonville:admin-de-la-team-flare-brasenie:1',
  'trainer:doc:doublonville:scientifique-garett:1',
  'trainer:doc:doublonville:scientifique-trenton:1',
  'trainer:doc:doublonville:scientifique-orson:1',
  'trainer:doc:doublonville:scientifique-duncan:1'
 ]},
 {boss:'trainer:puits-ramoloss:admin-de-la-team-flare-myosotis:1',keys:[
  'trainer:puits-ramoloss:team-flare-sbire:1',
  'trainer:puits-ramoloss:team-flare-sbire:2'
 ]},
 // The final hideout stage (10), not the earlier Xanthin or Ancolie battle.
 {variable:20847,value:10,keys:[
  'trainer:doc:acajou:team-flare-sbire:1',
  'trainer:doc:acajou:team-flare-sbire:2'
 ]},
 {boss:'trainer:vestiges-du-reve:boss-de-la-team-skull-guzma:1',keys:[
  'trainer:vestiges-du-reve:team-skull-sbire:1',
  'trainer:vestiges-du-reve:team-skull-sbire:2'
 ]},
 // The existing Opelucid story proof is later than the gym badge itself.
 {event:'opelucid',keys:[
  'trainer:doc:janusia:team-plasma-sbire:1',
  'trainer:doc:janusia:team-plasma-sbire:2'
 ]},
 // After Ghetsis the frigate is no longer in its hostile story state.
 // Do not credit the doctor or the separate post-game Colress fight.
 {event:'ghetsis',keys:[
  'trainer:doc:fregate-plasma-route-21:team-plasma-sbire:1',
  'trainer:doc:fregate-plasma-route-21:team-plasma-sbire:2',
  'trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:1',
  'trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:2',
  'trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:3',
  'trainer:doc:fregate-plasma-grotte-cyclopeenne:team-plasma-sbire:4'
 ]}
];
const eventTrainerCompletion=new Map(eventTrainerCompletionGroups.flatMap(group=>group.keys.map(key=>[key,group])));
// Bell Tower: only one of the two rival battles can be fought. Capturing
// Ho-Oh proves that the choice has been completed, even without a win bit.
const bellTowerChoiceKeys=new Set([
 'trainer:tour-carillon:dresseur-pokemon-ludvina:1',
 'trainer:tour-carillon:dresseur-pokemon-ludwig:1'
]);
function isBellTowerChoiceCompleted(imported){
 if(!imported)return false;
 if([...bellTowerChoiceKeys].some(isTrainerDefeated))return true;
 // Only imported evidence, never a manual dex checkbox or pending hunt.
 return imported.caught?.includes(250)===true||
  ['present','confirmed','shinyForms','shinyFormsConfirmed'].some(field=>imported[field]?.includes('250-0')===true)||
  (imported.shinyConfirmed??imported.shinySpecies)?.includes(250)===true;
}
function isTrainerCompleted(key){
 if(isTrainerDefeated(key))return true;
 if(bellTowerChoiceKeys.has(key))return isBellTowerChoiceCompleted(state.imported);
 const group=eventTrainerCompletion.get(key),imported=state.imported;
 if(!group||!imported)return false;
 if(group.boss)return isTrainerDefeated(group.boss);
 if(group.event)return imported.storyEvents?.[group.event]===true;
 return imported.trainerEventVars?.[group.variable]===group.value;
}

// Use the very same evidence as getRunSummary, including the distinction
// between an imported species and a manually marked form.
function getMissingProfile(){
 const caught=state.imported?importCaught:speciesOwned;
 const special=getSpecialCaught(),legendary=[],badges=[];
 for(const [id,objectives] of specialObjectivesBySpecies){
  // If only the species is known, do not guess which encounter remains.
  if(special.has(id)&&!objectives.has(id)){
   for(let n=1;n<objectives.size;n++)legendary.push({key:id+'-0',unresolved:true});
   continue;
  }
  for(const o of objectives)if(!special.has(o))legendary.push({key:typeof o==='number'?o+'-0':o});
 }
 for(const [region,defs] of Object.entries(badgeDefs))defs.forEach(([name,leader],i)=>{
  if(!badgeValue(region+i,state.imported))badges.push({region,i,name,leader});
 });
 return {
  caught:bases.filter(m=>!caught.has(sid(m.k))).map(m=>m.k),
  forms:forms.filter(m=>!completed(m.k)).map(m=>m.k),
  legendary,badges,summary:getRunSummary()
 };
}
window.bb2Profile={
 hasUnknownLiveSpecies:ids=>ids.some(id=>!known.has(id)),
 getPlanInventory(){
  const d=state.imported;
  return d?{eggs:d.planEggs||[],complete:d.boxesRead===40&&d.partyRead===true&&!d.unrecognized,
   bag:d.itemBagRead?[...new Set([...(d.itemBagIds||[]),...(d.liveBagIds||[])])]:null,
   league:d.storyEvents?.firstLeague===true,johto:!!d.johtoBadgeMask,
   surf:d.tmBagIds?.includes(422),rod:d.itemBagIds?.includes(447),fresh:Array.isArray(d.planEggs)}:null;
 },
 readBackup:async blob=>{await ensureSaveReader();return window.BB2SaveReader.read(new Uint8Array(await blob.arrayBuffer()),known);},
 getTowerProgress:()=>state.imported?.tower,
 syncIdentity:()=>state.imported?.shadowIdentity,
 syncCaught:()=>state.imported?.caught||[],
 getMissingProfile,getLivingCatalogue:()=>livingCatalogue.map(m=>({...m})),getV110EventState:()=>({starter:state.imported?.trainerEventFlags?.[16335]??null,eggMoveCheat:[0,1].includes(state.imported?.trainerEventVars?.[20618])?state.imported.trainerEventVars[20618]===1:null}),getLatestSave:()=>latestSave&&(!liveSession?.snapshot||sameTrainerIdentity(latestSave.decoded,state.imported))?latestSave:null,getLiveState:()=>liveSession?.snapshot?{active:liveSession.active,waiting:liveSession.waiting,snapshot:liveSession.snapshot,pending:!liveSession.active}:null,getNormalSprite:k=>normalSprites.get(k)||'',getStorageView:()=>state.imported?{trainer:state.imported.trainer,identity:state.imported.shadowIdentity||huntIdentity(state.imported),file:state.imported.file,modified:state.imported.fileModifiedAt,boxesRead:state.imported.boxesRead,boxNames:state.imported.boxNames||null,boxMons:state.imported.boxMons||[],boxEggs:state.imported.boxEggs||[],unrecognized:state.imported.unrecognized||0,shinyForms:state.imported.shinyFormsConfirmed||state.imported.shinyForms||[]}:null,trainerDataStatus:()=>!state.imported?'none':state.imported.trainerReadRevision==='20261213-v110-preview1'&&'tower' in state.imported&&0x5162 in (state.imported.trainerEventVars||{})?'ready':'stale',getTrainerIdentity:()=>state.imported?{name:state.imported.trainer,gender:state.imported.gender}:null,getTeam:()=>Array.isArray(state.imported?.partyMons)?state.imported.partyMons:null,
 getCompanionSnapshot:()=>({identity:huntIdentity(state.imported),modified:state.imported?.fileModifiedAt??null,caught:[...(state.imported?importCaught:speciesOwned)],seen:[...(state.imported?importSeen:speciesSeen)],confirmedShiny:validSpecies(state.imported?.shinyConfirmed??state.imported?.shinySpecies),exact:[...exactOwned],summary:getRunSummary(),badgeMasks:Object.fromEntries(['u','j'].map(r=>[r,[0,1,2,3,4,5,6,7].reduce((m,i)=>badgeValue(r+i,state.imported)?m|1<<i:m,0)]))}),getBadgeMasks:()=>Object.fromEntries(['u','j'].map(r=>[r,[0,1,2,3,4,5,6,7].reduce((m,i)=>badgeValue(r+i,state.imported)?m|1<<i:m,0)])),isTrainerDefeated:isTrainerCompleted,isItemCollected:key=>!!window.BB2ItemAuto?.isCollected(state.imported,key),matches,resetFilter:()=>{if(filter!=='all'||generation!=='all'||formFilter!=='all'||shinyFilter||legendOnly){filter='all';generation='all';formFilter='all';shinyFilter=false;legendOnly=false;applyFilter();}},zoneStatus:status,isLegendCaught,isWildCaught:k=>owned(k)||(isRotomForm(k)&&rotomCompleted()),linkedCaptureForm,getRunSummary,declareHuntShiny,getHuntShinyStatus:id=>Object.prototype.hasOwnProperty.call(state.huntClaims,id)?state.huntClaims[id].status:null,syncNow:()=>{if(syncTimer)scheduleSync(0);}};
const overallRunFallbackTotals=Object.freeze({
 caught:1025,trainers:769,items:962,badges:16,zones:160,legend:107,forms:292,leagues:2
});
function runBadgeCount(imported=state.imported){
 let count=0;
 for(const region of ['u','j'])for(let i=0;i<8;i++)if(badgeValue(region+i,imported))count++;
 return count;
}
function getRunSummary(){
 const imported=state.imported;
 const profileCaught=imported?importCaught:speciesOwned;
 const trainerStats=window.bb2ExploreProgress?.getTrainerStats?.()||{complete:0,total:overallRunFallbackTotals.trainers};
 const itemStats=window.bb2ExploreProgress?.getItemStats?.()||{complete:0,total:overallRunFallbackTotals.items};
 const zoneStats=window.bb2ExploreProgress?.getStats?.()||{complete:0,total:overallRunFallbackTotals.zones};
 const badgeCount=runBadgeCount(imported);
 const legendaryCount=getSpecialCaught().size;
 const formCount=forms.filter(m=>completed(m.k)).length;
 const leagues={
  unova:imported?.storyEvents?.firstLeague===true,
  johto:imported?.trainerEventFlags?.[0x352b]===true
 };
 const overallTotal=
  bases.length+
  trainerStats.total+
  itemStats.total+
  overallRunFallbackTotals.badges+
  zoneStats.total+
  allSpecials.size+
  forms.length+
  overallRunFallbackTotals.leagues;
 const overallComplete=
  profileCaught.size+
  trainerStats.complete+
  itemStats.complete+
  badgeCount+
  zoneStats.complete+
  legendaryCount+
  formCount+
  (leagues.unova?1:0)+
  (leagues.johto?1:0);
 return {
  money:Number.isInteger(imported?.money)?imported.money:null,
  playTime:imported?.playTime??null,
  badges:badgeCount,
  caught:profileCaught.size,
  caughtTotal:bases.length,
  trainers:trainerStats.complete,
  trainerTotal:trainerStats.total,
  items:itemStats.complete,
  itemTotal:itemStats.total,
  zones:zoneStats.complete,
  zoneTotal:zoneStats.total,
  legendary:legendaryCount,
  legendTotal:allSpecials.size,
  forms:formCount,
  formTotal:forms.length,
  leagues,
  overallComplete,
  overallTotal,
  overallPercent:overallTotal?overallComplete/overallTotal*100:0
 };
}

function openProfileDex(kind){
 filter=kind==='seen'?'seen':'owned';legendOnly=kind==='legend';generation='all';formFilter='all';shinyFilter=false;q.value='';
 document.querySelector('[data-tab="dex"]').click();applyFilter();dex.scrollTop=0;window.scrollTo(0,0);
 buttons.get(filter)?.focus({preventScroll:true});
}
function openShiny(){
 filter='owned';legendOnly=false;generation='all';formFilter='all';shinyFilter=true;q.value='';
 document.querySelector('[data-tab="dex"]').click();
 applyFilter();dex.scrollTop=0;window.scrollTo(0,0);
 shinyButton.focus({preventScroll:true});
}
function openGeneration(g){
 filter='all';legendOnly=false;generation=String(g);formFilter='all';shinyFilter=false;q.value='';
 document.querySelector('[data-tab="dex"]').click();
 applyFilter();
 dex.scrollTop=0;window.scrollTo(0,0);
 genSelect.focus({preventScroll:true});
}
function openForm(kind,capturedOnly=false){
 filter=capturedOnly?'owned':'all';legendOnly=false;generation='all';formFilter=kind;shinyFilter=false;q.value='';
 document.querySelector('[data-tab="dex"]').click();
 applyFilter();dex.scrollTop=0;window.scrollTo(0,0);
 formSelect.focus({preventScroll:true});
}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(liveSession?{...state,imported:liveSession.disk}:state));storageOK=true;}catch{storageOK=false;}}
const icons={
 user:'<circle cx="12" cy="8" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
 upload:'<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
 check:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
 eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 badge:'<circle cx="12" cy="8" r="5"/><path d="m8 12-2 9 6-3 6 3-2-9"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6 6-2Z"/>',
 sparkles:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z"/><path d="M20 2v4m-2-2h4"/>',
 layers:'<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>'
};
function icon(k){const wrap=el('span','pf-icon');wrap.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';return wrap;}
const heading=el('div','pf-heading'),avatar=el('div','pf-avatar');avatar.append(icon('user'));
const intro=el('div'),title=el('h1','',BB2_T("Mon profil"));intro.append(title);heading.append(avatar,intro);root.append(heading);
const upload=el('section','pf-upload');
const uploadIntro=el('div','pf-upload-intro');uploadIntro.append(icon('upload'),el('h2','',BB2_T("Importer ma sauvegarde")),el('p','pf-muted',BB2_I18N.t("profile.save_formats_srm")));uploadIntro.title=BB2_T("Le fichier est lu localement, sans être modifié ni envoyé à un serveur.");upload.append(uploadIntro);
const trainerCard=el('section','pf-trainer-card');trainerCard.hidden=true;trainerCard.setAttribute('aria-label',BB2_T("Carte de dresseur"));
const tcHeader=el('div','pf-tc-header');tcHeader.append(el('span','pf-tc-label',BB2_T("CARTE DE DRESSEUR")),el('span','pf-tc-edition','BOUNDLESS BLACK 2'));
const tcBody=el('div','pf-tc-body'),tcDetails=el('div','pf-tc-details');
const tcName=el('strong','pf-tc-name');tcDetails.append(el('span','pf-tc-caption',BB2_T("DRESSEUR")),tcName);
const tcFields=el('dl','pf-tc-fields'),tcValues={};
for(const [id,label] of [['id',BB2_T("ID dresseur")],['money',BB2_T("Argent")],['time',BB2_T("Temps de jeu")],['dex',BB2_T("Pokédex capturé")]]){
 const cell=el('div','pf-tc-field'),v=el('dd');cell.append(el('dt','',label),v);tcFields.append(cell);tcValues[id]=v;
}
tcDetails.append(tcFields);
const tcPortrait=el('div','pf-tc-portrait'),tcSprite=el('img');tcSprite.alt='';tcPortrait.append(tcSprite);const tcUnknown=el('span','pf-tc-unknown',BB2_T("Sprite non détecté"));tcPortrait.append(tcUnknown);
tcBody.append(tcDetails,tcPortrait);
const tcBottom=el('div','pf-tc-bottom'),tcBadgeCount=el('strong'),tcSeen=el('span');tcBottom.append(tcBadgeCount,tcSeen);
trainerCard.append(tcHeader,tcBody,tcBottom);upload.append(trainerCard);
const file=el('input');file.type='file';file.accept=SAVE_EXTENSIONS.join(',');file.id='pf-save-file';file.className='pf-file';
const pick=button(BB2_T("Choisir une sauvegarde"),'pf-btn pf-primary');pick.addEventListener('click',()=>file.click());
const result=el('p','pf-import-info');result.setAttribute('role','status');
const shadowInfo=el('p','pf-muted');shadowInfo.hidden=true;
const error=el('p','pf-error');error.setAttribute('role','alert');error.hidden=true;
const clear=button(BB2_T("Retirer les données importées"));clear.addEventListener('click',()=>{
 if(!confirm(BB2_T("Retirer les données de la dernière sauvegarde importée ? Les cases manuelles et la progression des zones seront conservées.")))return;
 disconnectSync();liveSession=null;state.imported=null;latestSave=null;window.dispatchEvent(new Event('bb2-save-cleared'));try{localStorage.removeItem('bb2_calc_save_v1');}catch{}persist();refresh(true);
});
const uploadActions=el('div','pf-upload-actions');uploadActions.append(pick,clear);
upload.append(file,uploadActions,result,shadowInfo,error);
root.append(upload);
const statGrid=el('section','pf-stats'),stats={};
for(const [id,label,ic] of [['caught',BB2_T("Pokémon capturés"),'check'],['seen',BB2_T("Pokémon vus"),'eye'],['shiny',BB2_T("Pokémon shiny"),'sparkles'],['badges',BB2_I18N.t("companion.badges"),'badge'],['time',BB2_T("Temps de jeu"),'clock'],['zones',BB2_T("Zones complétées"),'compass'],['legend',BB2_T("Légendaires capturés"),'star'],['forms',BB2_T("Formes alternatives"),'layers'],['trainers',BB2_I18N.t("profile.trainer_progress"),'check'],['items',BB2_I18N.t("profile.items_collected"),'check']]){
 const card=el('div','pf-stat'),n=el('strong'),sub=el('small','pf-muted');card.append(icon(ic),el('span','pf-muted',label),n,sub);
 if(id==='shiny'){
  card.classList.add('pf-shiny-stat');
  const view=button(BB2_T("Voir"),'pf-btn pf-shiny-view');view.setAttribute('aria-label',BB2_T("Voir les Pokémon shiny capturés dans le Pokédex"));
  view.addEventListener('click',openShiny);card.append(view);
 }else if(id==='forms'){
  card.classList.add('pf-forms-stat');
  const view=button(BB2_T("Voir"),'pf-btn pf-forms-view');view.setAttribute('aria-label',BB2_T("Voir toutes les formes alternatives capturées dans le Pokédex"));
  view.addEventListener('click',()=>openForm('alternatives',true));card.append(view);
 }
 if(['caught','seen','legend'].includes(id)){
  card.classList.add('pf-companion-stat');
  const view=button(BB2_T("Voir"),'pf-btn pf-forms-view');view.setAttribute('aria-label',BB2_I18N.t('companion.'+({caught:'caught',seen:'seen',legend:'legendary'}[id])));
  view.addEventListener('click',()=>openProfileDex(id));card.append(view);
 }
   if(id==='trainers'){
   card.classList.add('bb2-trainer-stat');
   const view=button(BB2_T("Voir"),'pf-btn pf-forms-view bb2-trainer-view');
   view.setAttribute('aria-label',BB2_I18N.t("profile.view_trainer_progress"));
   view.addEventListener('click',()=>window.bb2CompactTrainers?.open());
   card.append(view);
  }
  statGrid.append(card);stats[id]={n,sub};
}
root.append(statGrid);
// Badge images: js/badges.js (also used by the OBS overlay).
const badgeDefs={
 u:[
  [BB2_T("Basique"),BB2_T("Tcheren")],
  [BB2_T("Toxique"),BB2_T("Strykna")],
  [BB2_T("Élytre"),BB2_T("Artie")],
  [BB2_T("Volt"),BB2_T("Inezia")],
  [BB2_T("Sismique"),BB2_T("Bardane")],
  [BB2_T("Jet"),BB2_T("Carolina")],
  [BB2_T("Mythe"),BB2_T("Watson")],
  [BB2_T("Vague"),BB2_T("Amana")]
 ],
 j:[
  [BB2_T("Zéphyr"),BB2_T("Albert")],
  [BB2_T("Essaim"),BB2_T("Hector")],
  [BB2_T("Plaine"),BB2_T("Blanche")],
  [BB2_T("Brume"),BB2_T("Mortimer")],
  [BB2_T("Choc"),BB2_T("Chuck")],
  [BB2_T("Minéral"),BB2_T("Jasmine")],
  [BB2_T("Glacier"),BB2_T("Frédo")],
  [BB2_T("Lever"),BB2_T("Sandra")]
 ]
};
// Two-state badge tracking; validated save masks override manual selections.
function badgeProfileKey(imported){return imported?.trainer?'trainer:'+JSON.stringify([imported.trainer,imported.trainerId??null]):'manual';}
function badgeMask(region,imported){return region==='u'?imported?.unysBadgeMask:imported?.johtoBadgeMask;}
function badgeValue(id,imported){
 const index=Number(id.slice(1)),mask=badgeMask(id[0],imported);
 if(Number.isInteger(mask))return !!(mask&(1<<index));
 if(id[0]==='u'&&(imported?.unysBadges===0||imported?.unysBadges===8))return imported.unysBadges===8;
 return state.badgeProfiles[badgeProfileKey(imported)]?.[id]===true;
}
function badgeAuto(id,imported){
 return Number.isInteger(badgeMask(id[0],imported))||(id[0]==='u'&&(imported?.unysBadges===0||imported?.unysBadges===8));
}
const badgePanel=el('section','pf-panel pf-badge-panel');badgePanel.append(el('h2','',BB2_T("Badges des arènes")));
const badgeRows=new Map(),badgeSummary=el('p','pf-muted');
for(const [region,regionName] of [['u',BB2_T("Unys")],['j',BB2_I18N.t("trainers.region_johto")]]){
 const group=el('div','pf-badge-region'),head=el('div','pf-badge-head'),total=el('span','pf-muted');
 head.append(el('h3','',regionName),total);group.append(head);
 const grid=el('div','pf-badge-grid');
 badgeDefs[region].forEach(([name,leader],i)=>{const src=BB2_BADGE_IMAGES[region][i];
  const id=region+i,b=button('','pf-badge-tile'),
        emblem=el('span','pf-badge-emblem'),
        img=el('img'),
        nameEl=el('strong','',name),
        statusEl=el('small','pf-badge-state');
  img.src=src; img.alt=''; img.loading='lazy'; img.decoding='async';
  emblem.append(img);
  b.append(emblem,nameEl,el('small','pf-badge-leader',leader),statusEl);grid.append(b);
  b.addEventListener('click',()=>{
   if(badgeAuto(id,state.imported))return;
   const key=badgeProfileKey(state.imported),values=state.badgeProfiles[key]||(state.badgeProfiles[key]={}),value=badgeValue(id,state.imported);
   values[id]=!value;
   persist();refresh(true);
  });
  badgeRows.set(id,{b,statusEl,name,leader,img});
 });
 group.append(grid);badgePanel.append(group);badgeRows.set(region,{total});
}
const badgeNote=el('p','pf-muted');
badgePanel.append(badgeSummary,badgeNote);root.append(badgePanel);
function setText(node,value){if(node.textContent!==value)node.textContent=value;}
function renderBadges(imported){
 let count=0;
 for(const region of ['u','j']){
  let obtained=0;
  badgeDefs[region].forEach((_,i)=>{
   const id=region+i,{b,statusEl,name,leader}=badgeRows.get(id),v=badgeValue(id,imported),auto=badgeAuto(id,imported);
   if(v)obtained++;
   b.dataset.state=v?'owned':'missing';b.disabled=auto;
   setText(statusEl,v?BB2_T("Obtenu"):BB2_T("Non obtenu"));
   b.setAttribute('aria-label','Badge '+name+' · '+leader+' · '+statusEl.textContent+(auto?BB2_T(" · sauvegarde"):BB2_T(" · suivi manuel")));
   b.title=auto?BB2_T("Lu depuis la sauvegarde"):BB2_T("Cliquer pour modifier le statut");
  });
  setText(badgeRows.get(region).total,obtained+' / 8');
  count+=obtained;
 }
 setText(stats.badges.n,count+' / 16');setText(stats.badges.sub,BB2_T("Unys + Johto"));
 setText(badgeSummary,count+BB2_T(" / 16 badges obtenus"));
 setText(tcBadgeCount,count+BB2_T(" / 16 badges obtenus"));
 badgeNote.hidden=!imported||(badgeAuto('u0',imported)&&badgeAuto('j0',imported));
 badgeNote.textContent=badgeNote.hidden?'':BB2_T("Réimportez la sauvegarde pour synchroniser les badges manquants.");
}
const overall=el('section','pf-panel pf-overall');overall.append(el('h2','',BB2_T("Progression du Pokédex national")));
const overallNumber=el('strong','pf-overall-number'),overallBar=el('progress','pf-meter');overallBar.max=bases.length;overallBar.setAttribute('aria-label',BB2_T("Progression globale"));overall.append(overallNumber,overallBar);
const formNumber=el('strong','pf-overall-number'),formBar=el('progress','pf-meter');formBar.max=bases.length;formBar.setAttribute('aria-label',livingTitle);
overall.append(el('h2','pf-form-heading',livingTitle),formNumber,formBar);formNumber.title=livingHint;formBar.title=livingHint;root.append(overall);
// Keep the stats, tools and progress together; companion.js inserts tools after statGrid.
const dashboard=el('div','pf-dashboard');statGrid.before(dashboard);dashboard.append(statGrid,overall);
function progressRow(label,total){
 const r=el('div','pf-progress-row'),p=el('progress','pf-meter');p.max=total||1;p.setAttribute('aria-label',label);
 const v=el('span','pf-progress-val');r.append(el('span','',label),p,v);return {r,p,v,total};
}
const generations=el('section','pf-panel pf-gens');generations.append(el('h2','',BB2_T("Progression par génération")));
const genRows=Array.from({length:9},(_,i)=>{
 const g=i+1,ids=bases.filter(m=>gen(m.d)===g).map(m=>sid(m.k));
 const row=progressRow(BB2_T("Gén. ")+g,ids.length);
 // A real button makes the entire progress row accessible by mouse and keyboard.
 const link=button('','pf-progress-row pf-gen-link');
 link.setAttribute('aria-label',BB2_T("Afficher la génération ")+g+BB2_T(" dans le Pokédex"));
 link.title=BB2_T("Afficher la génération ")+g+BB2_T(" dans le Pokédex");
 link.append(...row.r.childNodes);
 link.addEventListener('click',()=>openGeneration(g));
 generations.append(link);return {...row,r:link,ids};
});root.append(generations);
const formPanel=el('section','pf-panel pf-forms');formPanel.append(el('h2','',BB2_T("Progression des formes alternatives")));
const formRows=Object.entries(formLabels).filter(([k])=>k!=='base').map(([k,l])=>{
 const keys=forms.filter(m=>formKind(m)===k).map(m=>m.k),row=progressRow(l,keys.length);
 const link=button('','pf-progress-row pf-gen-link pf-form-link');
 link.setAttribute('aria-label',BB2_T("Afficher ")+l+BB2_T(" dans le Pokédex"));link.title=BB2_T("Afficher ")+l+BB2_T(" dans le Pokédex");
 link.append(...row.r.childNodes);link.addEventListener('click',()=>openForm(k));formPanel.append(link);
 return {...row,r:link,keys};
});
formPanel.title=BB2_I18N.t("profile.battle_form_gems");
formPanel.append(el('p','pf-muted',BB2_I18N.t("profile.battle_form_gems")));
root.append(formPanel);
const special=el('section','pf-panel pf-special');special.append(el('h2','',BB2_T("Pokémon spéciaux")));
const specialRows=Object.entries({legendaire:BB2_T("Légendaires"),fabuleux:BB2_T("Fabuleux"),paradoxe:BB2_T("Paradoxes"),ultra:BB2_T("Ultra-Chimères")}).map(([k,l])=>{
 const ids=[...specials[k]],row=progressRow(l,ids.length);special.append(row.r);return {...row,ids};
});root.append(special);
const note=el('section','pf-panel pf-note');note.append(el('h2','',BB2_T("Suivi manuel")));
const reset=button(BB2_T("Effacer les ajustements manuels du Pokédex"));reset.addEventListener('click',()=>{
 if(!confirm(BB2_T("Effacer les ajustements manuels du Pokédex ? Les données importées et les objectifs des zones seront conservés.")))return;
 state.manual={};state.legacySpecies={};persist();refresh(true);
});note.append(reset);const storage=el('p','pf-muted');note.append(storage);root.append(note);
function updateRow(x,ownedSpecies,count=(ids,owned)=>ids.filter(id=>owned.has(id)).length){const n=count(x.ids,ownedSpecies);if(x.p.value!==n)x.p.value=n;setText(x.v,fmt(n)+' / '+fmt(x.total)+' · '+(x.total?Math.round(n/x.total*100):0)+' %');}
function refreshDexChecks(){
 if(!dexChecksDirty)return;
 dexChecksDirty=false;
 for(const [k,{input,hint,r,mark,sprite,normalSrc}] of checks){
  const checked=completed(k);
  if(input.checked!==checked)input.checked=checked;
  r.classList.toggle('pf-obtained',checked);
  let label=linkedCaptureForm(k)?BB2_I18N.t('profile.unobtainable_form'):checked?(presentKeys.has(k)?BB2_T("Possédé"):confirmedKeys.has(k)?BB2_T("Confirmé"):''):'';
  let disabled=input.disabled,title=input.title;
  if(k==='1008-4'){
   disabled=true;label=zygardePerfectCompleted()?zygardePerfectHint():'';title=label;
  }else if(isRotomForm(k)){
   disabled=rotomAutoCompleted();
   if(rotomCompleted()&&!label)label=rotomCompletionHint();
   title=label;
  }else if(typeFormItems.has(k)){
   disabled=true;label=typeFormHint(k);title=label;
  }else if(battleFormGemIds.has(k)){
   disabled=gemFormLocked(k);
   label=battleFormGemEvidence.has(k)?BB2_I18N.t('profile.battle_form_gem_detected'):battleFormInventoryComplete?BB2_I18N.t('profile.battle_form_gem_missing'):'';
   title=state.imported&&!disabled?BB2_I18N.t('profile.battle_form_gem_partial'):BB2_I18N.t('profile.battle_form_gems');
  }
  if(input.disabled!==disabled)input.disabled=disabled;
  if(input.title!==title)input.title=title;
  if(hint.textContent!==label)hint.textContent=label;
  if(hint.hidden===!!label)hint.hidden=!label;
  const shiny=shinyRows.has(k);
  if(mark.hidden===shiny)mark.hidden=!shiny;
  const markTitle=exactShiny.has(k)?BB2_T("Forme obtenue en shiny"):pendingShiny.has(k)?(BB2_I18N.t("profile.shiny_declared_pending_save_verification")):BB2_T("Espèce obtenue en shiny · forme exacte non confirmée (actualisez la sauvegarde)");
  if(mark.title!==markTitle)mark.title=markTitle;
  if(mark.getAttribute('aria-label')!==markTitle)mark.setAttribute('aria-label',markTitle);
  if(sprite&&normalSrc){
   const useShiny=(exactShiny.has(k)||pendingShiny.has(k))&&shinyAssetKeys.has(k);
   const target=useShiny?'img/shiny/'+k+'.png':normalSrc;
   if(sprite.getAttribute('src')!==target){sprite.dataset.pfShiny=String(useShiny);sprite.setAttribute('src',target);}
  }
 }
}
function activateDexChecks(){
 mountDexChecks();
 refreshDexChecks();
 if(dexFilterPending)applyFilter();
}
window.addEventListener('bb2:ready',()=>{if(!dex.hidden)activateDexChecks();});
window.addEventListener('bb2:tab-active',e=>{if(e.detail.id==='dex')activateDexChecks();});
function refresh(announce=false){

 build();refreshProfileRows();
 const imported=state.imported;
 // Profile national statistics mirror the game when a save is loaded.
 // The combined checklist remains separate and retains exact-form confirmations.
 const profileCaught=imported?importCaught:speciesOwned;
 const profileSeen=imported?importSeen:speciesSeen;
 setText(title,BB2_T("Mon profil"));
 clear.hidden=!imported;uploadIntro.hidden=!!imported;trainerCard.hidden=!imported;upload.classList.toggle('pf-has-card',!!imported);
 trainerCard.classList.toggle('pf-tc-female',imported?.gender===1);
 setText(pick,imported?BB2_T("Actualiser la sauvegarde"):BB2_T("Choisir une sauvegarde"));
 if(imported){
  setText(tcName,imported.trainer||BB2_T("Dresseur inconnu"));
  setText(tcValues.id,Number.isInteger(imported.trainerId)?String(imported.trainerId).padStart(5,'0'):'—');
  setText(tcValues.money,Number.isInteger(imported.money)?fmt(imported.money)+' ₽':'—');
  setText(tcValues.time,imported.playTime?imported.playTime.hours+' h '+String(imported.playTime.minutes).padStart(2,'0'):'—');
  setText(tcValues.dex,fmt(profileCaught.size)+' / '+fmt(bases.length));
  setText(tcSeen,fmt(profileSeen.size)+BB2_T(" espèces vues"));
  const sprite=imported.gender===0?'img/8776ba3b37487c22.png':imported.gender===1?'img/56274f41b5e0b89a.png':null;
  tcSprite.hidden=!sprite;tcUnknown.hidden=!!sprite;
  if(sprite){if(tcSprite.getAttribute('src')!==sprite)tcSprite.src=sprite;tcSprite.alt=imported.gender===0?BB2_T("Mélis"):BB2_T("Écho");}else tcSprite.removeAttribute('src');
 }
 result.hidden=!imported;
 const savedAt=imported?.fileModifiedAt;
 const dateKnown=Number.isFinite(savedAt)&&savedAt>0&&Number.isFinite(new Date(savedAt).getTime());
 if(!liveSession?.snapshot||!imported)result.textContent=imported?BB2_T("Dernière sauvegarde : ")+(dateKnown?new Intl.DateTimeFormat(BB2_I18N.locale,{dateStyle:'short',timeStyle:'short'}).format(new Date(savedAt)):BB2_T("date indisponible")):'';
 result.title=imported?(dateKnown?BB2_T("Date et heure de dernière modification du fichier de sauvegarde."):BB2_T("Actualisez la sauvegarde pour récupérer sa date de modification.")):'';

 if(liveSession?.snapshot&&imported){const pending=!liveSession.active||liveSession.waiting;setText(result,'Live Sync · '+(pending?BB2_I18N.t('profile.live_pending_save'):liveSession.snapshot.emulator||'')+' · '+new Date(imported.fileModifiedAt).toLocaleTimeString(BB2_I18N.locale));result.title=BB2_I18N.t('profile.live_pending_explanation');}
 const shadowCount=imported?.storyEvents?.shadowItemCollected===true?3:(imported?.shadowTracker?.candidates??0);
 shadowInfo.hidden=!imported||shadowCount===3;
 setText(shadowInfo,BB2_I18N.t('profile.shadowTriad',{count:shadowCount}));
 setText(stats.caught.n,fmt(profileCaught.size)+' / '+fmt(bases.length));
 setText(stats.caught.sub,'');
 setText(stats.seen.n,fmt(profileSeen.size)+' / '+fmt(bases.length));
 setText(stats.seen.sub,'');
 renderBadges(imported);
 const shinyReady=Array.isArray(imported?.shinySpecies);
 const shinyCount=shinyIds.size;
 setText(stats.shiny.n,(shinyReady||pendingShiny.size)?fmt(shinyCount)+' / '+fmt(bases.length):'— / '+fmt(bases.length));
 setText(stats.shiny.sub,shinyReady?(imported.boxesRead===40&&imported.partyRead?'':BB2_T("Lecture partielle")):(imported?BB2_T("Réimportez la sauvegarde"):''));
 if(pendingShiny.size)stats.shiny.sub.textContent=[stats.shiny.sub.textContent,fmt(pendingShiny.size)+(BB2_I18N.t("profile.pending_save_verification"))].filter(Boolean).join(' · ');
  stats.shiny.n.parentElement.title=BB2_I18N.t("profile.distinct_shiny_species_including_provisional_hunt_declarations_on");
 setText(stats.time.n,imported?.playTime?imported.playTime.hours+' h '+String(imported.playTime.minutes).padStart(2,'0'):'—');
 setText(stats.time.sub,'');
 const z=window.bb2ExploreProgress?.getStats()||{complete:0,total:overallRunFallbackTotals.zones};
 stats.zones.n.textContent=z.complete+' / '+z.total;stats.zones.sub.textContent='';

 const tr=window.bb2ExploreProgress?.getTrainerStats();
 stats.trainers.n.textContent=tr
  ?fmt(tr.complete)+' / '+fmt(tr.total)
  :'— / 769';

 stats.trainers.sub.textContent=imported&&window.bb2Profile.trainerDataStatus()==='stale'?(BB2_I18N.t("profile.reimport_the_save")):'';
 stats.trainers.n.parentElement.title=BB2_I18N.t("profile.trainer_objectives_completed_manually_or_confirmed_by_the_importe");
 const it=window.bb2ExploreProgress?.getItemStats();
 stats.items.n.textContent=it?fmt(it.complete)+' / '+fmt(it.total):'—';
 stats.items.sub.textContent='';
 const specialCaught=getSpecialCaught();
 stats.legend.n.textContent=specialCaught.size+' / '+allSpecials.size;
 stats.legend.sub.textContent='';stats.legend.n.parentElement.title=BB2_T("Légendaires, fabuleux, paradoxes et Ultra-Chimères, sans doublons");
 for(const stat of Object.values(stats))stat.sub.hidden=!stat.sub.textContent;
 overallNumber.textContent=fmt(profileCaught.size)+' / '+fmt(bases.length)+' · '+(profileCaught.size/bases.length*100).toFixed(1).replace('.',',')+' %';
 overallBar.value=profileCaught.size;
 const formTotal=forms.filter(m=>completed(m.k)).length;
 setText(stats.forms.n,fmt(formTotal)+' / '+fmt(forms.length));
 stats.forms.n.parentElement.title=BB2_I18N.t("profile.form_checklist_title");
 const livingTotal=livingCount(imported),livingMax=bases.length;
 setText(formNumber,livingTotal===null?'— / '+fmt(livingMax):fmt(livingTotal)+' / '+fmt(livingMax)+' · '+(livingTotal/livingMax*100).toLocaleString(BB2_I18N.locale,{minimumFractionDigits:1,maximumFractionDigits:1})+' %');
 formBar.value=livingTotal??0;formCount.textContent=BB2_I18N.t("profile.form_checklist_progress",{forms:fmt(formTotal)+' / '+fmt(forms.length),entries:fmt(data.filter(m=>completed(m.k)).length)+' / '+fmt(data.length)});
 formRows.forEach(x=>{const n=x.keys.filter(completed).length;if(x.p.value!==n)x.p.value=n;setText(x.v,fmt(n)+' / '+fmt(x.total)+' · '+(x.total?Math.round(n/x.total*100):0)+' %');});
 if(imported&&!liveSession?.snapshot&&(imported.trainerId==null||imported.unysBadgeMask==null||!Array.isArray(imported.shinySpecies)||imported.boxesRead===undefined||!Array.isArray(imported.shinyForms)||!Object.prototype.hasOwnProperty.call(imported,'trainerWinsUnys')||!Object.prototype.hasOwnProperty.call(imported,'schoolBattlesComplete')||window.bb2Profile.trainerDataStatus()==='stale'||imported.itemReadRevision!=='20261220-items2'||(imported.johtoBadgeMask==null&&imported.extensionReadRevision!==2))){
  result.textContent+=BB2_T(" · Actualisez la sauvegarde");
 }
 genRows.forEach(x=>updateRow(x,profileCaught));specialRows.forEach(x=>updateRow(x,specialCaught,countSpecialCaught));
 setText(count,fmt(speciesOwned.size)+' / '+fmt(bases.length)+BB2_T(" espèces capturées"));meter.value=speciesOwned.size;
 dexChecksDirty=true;
 if(dexChecksMounted&&!dex.hidden)refreshDexChecks();
 // Only reapply search when an active capture filter could change the visible rows.
 if(filter!=='all'||generation!=='all'||formFilter!=='all'||shinyFilter||legendOnly)applyFilter();else for(const [k,b] of buttons)b.setAttribute('aria-pressed',String(filter===k));
 storage.hidden=storageOK;storage.textContent=storageOK?'':BB2_T("Stockage local indisponible : la progression ne durera que cette visite.");
 if(announce)window.dispatchEvent(new Event('bb2-profile-progress'));
}

// One shared import path for manual and automatic reads.
// The profile and reader can be cached independently by the browser.
const readerVersion='20261220-plan-fei1';
const readerURL=new URL(document.currentScript?.dataset.readerHref||'profile-save-reader.js?v='+readerVersion,document.currentScript?.src||document.baseURI).href;
let readerLoading=null;
async function ensureSaveReader(){
 if(window.BB2SaveReader?.version===readerVersion)return;
 if(!readerLoading)readerLoading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src=readerURL;
  script.onload=()=>window.BB2SaveReader?.version===readerVersion?resolve():reject(Error(BB2_T("Lecteur de sauvegarde obsolète (Ctrl + F5)")));
  script.onerror=()=>reject(Error(BB2_T("Chargement du lecteur impossible (Ctrl + F5)")));
  document.head.append(script);
 }).finally(()=>{readerLoading=null;});
 await readerLoading;
}
function decodeSave(f,bytes){
 if(!isSaveName(f))throw Error(BB2_I18N.t("profile.choose_save_srm"));
 if(!isSaveSize(f))throw Error(BB2_I18N.t("profile.save_format_srm"));
 try{return window.BB2SaveReader.read(bytes,known);}
 catch(e){
  if(e.message==='Format non reconnu : utilisez une sauvegarde BB2 (.sav de 1 Mio ou .dsv DeSmuME).')throw Error(BB2_I18N.t("profile.save_format_srm"));
  throw e;
 }
}
function sameTrainerIdentity(a,b){
 if(!a?.trainer||!b?.trainer)return false;
 if(a.shadowIdentity&&b.shadowIdentity)return a.shadowIdentity===b.shadowIdentity;
 return a.trainer===b.trainer&&(a.trainerId==null||b.trainerId==null||a.trainerId===b.trainerId);
}
// Carry only confirmed League milestones, never an entire live snapshot.
// Save files are authoritative on explicit re-import or sequence rollback.
const rematchKeys=['rematchAnis','rematchPieris','rematchKunz','rematchPercila','rematchIris'];
function playSeconds(p){return p&&p.hours*3600+p.minutes*60+p.seconds;}
// Older bridges omit the facility block. Only use a matching player's
// last saved challenge until a bridge with live facility data is connected.
function towerFromDisk(session){
 const live=session.decoded,disk=session.disk;
 if(!live||session.snapshot?.tower)return;
 live.tower=live.shadowIdentity&&live.shadowIdentity===disk?.shadowIdentity&&
  live.playTime&&disk.playTime&&playSeconds(live.playTime)>=playSeconds(disk.playTime)?disk.tower:null;
}
// Live-only evidence, scoped to a single run. Never write these bits back
// to the save or infer other objectives (boss scripts, badges or facilities).
const directWins={unys:new Set(),johto:new Set()};
for(const [key,entry] of trainerMap)if(!bossRules.has(key))directWins[entry.region].add(entry.id);
function retainLiveWins(target,source){
 if(!target?.shadowIdentity||target.shadowIdentity!==source?.shadowIdentity||!target.live)return;
 const now=playSeconds(target.playTime),before=playSeconds(source.playTime);
 if(!Number.isFinite(now)||!Number.isFinite(before)||now<before)return;
 for(const [field,region] of [['trainerWinsUnys','unys'],['trainerWinsJohto','johto']]){
  const old=source[field],current=target[field];
  if(!Array.isArray(old)||!Array.isArray(current)||old===current)continue;
  const seen=new Set(current);
  const missing=old.filter(id=>directWins[region].has(id)&&!seen.has(id));
  if(missing.length)target[field]=current.concat(missing);
 }
}
function retainRematch(target,source){
 if(!target?.shadowIdentity||target.shadowIdentity!==source?.shadowIdentity||
    !target.storyEvents?.firstLeague||!source.storyEvents?.firstLeague)return;
 // Do not turn a later file into evidence for an earlier save state.
 if(target.playTime&&source.playTime&&playSeconds(target.playTime)<playSeconds(source.playTime))return;
 for(const key of rematchKeys)if(source.storyEvents[key]===true)target.storyEvents[key]=true;
}
function differentTrainer(decoded){return !!(state.imported?.trainer&&decoded.trainer&&!sameTrainerIdentity(state.imported,decoded));}
function confirmTrainer(decoded){
 return !differentTrainer(decoded)||confirm(BB2_T("Cette sauvegarde semble appartenir à un autre dresseur. Remplacer les données importées tout en conservant la progression manuelle et les zones ?"));
}
// The emulator can update bytes without advancing the filesystem timestamp.
// Compare with the last disk sequence seen WHILE live, never with a later poll.
function diskConfirmsLive(session,saved){
 if(!session?.snapshot||!saved||saved.readAt<session.observedAt||
    !sameTrainerIdentity(session.decoded,saved.decoded))return false;
 const live=session.decoded,disk=saved.decoded;
 const liveTime=playSeconds(live.playTime),fileTime=playSeconds(disk.playTime);
 const timed=Number.isFinite(liveTime)&&Number.isFinite(fileTime);
 if(timed&&fileTime<liveTime)return false;
 const baseline=session.diskSequence;
 const comparable=Number.isInteger(baseline)&&Number.isInteger(disk.sequence);
 const delta=comparable?(disk.sequence-baseline)|0:0;
 if(delta<0)return false;
 if(Number.isFinite(saved.file?.lastModified)&&saved.file.lastModified>=session.observedAt)return true;
 // With an old mtime, require the full identity and independent in-game evidence.
 // A newly attached older file or a rollback must not replace unsaved live wins.
 return !!live.shadowIdentity&&disk.shadowIdentity===live.shadowIdentity&&timed&&
  (comparable?delta>0:fileTime>liveTime);
}
// Keep the pairing alive during an emulator pause, but let a validated
// newer file take over the UI and guide until the next live snapshot.
function useWaitingSave(){
 if(!liveSession?.active||!liveSession.waiting||!diskConfirmsLive(liveSession,latestSave))return;
 if(!sameTrainerIdentity(liveSession.disk,latestSave.decoded)||
    liveSession.disk.sequence!==latestSave.decoded.sequence)return;
 liveSession.snapshot=null;
 liveSession.decoded=null;
 state.imported=liveSession.disk;
}
function applySave(f,decoded,bytes,explicit=false,source='auto'){
  latestSave={file:f,bytes,decoded,readAt:Date.now()};
  const old=liveSession?liveSession.disk:state.imported;
  // Retain exact confirmations from earlier disk imports of this trainer, not unsaved live data.
  const same=sameTrainerIdentity(old,decoded);
  if(same){const oldKey=badgeProfileKey(old),newKey=badgeProfileKey(decoded);if(oldKey!==newKey&&state.badgeProfiles[oldKey]){state.badgeProfiles[newKey]={...state.badgeProfiles[oldKey],...state.badgeProfiles[newKey]};delete state.badgeProfiles[oldKey];}}
  const previous=same?validKeys(old.confirmed):[];
  const present=validKeys(decoded.present);
  const oldShiny=same?validSpecies(old.shinyConfirmed??old.shinySpecies):[];
  const shinyConfirmed=validSpecies([...oldShiny,...validSpecies(decoded.shinySpecies)]);
  const oldShinyForms=same?validKeys(old.shinyFormsConfirmed??old.shinyForms):[];
  const shinyFormsConfirmed=validKeys([...oldShinyForms,...validKeys(decoded.shinyForms)]);
  const shadowTracker=window.BB2SaveReader.advanceShadowTracker(decoded,same?old.shadowTracker:null);
  const disk={...decoded,shadowTracker,present,confirmed:validKeys([...previous,...present]),shinyConfirmed,shinyFormsConfirmed,file:f.name,fileModifiedAt:f.lastModified};
  if(!explicit&&same&&Number.isInteger(disk.sequence)&&Number.isInteger(old.sequence)&&
     ((disk.sequence-old.sequence)|0)>0&&Number.isInteger(disk.hallCount)&&disk.hallCount>=old.hallCount)retainRematch(disk,old);
  rememberBreederWins(decoded);
  if(liveSession){
   liveSession.disk=disk;
   towerFromDisk(liveSession);retainRematch(liveSession.decoded,liveSession.disk);
   if(!liveSession.active&&(explicit||diskConfirmsLive(liveSession,latestSave)))liveSession=null;
   else useWaitingSave();
  }
  state.imported=liveSession?.snapshot?liveSession.decoded:disk;
  reconcileHuntShinies(f,decoded);persist();refresh(true);window.dispatchEvent(new CustomEvent('bb2-save-applied',{detail:{file:f,bytes,decoded,source}}));
  try{localStorage.setItem('bb2_calc_save_v1',JSON.stringify({trainer:decoded.trainer,partyMons:decoded.partyMons,boxMons:decoded.boxMons,unysBadges:decoded.unysBadges,johtoBadges:decoded.johtoBadges,timestamp:Date.now()}));}catch{}
}
// Read-only file handle, stored separately from profile data.
const syncSupported=window.isSecureContext&&typeof window.showOpenFilePicker==='function';
const syncPanel=el('div','pf-sync-panel');
const syncLabel=el('strong','',BB2_T("Synchronisation automatique"));
const syncStatus=el('span','pf-sync-status');
syncStatus.setAttribute('role','status');
const syncActions=el('div','pf-sync-actions');
const syncChoose=button(BB2_T("Activer la synchronisation"));
const syncResume=button(BB2_T("Reconnecter"));
const syncStop=button(BB2_T("Désactiver"));
syncActions.append(syncChoose,syncResume,syncStop);
syncPanel.append(syncLabel,syncStatus,syncActions);
upload.insertBefore(syncPanel,error);
const SYNC_SIGNAL='bb2-fr-save-sync-change';
let handle=null, syncMode='off', syncRevision=0, syncTimer=null, candidate=null, applied=null;
let manualBusy=false, choosing=false, pendingRead=false, syncRemembered=true, firstConsent=false;
const POLL=2000;
function syncUI(mode,message){
 syncMode=mode;syncPanel.dataset.syncState=mode;
 const linked=!!handle;
 if(syncStatus.textContent!==message)syncStatus.textContent=message;
 syncChoose.textContent=linked?BB2_T("Changer de sauvegarde"):BB2_T("Activer la synchronisation");
 syncChoose.hidden=!syncSupported;
 syncResume.hidden=!linked||mode!=='paused';
 syncStop.hidden=!linked;
 syncChoose.disabled=choosing||manualBusy;
 syncResume.disabled=choosing||manualBusy;
 syncStop.disabled=manualBusy;
}
function activeMessage(){
 return 'Active · '+handle.name+(syncRemembered?'':BB2_T(" · cette visite uniquement"));
}
function updateButtons(){
 syncChoose.disabled=choosing||manualBusy;
 syncResume.disabled=choosing||manualBusy;
 syncStop.disabled=manualBusy;
 pick.disabled=!!liveSession?.active||manualBusy||choosing;
 clear.disabled=!!liveSession?.active||manualBusy||choosing;
}
function syncDB(){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('bb2-fr-save-sync',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('settings');
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error);
  req.onblocked=()=>reject(Error(BB2_T("Stockage indisponible")));
 });
}
async function dbOp(action,value){
 const db=await syncDB();
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('settings',action==='get'?'readonly':'readwrite');
  const store=tx.objectStore('settings');
  const request=action==='get'?store.get('file'):action==='put'?store.put(value,'file'):store.delete('file');
  tx.oncomplete=()=>resolve(request.result);
  tx.onerror=tx.onabort=()=>reject(tx.error||Error(BB2_T("Stockage indisponible")));
 });}finally{db.close();}
}
let dbQueue=Promise.resolve();
function rememberFile(value){
 const task=dbQueue.then(()=>dbOp(value?'put':'delete',value));
 dbQueue=task.catch(()=>{});
 return task;
}
function notifySyncChange(){
 try{localStorage.setItem(SYNC_SIGNAL,Date.now()+':'+Math.random());}catch{}
}
function invalidateSync(){
 syncRevision++;
 clearTimeout(syncTimer);syncTimer=null;candidate=null;applied=null;
}
function disconnectSync(forget=true){
 invalidateSync();handle=null;firstConsent=false;
 syncUI(syncSupported?'off':'unsupported',syncSupported?BB2_T("Désactivée"):BB2_T("Navigateur non compatible · import manuel disponible"));
 if(forget){rememberFile(null).catch(()=>{});notifySyncChange();}
}
function pauseSync(message){
 invalidateSync();firstConsent=false;
 syncUI('paused',message);
}
function sameBytes(a,b){
 if(!a||!b||a.length!==b.length)return false;
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
 return true;
}
function sameSnapshot(a,b){
 return !!(a&&b&&a.modified===b.modified&&sameBytes(a.bytes,b.bytes));
}
function scheduleSync(delay=POLL){
 clearTimeout(syncTimer);
 if(handle&&syncMode!=='paused')syncTimer=setTimeout(pollSave,delay);
}
async function pollSave(){
 syncTimer=null;
 if(!handle||syncMode==='paused')return;
 if(manualBusy||choosing||pendingRead){scheduleSync();return;}
 const revision=syncRevision,h=handle;
 const current=()=>revision===syncRevision&&h===handle&&!manualBusy&&!choosing;
 pendingRead=true;
 let stableRead=false, stage=BB2_T("Autorisation");
 try{
  if(await h.queryPermission({mode:'read'})!=='granted'){
   if(current())pauseSync(BB2_T("Autorisation requise · reconnectez la sauvegarde"));
   return;
  }
  if(!current())return;
  stage=BB2_T("Ouverture du fichier");
  const f=await h.getFile();
  if(!current())return;
  stage='Format';
  if(!isSaveName(f)||!isSaveSize(f))throw Error(BB2_T("Format ou taille incompatible (")+f.size+BB2_T(" octets)"));
  stage=BB2_T("Lecture du fichier");
  const bytes=new Uint8Array(await f.arrayBuffer());
  if(!current())return;
  const snapshot={modified:f.lastModified,bytes};
  if(sameSnapshot(applied,snapshot)){candidate=null;syncUI('active',activeMessage());return;}
  if(!candidate||!sameBytes(candidate.bytes,snapshot.bytes)){
   candidate=snapshot;syncUI('waiting',BB2_T("Modification détectée · vérification…"));return;
  }
  // Two identical snapshots on separate polls, plus the existing reader validation.
  stableRead=true;
  stage=BB2_T("Chargement du lecteur");
  await ensureSaveReader();
  if(!current())return;
  stage='Analyse';
  const decoded=decodeSave(f,bytes);
  if(!decoded.trainer||decoded.trainerId==null||decoded.unysBadgeMask==null)
   throw Error(BB2_T("Données du dresseur incomplètes"));
  if(decoded.boxesRead!==40||!decoded.partyRead||!Array.isArray(decoded.shinyForms))
   throw Error(BB2_T("Équipe ou boîtes incomplètes (")+decoded.boxesRead+'/40)');
  // Regional flags are optional in some valid saves. Keep their unknown status
  // instead of rejecting an otherwise valid snapshot or inventing badge values.
  const switching=differentTrainer(decoded);
  if(switching){
   if(liveSession?.active&&(liveSession.snapshot||liveSession.pairIdentity)){pauseSync(BB2_I18N.t("profile.live_other_trainer"));return;}
   // Never silently switch profiles in the background. Only an explicit link
   // selection/reconnection may permit a trainer switch, with confirmation.
   if(!firstConsent||document.hidden){
    pauseSync(BB2_T("Autre dresseur détecté · reconnectez pour confirmer"));return;
   }
   if(!confirmTrainer(decoded)){pauseSync(BB2_T("Changement de dresseur annulé"));return;}
  }
  if(!current())return;
  const first=firstConsent;
  firstConsent=false;
  stage=BB2_T("Actualisation du profil");
  applySave(f,decoded,bytes,first&&!liveSession?.active);
  applied=snapshot;candidate=null;
  error.hidden=true;
  syncUI('active',activeMessage());
  if(first){
   try{await rememberFile(h);}
   catch{if(current()){syncRemembered=false;syncUI('active',activeMessage());}}
  }
 }catch(e){
  if(current()){
   if(!stableRead)candidate=null;
   if(e.name==='NotAllowedError'||e.name==='SecurityError')pauseSync(BB2_T("Autorisation requise · reconnectez la sauvegarde"));
   else if(e.name==='NotFoundError')syncUI('waiting',BB2_T("Fichier introuvable · nouvelle tentative ou changez de fichier"));
   else {
    const detail=e.name==='NotReadableError'?BB2_T("Fichier occupé ou inaccessible"):(BB2_T(e.message)||e.name||BB2_T("Erreur inconnue"));
    syncUI('waiting',BB2_T("Sauvegarde temporairement illisible · ")+stage+' : '+detail);
    console.warn('[BB2 Save Sync '+readerVersion+'] '+stage,e);
   }
  }
 }finally{
  pendingRead=false;
  if(revision===syncRevision)scheduleSync();
  else if(handle&&syncMode!=='paused'&&!syncTimer)scheduleSync();
 }
}
function connectHandle(h,explicit){
 invalidateSync();handle=h;firstConsent=explicit;syncRemembered=true;
 syncUI('waiting',BB2_T("Vérification de la sauvegarde…"));
 scheduleSync(0);
}
syncChoose.addEventListener('click',async()=>{
 if(!syncSupported||choosing||manualBusy)return;
 choosing=true;error.hidden=true;updateButtons();
 try{
  const [h]=await window.showOpenFilePicker({multiple:false,types:[{description:BB2_T("Sauvegardes Pokémon"),accept:{'application/octet-stream':SAVE_EXTENSIONS}}],excludeAcceptAllOption:true});
  if(!h)return;
  // Forget the previous link immediately, but retain its imported data until
  // a complete, validated new save has been accepted.
  invalidateSync();
  rememberFile(null).catch(()=>{});
  notifySyncChange();
  connectHandle(h,true);
 }catch(e){
  if(e.name!=='AbortError'){
   error.textContent=BB2_T("Impossible de sélectionner la sauvegarde pour la synchronisation. L’import manuel reste disponible.");
   error.hidden=false;
  }
 }finally{choosing=false;updateButtons();if(handle&&syncMode!=='paused')scheduleSync(0);}
});
syncResume.addEventListener('click',async()=>{
 if(!handle||choosing||manualBusy)return;
 const h=handle,revision=syncRevision;
 choosing=true;updateButtons();
 try{
  // Permission prompts must originate from a real click.
  const permission=await h.requestPermission({mode:'read'});
  if(revision!==syncRevision||h!==handle)return;
  if(permission==='granted')connectHandle(h,true);
  else syncUI('paused',BB2_T("Autorisation refusée · import manuel disponible"));
 }catch{if(revision===syncRevision)syncUI('paused',BB2_T("Impossible de reconnecter · sélectionnez à nouveau le fichier"));}
 finally{choosing=false;updateButtons();if(handle&&syncMode!=='paused')scheduleSync(0);}
});
syncStop.addEventListener('click',()=>disconnectSync());
async function restoreSync(){
 if(!syncSupported){syncUI('unsupported',BB2_T("Navigateur non compatible · import manuel disponible"));return;}
 syncUI('off',BB2_T("Désactivée"));
 const revision=syncRevision;
 try{
  const h=await dbOp('get');
  if(revision!==syncRevision||choosing||manualBusy||!h||h.kind!=='file')return;
  const permission=await h.queryPermission({mode:'read'});
  if(revision!==syncRevision||choosing||manualBusy)return;
  if(permission==='granted')connectHandle(h,false);
  else{handle=h;syncUI('paused',BB2_T("Autorisation requise · reconnectez la sauvegarde"));}
 }catch{/* manual import remains available */}
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&handle&&syncMode!=='paused'&&!pendingRead)scheduleSync(0);
});
window.addEventListener('focus',()=>{
 if(handle&&syncMode!=='paused'&&!pendingRead)scheduleSync(0);
});
async function importManualSave(f){
 if(liveSession?.active||!f||manualBusy||choosing)return false;
 manualBusy=true;error.hidden=true;updateButtons();pick.textContent=BB2_T("Analyse…");
 try{
  await ensureSaveReader();
  const bytes=new Uint8Array(await f.arrayBuffer());
  const decoded=decodeSave(f,bytes);
  if(!confirmTrainer(decoded))return false;
  // An explicit manual import ends the previous automatic connection.
  disconnectSync();
  applySave(f,decoded,bytes,true,'manual');return true;
 }catch(e){error.textContent=BB2_T(e.message)||BB2_T("Impossible de lire la sauvegarde.");error.hidden=false;throw e;}
 finally{manualBusy=false;updateButtons();pick.textContent=state.imported?BB2_T("Actualiser la sauvegarde"):BB2_T("Choisir une sauvegarde");}
}
window.bb2Profile.importManualSave=importManualSave;
// Live data stays an ephemeral overlay. The real file handle and disk imports
// continue independently; only real file bytes may feed backups or the save cache.
window.bb2Profile.beginLive=async()=>{
 if(liveSession?.active||manualBusy||choosing)return false;
 await ensureSaveReader();
 if(liveSession?.active||manualBusy||choosing)return false;
 if(liveSession){liveSession.active=true;liveSession.waiting=true;liveSession.pairIdentity=null;}
 else liveSession={active:true,waiting:true,disk:state.imported,snapshot:null,decoded:null,observedAt:0};
 updateButtons();refresh(true);return true;
};
window.bb2Profile.applyLive=(snapshot,light=false)=>{
 if(!liveSession?.active)return false;
 // An authenticated incremental update shares the previous progress
 // and team. Keep the disk handoff timestamp current even on a clock tick.
 const prior=liveSession.decoded;
 const quick=light&&prior&&!liveSession.waiting&&liveSession.snapshot?.session===snapshot.session&&
  liveSession.snapshot.boxes===snapshot.boxes&&liveSession.snapshot.party===snapshot.party;
 const seconds=snapshot.playSeconds;
 const decoded=quick?{...prior,storyEvents:{...prior.storyEvents},fileModifiedAt:Date.now(),money:snapshot.moneyValid?snapshot.money:null,
  playTime:snapshot.playValid?{hours:Math.floor(seconds/3600),minutes:Math.floor(seconds/60)%60,seconds:seconds%60}:null}
  :window.BB2LiveAdapter.profile(snapshot,known,window.BB2SaveReader);
 // Do not mix two different games within one pairing. A new explicit pairing
 // may start with a different trainer, but the linked file is then paused.
 if(liveSession.pairIdentity&&!sameTrainerIdentity(liveSession.pairIdentity,decoded))return false;
 liveSession.pairIdentity=decoded;
 if(handle&&applied&&liveSession.disk&&!sameTrainerIdentity(liveSession.disk,decoded))pauseSync(BB2_I18N.t('profile.live_other_trainer'));
 if(!quick)rememberBreederWins(decoded);
 if(liveSession.snapshot?.session===snapshot.session){
  retainRematch(decoded,liveSession.decoded);
  if(!quick)retainLiveWins(decoded,liveSession.decoded);
 }
 if(!quick&&!liveSession.snapshot)retainLiveWins(decoded,liveSession.disk);
 liveSession.diskSequence=sameTrainerIdentity(liveSession.disk,decoded)?liveSession.disk.sequence:null;
 liveSession.snapshot=snapshot;liveSession.decoded=decoded;liveSession.observedAt=Date.now();liveSession.waiting=false;
 towerFromDisk(liveSession);retainRematch(liveSession.decoded,liveSession.disk);
 state.imported=decoded;
 if(quick&&prior.tower===decoded.tower&&rematchKeys.every(k=>prior.storyEvents[k]===decoded.storyEvents[k])){
  if(decoded.money!==prior.money)tcValues.money.textContent=Number.isInteger(decoded.money)?fmt(decoded.money)+' ₽':'—';
  if(prior.playTime?.minutes!==decoded.playTime?.minutes||prior.playTime?.hours!==decoded.playTime?.hours){
   tcValues.time.textContent=stats.time.n.textContent=decoded.playTime?decoded.playTime.hours+' h '+String(decoded.playTime.minutes).padStart(2,'0'):'—';
  }
  if(Math.floor(decoded.fileModifiedAt/1000)!==Math.floor(prior.fileModifiedAt/1000))
   setText(result,'Live Sync · '+(snapshot.emulator||'')+' · '+new Date(decoded.fileModifiedAt).toLocaleTimeString(BB2_I18N.locale));
  window.dispatchEvent(new CustomEvent('bb2-live-update',{detail:{}}));return true;
 }
 refresh(true);
 window.dispatchEvent(new CustomEvent('bb2-live-applied',{detail:{}}));return true;
};
window.bb2Profile.waitLive=()=>{if(liveSession?.active&&!liveSession.waiting){liveSession.waiting=true;useWaitingSave();refresh(true);}};
window.bb2Profile.endLive=()=>{
 if(!liveSession?.active)return;
 liveSession.active=false;liveSession.waiting=false;
 if(!liveSession.snapshot||diskConfirmsLive(liveSession,latestSave)){state.imported=liveSession.disk;liveSession=null;}
 updateButtons();refresh(true);
 if(handle&&syncMode!=='paused'&&!pendingRead)scheduleSync(0);
};
if(!location.hash.startsWith('#dex/'))restoreDexFilters();
q.addEventListener('input',rememberDexFilters);
file.addEventListener('change',async()=>{
 const f=file.files[0];file.value='';
 try{await importManualSave(f);}catch{/* Error is displayed in the Profile. */}
});
window.addEventListener('storage',e=>{
 if(e.key===SYNC_SIGNAL){disconnectSync(false);}
});
window.addEventListener('bb2-zone-progress',()=>refresh(true));
window.addEventListener('storage',e=>{if(e.key===KEY){const disk=load();const old=liveSession?liveSession.disk:state.imported;if(liveSession){liveSession.disk=disk.imported;state={...disk,imported:liveSession.snapshot?liveSession.decoded:disk.imported};}else state=disk;if(!sameTrainerIdentity(old,disk.imported)||old?.fileModifiedAt!==disk.imported?.fileModifiedAt)latestSave=null;rememberBreederWins(disk.imported);refresh(true);}else if(e.key?.startsWith(breederPrefix))refresh(true);});
rememberBreederWins(state.imported);
refresh(true);
restoreSync();
})();
