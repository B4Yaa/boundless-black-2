/* BB2 FR/EN 1.09 — Explorer la zone item automation V1.
   f: pickup/reward event flags (standard, EVNT or RGNF)
   v: exact event variable value after a unique reward
   i: special item in bag or held by a Pokémon
   t: permanent TM/HM ownership
   Existing checklist keys only. No ordinary consumable bag inference.
   Shop TMs require ownership. Slowpoke Well flag 0x3834 survives upgrades
   and may belong to CT18 or CT171, so both also require ownership. */
(function(root){
'use strict';
const revision='20261220-items2';
const rules=Object.freeze({
 "item:unys-107:flag:12717": {"f":[12717]},
 "item:unys-109:flag:12718": {"f":[12718]},
 "item:unys-27:flag:12719": {"f":[12719]},
 "item:unys-23:flag:12720": {"f":[12720]},
 "item:unys-25:flag:12721": {"f":[12721]},
 "item:unys-24:flag:12726": {"f":[12726]},

 "item:unys-239:flag:1128": {"f":[1128]},
 "item:unys-50:flag:1395": {"f":[1395]},
 "item:unys-53:flag:1371": {"f":[1371]},
 "item:unys-2:flag:1365": {"f":[1365]},
 "item:unys-77:flag:1304": {"f":[1304]},
 "item:unys-581:flag:1373": {"f":[1373]},
 "item:unys-2:flag:1248": {"f":[1248]},
 "item:unys-2:flag:1401": {"f":[1401]},
 "item:unys-29:flag:1406": {"f":[1406]},
 "item:unys-581:flag:1374": {"f":[1374]},
 "item:unys-15:flag:1375": {"f":[1375]},
 "item:unys-49:flag:1377": {"f":[1377]},
 "item:unys-52:flag:1378": {"f":[1378]},
 "item:unys-2:flag:1379": {"f":[1379]},
 "item:unys-2:flag:1174": {"f":[1174]},
 "item:unys-327:flag:1254": {"f":[1254]},
 "item:unys-52:flag:1255": {"f":[1255]},
 "item:unys-51:flag:1245": {"f":[1245]},
 "item:unys-75:flag:1247": {"f":[1247]},
 "item:unys-74:flag:1474": {"f":[1474]},
 "item:unys-39:flag:1236": {"f":[1236]},
 "item:unys-11:flag:1240": {"f":[1240]},
 "item:unys-73:flag:1473": {"f":[1473]},
 "item:unys-24:flag:1231": {"f":[1231]},
 "item:unys-50:flag:1353": {"f":[1353]},
 "item:unys-2:flag:1165": {"f":[1165]},
 "item:unys-50:flag:1166": {"f":[1166]},
 "item:unys-52:flag:1415": {"f":[1415]},
 "item:unys-18:flag:1105": {"f":[1105]},
 "item:unys-3:flag:1109": {"f":[1109]},
 "item:unys-51:flag:1470": {"f":[1470]},
 "item:unys-72:flag:1471": {"f":[1471]},

 "item:johto-81:flag:14622": {"f":[14622]},
 "item:johto-50:flag:14135": {"f":[14135]},
 "item:johto-27:flag:14249": {"f":[14249]},
 "item:johto-46:flag:14198": {"f":[14198]},
 "item:johto-88:flag:14270": {"f":[14270]},
 "item:johto-92:flag:14210": {"f":[14210]},
 "item:johto-51:flag:14247": {"f":[14247]},
 "item:johto-57:flag:14248": {"f":[14248]},
 "item:johto-107:flag:14578": {"f":[14578]},
 "item:johto-24:flag:14136": {"f":[14136]},
 "item:johto-39:flag:14211": {"f":[14211]},
 "item:johto-90:flag:14282": {"f":[14282]},
 "item:johto-90:flag:14283": {"f":[14283]},
 "item:johto-90:flag:14285": {"f":[14285]},
 "item:johto-90:flag:14284": {"f":[14284]},
 "item:johto-28:flag:14137": {"f":[14137]},
 "item:johto-90:flag:14138": {"f":[14138]},
 "item:johto-28:flag:14579": {"f":[14579]},
 "item:johto-279:flag:14593": {"f":[14593]},
 "item:johto-317:flag:14594": {"f":[14594]},
 "item:johto-69:flag:14595": {"f":[14595]},
 "item:johto-90:flag:14151": {"f":[14151]},
 "item:johto-88:flag:14152": {"f":[14152]},
 "item:johto-2:flag:14338": {"f":[14338]},
 "item:johto-92:flag:14596": {"f":[14596]},
 "item:johto-24:flag:14589": {"f":[14589]},
 "item:johto-255:flag:14590": {"f":[14590]},
 "item:johto-45:flag:14134": {"f":[14134]},
 "item:johto-24:flag:14124": {"f":[14124]},
 "item:johto-39:flag:14125": {"f":[14125]},
 "item:johto-50:flag:14244": {"f":[14244]},
 "item:johto-2:flag:14245": {"f":[14245]},
 "item:johto-45:flag:14385": {"f":[14385]},
 "item:johto-27:flag:14603": {"f":[14603]},
 "item:johto-2:flag:14132": {"f":[14132]},
 "item:johto-39:flag:14131": {"f":[14131]},
 "item:johto-770:flag:14386": {"f":[14386]},
 "item:johto-29:flag:14133": {"f":[14133]},
 "item:johto-27:flag:14177": {"f":[14177]},
 "item:johto-27:flag:14460": {"f":[14460]},
 "item:johto-24:flag:14174": {"f":[14174]},
 "item:johto-78:flag:14461": {"f":[14461]},
 "item:johto-2:flag:14462": {"f":[14462]},
 "item:johto-51:flag:14463": {"f":[14463]},
 "item:johto-50:flag:14464": {"f":[14464]},
 "item:johto-23:flag:14175": {"f":[14175]},
 "item:johto-24:flag:14465": {"f":[14465]},
 "item:johto-27:flag:14466": {"f":[14466]},
 "item:johto-29:flag:14467": {"f":[14467]},
 "item:johto-23:flag:14468": {"f":[14468]},
 "item:johto-41:flag:14469": {"f":[14469]},
 "item:johto-92:flag:14470": {"f":[14470]},
 "item:johto-48:flag:14176": {"f":[14176]},
 "item:johto-45:flag:14471": {"f":[14471]},
 "item:johto-24:flag:14588": {"f":[14588]},
 "item:johto-27:flag:14123": {"f":[14123]},
 "item:johto-50:flag:14371": {"f":[14371]},
 "item:johto-51:flag:14372": {"f":[14372]},
 "item:johto-24:flag:14115": {"f":[14115]},
 "item:johto-2:flag:14220": {"f":[14220]},
 "item:johto-27:flag:14373": {"f":[14373]},
 "item:johto-60:flag:14374": {"f":[14374]},
 "item:johto-24:flag:14375": {"f":[14375]},
 "item:johto-78:flag:14376": {"f":[14376]},
 "item:johto-24:flag:12419": {"f":[12419]},
 "item:johto-2:flag:12420": {"f":[12420]},
 "item:johto-24:flag:14530": {"f":[14530]},
 "item:johto-24:flag:14531": {"f":[14531]},
 "item:johto-27:flag:14532": {"f":[14532]},
 "item:johto-56:flag:14533": {"f":[14533]},
 "item:johto-68:flag:14604": {"f":[14604]},
 "item:johto-4:flag:14126": {"f":[14126]},
 "item:johto-39:flag:14127": {"f":[14127]},
 "item:johto-108:flag:14425": {"f":[14425]},
 "item:johto-29:flag:14426": {"f":[14426]},
 "item:johto-29:flag:14128": {"f":[14128]},
 "item:johto-24:flag:14129": {"f":[14129]},
 "item:johto-41:flag:14130": {"f":[14130]},
 "item:johto-27:flag:14368": {"f":[14368]},
 "item:johto-24:flag:14400": {"f":[14400]},
 "item:johto-24:flag:14114": {"f":[14114]},
 "item:johto-24:flag:14393": {"f":[14393]},
 "item:johto-77:flag:14377": {"f":[14377]},
 "item:johto-3:flag:14378": {"f":[14378]},
 "item:johto-253:flag:14551": {"f":[14551]},
 "item:johto-93:flag:14116": {"f":[14116]},
 "item:johto-2:flag:14117": {"f":[14117]},
 "item:johto-24:flag:14209": {"f":[14209]},
 "item:johto-24:flag:14458": {"f":[14458]},
 "item:johto-24:flag:14459": {"f":[14459]},
 "item:johto-3:flag:14258": {"f":[14258]},
 "item:johto-50:flag:14261": {"f":[14261]},
 "item:johto-86:flag:14260": {"f":[14260]},
 "item:johto-87:flag:14259": {"f":[14259]},
 "item:johto-92:flag:14262": {"f":[14262]},
 "item:johto-36:flag:14440": {"f":[14440]},
 "item:johto-34:flag:14441": {"f":[14441]},
 "item:johto-155:flag:14442": {"f":[14442]},
 "item:johto-151:flag:14443": {"f":[14443]},
 "item:johto-36:flag:14444": {"f":[14444]},
 "item:johto-35:flag:14445": {"f":[14445]},
 "item:johto-158:flag:14446": {"f":[14446]},
 "item:johto-81:flag:14447": {"f":[14447]},
 "item:johto-37:flag:14452": {"f":[14452]},
 "item:johto-249:flag:14453": {"f":[14453]},
 "item:johto-270:flag:14454": {"f":[14454]},
 "item:johto-154:flag:14455": {"f":[14455]},
 "item:johto-90:flag:14448": {"f":[14448]},
 "item:johto-91:flag:14449": {"f":[14449]},
 "item:johto-154:flag:14450": {"f":[14450]},
 "item:johto-243:flag:14451": {"f":[14451]},
 "item:johto-57:flag:14379": {"f":[14379]},
 "item:johto-2:flag:14380": {"f":[14380]},
 "item:johto-24:flag:14381": {"f":[14381]},
 "item:johto-27:flag:14382": {"f":[14382]},
 "item:johto-89:flag:14266": {"f":[14266]},
 "item:johto-2:flag:14263": {"f":[14263]},
 "item:johto-27:flag:14264": {"f":[14264]},
 "item:johto-109:flag:14384": {"f":[14384]},
 "item:johto-58:flag:14383": {"f":[14383]},
 "item:johto-59:flag:14265": {"f":[14265]},
 "item:johto-29:flag:14267": {"f":[14267]},
 "item:johto-41:flag:14394": {"f":[14394]},
 "item:johto-24:flag:14395": {"f":[14395]},
 "item:johto-2:flag:14268": {"f":[14268]},
 "item:johto-49:flag:14269": {"f":[14269]},
 "item:johto-3:flag:14139": {"f":[14139]},
 "item:johto-24:flag:14387": {"f":[14387]},
 "item:johto-24:flag:14140": {"f":[14140]},
 "item:johto-27:flag:14141": {"f":[14141]},
 "item:johto-28:flag:14389": {"f":[14389]},
 "item:johto-57:flag:14396": {"f":[14396]},
 "item:johto-27:flag:14397": {"f":[14397]},
 "item:johto-39:flag:14398": {"f":[14398]},
 "item:johto-27:flag:14142": {"f":[14142]},
 "item:johto-24:flag:14143": {"f":[14143]},
 "item:johto-27:flag:14144": {"f":[14144]},
 "item:johto-39:flag:14145": {"f":[14145]},
 "item:johto-86:flag:14323": {"f":[14323]},
 "item:johto-77:flag:14324": {"f":[14324]},
 "item:johto-87:flag:14325": {"f":[14325]},
 "item:johto-86:flag:14326": {"f":[14326]},
 "item:johto-86:flag:14327": {"f":[14327]},
 "item:johto-92:flag:14399": {"f":[14399]},
 "item:johto-80:flag:14586": {"f":[14586]},
 "item:johto-50:flag:14119": {"f":[14119]},
 "item:johto-24:flag:14120": {"f":[14120]},
 "item:johto-83:flag:14409": {"f":[14409]},
 "item:johto-27:flag:14587": {"f":[14587]},
 "item:johto-92:flag:14122": {"f":[14122]},
 "item:johto-81:flag:14457": {"f":[14457]},
 "item:johto-218:flag:14456": {"f":[14456]},
 "item:johto-107:flag:14598": {"f":[14598]},
 "item:johto-27:flag:14146": {"f":[14146]},
 "item:johto-27:flag:14147": {"f":[14147]},
 "item:johto-24:flag:14484": {"f":[14484]},
 "item:johto-324:flag:14505": {"f":[14505]},
 "item:johto-107:flag:14597": {"f":[14597]},
 "item:johto-24:flag:14154": {"f":[14154]},
 "item:johto-39:flag:14485": {"f":[14485]},
 "item:johto-29:flag:14486": {"f":[14486]},
 "item:johto-24:flag:14155": {"f":[14155]},
 "item:johto-29:flag:14156": {"f":[14156]},
 "item:johto-78:flag:14487": {"f":[14487]},
 "item:johto-92:flag:14488": {"f":[14488]},
 "item:johto-278:flag:14489": {"f":[14489]},
 "item:johto-24:flag:14490": {"f":[14490]},
 "item:johto-47:flag:14491": {"f":[14491]},
 "item:johto-29:flag:14492": {"f":[14492]},
 "item:johto-2:flag:14493": {"f":[14493]},
 "item:johto-316:flag:14506": {"f":[14506]},
 "item:johto-321:flag:14507": {"f":[14507]},
 "item:johto-77:flag:14157": {"f":[14157]},
 "item:johto-39:flag:14158": {"f":[14158]},
 "item:johto-50:flag:14252": {"f":[14252]},
 "item:johto-2:flag:14253": {"f":[14253]},
 "item:johto-92:flag:14254": {"f":[14254]},
 "item:johto-50:flag:14494": {"f":[14494]},
 "item:johto-24:flag:14495": {"f":[14495]},
 "item:johto-763:flag:14496": {"f":[14496]},
 "item:johto-41:flag:14497": {"f":[14497]},
 "item:johto-235:flag:14498": {"f":[14498]},
 "item:johto-78:flag:14499": {"f":[14499]},
 "item:johto-23:flag:14159": {"f":[14159]},
 "item:johto-45:flag:14160": {"f":[14160]},
 "item:johto-24:flag:14255": {"f":[14255]},
 "item:johto-27:flag:14256": {"f":[14256]},
 "item:johto-48:flag:14500": {"f":[14500]},
 "item:johto-51:flag:14501": {"f":[14501]},
 "item:johto-23:flag:14502": {"f":[14502]},
 "item:johto-39:flag:14503": {"f":[14503]},
 "item:johto-24:flag:14504": {"f":[14504]},
 "item:johto-29:flag:14161": {"f":[14161]},
 "item:johto-2:flag:14162": {"f":[14162]},
 "item:johto-39:flag:14510": {"f":[14510]},
 "item:johto-67:flag:14602": {"f":[14602]},
 "item:johto-297:flag:14601": {"f":[14601]},
 "item:johto-23:flag:14148": {"f":[14148]},
 "item:johto-50:flag:14149": {"f":[14149]},
 "item:johto-24:flag:14214": {"f":[14214]},
 "item:johto-77:flag:14513": {"f":[14513]},
 "item:johto-29:flag:14514": {"f":[14514]},
 "item:johto-2:flag:14515": {"f":[14515]},
 "item:johto-41:flag:14212": {"f":[14212]},
 "item:johto-250:flag:14424": {"f":[14424]},
 "item:johto-49:flag:14522": {"f":[14522]},
 "item:johto-41:flag:14523": {"f":[14523]},
 "item:johto-29:flag:14193": {"f":[14193]},
 "item:johto-41:flag:14195": {"f":[14195]},
 "item:johto-24:flag:14194": {"f":[14194]},
 "item:johto-41:flag:14524": {"f":[14524]},
 "item:johto-24:flag:14525": {"f":[14525]},
 "item:johto-27:flag:14526": {"f":[14526]},
 "item:johto-92:flag:14527": {"f":[14527]},
 "item:johto-28:flag:14528": {"f":[14528]},
 "item:johto-51:flag:14213": {"f":[14213]},
 "item:johto-53:flag:14342": {"f":[14342]},
 "item:johto-59:flag:14529": {"f":[14529]},
 "item:johto-50:flag:14429": {"f":[14429]},
 "item:johto-85:flag:14430": {"f":[14430]},
 "item:johto-280:flag:14605": {"f":[14605]},
 "item:johto-28:flag:14293": {"f":[14293]},
 "item:johto-87:flag:14294": {"f":[14294]},
 "item:johto-92:flag:14295": {"f":[14295]},
 "item:johto-81:flag:14428": {"f":[14428]},
 "item:johto-41:flag:14427": {"f":[14427]},
 "item:johto-86:flag:14296": {"f":[14296]},
 "item:johto-29:flag:14431": {"f":[14431]},
 "item:johto-27:flag:14432": {"f":[14432]},
 "item:johto-24:flag:14433": {"f":[14433]},
 "item:johto-27:flag:14192": {"f":[14192]},
 "item:johto-24:flag:14191": {"f":[14191]},
 "item:johto-108:flag:14434": {"f":[14434]},
 "item:johto-45:flag:14435": {"f":[14435]},
 "item:johto-23:flag:14436": {"f":[14436]},
 "item:johto-29:flag:14297": {"f":[14297]},
 "item:johto-51:flag:14298": {"f":[14298]},
 "item:johto-2:flag:14301": {"f":[14301]},
 "item:johto-2:flag:14437": {"f":[14437]},
 "item:johto-50:flag:14439": {"f":[14439]},
 "item:johto-24:flag:14299": {"f":[14299]},
 "item:johto-52:flag:14300": {"f":[14300]},
 "item:johto-81:flag:14592": {"f":[14592]},
 "item:johto-50:flag:14227": {"f":[14227]},
 "item:johto-325:flag:14543": {"f":[14543]},
 "item:johto-23:flag:14228": {"f":[14228]},
 "item:johto-583:flag:12550": {"f":[12550]},
 "item:johto-1:flag:12551": {"f":[12551]},
 "item:johto-29:flag:12547": {"f":[12547]},
 "item:johto-581:flag:12548": {"f":[12548]},
 "item:johto-326:flag:12549": {"f":[12549]},
 "item:johto-246:flag:12546": {"f":[12546]},
 "item:johto-89:flag:14321": {"f":[14321]},
 "item:johto-811:flag:14423": {"f":[14423]},
 "item:johto-46:flag:14516": {"f":[14516]},
 "item:johto-51:flag:14517": {"f":[14517]},
 "item:johto-24:flag:14182": {"f":[14182]},
 "item:johto-27:flag:14184": {"f":[14184]},
 "item:johto-47:flag:14521": {"f":[14521]},
 "item:johto-29:flag:14340": {"f":[14340]},
 "item:johto-246:flag:14520": {"f":[14520]},
 "item:johto-27:flag:14518": {"f":[14518]},
 "item:johto-24:flag:14519": {"f":[14519]},
 "item:johto-48:flag:14183": {"f":[14183]},
 "item:johto-2:flag:14474": {"f":[14474]},
 "item:johto-2:flag:14473": {"f":[14473]},
 "item:johto-50:flag:14185": {"f":[14185]},
 "item:johto-78:flag:14475": {"f":[14475]},
 "item:johto-48:flag:14476": {"f":[14476]},
 "item:johto-23:flag:14477": {"f":[14477]},
 "item:johto-92:flag:14478": {"f":[14478]},
 "item:johto-49:flag:14479": {"f":[14479]},
 "item:johto-2:flag:14186": {"f":[14186]},
 "item:johto-77:flag:14303": {"f":[14303]},
 "item:johto-88:flag:14304": {"f":[14304]},
 "item:johto-28:flag:14305": {"f":[14305]},
 "item:johto-29:flag:14480": {"f":[14480]},
 "item:johto-23:flag:14481": {"f":[14481]},
 "item:johto-41:flag:14482": {"f":[14482]},
 "item:johto-23:flag:14187": {"f":[14187]},
 "item:johto-50:flag:14483": {"f":[14483]},


 "item:lettre-chen:guide:035eca854e22": {
  "i": [
   1002
  ],
  "v": [
   20546,
   1
  ]
 },
 "item:ceinture-pro:flag:3012": {
  "f": [
   3012
  ]
 },
 "item:potion:flag:1423": {
  "f": [
   1423
  ]
 },
 "item:pierre-eau:flag:1101": {
  "f": [
   1101
  ]
 },
 "item:faiblo-ball:flag:1102": {
  "f": [
   1102
  ]
 },
 "item:navi-dex:guide:0f1efe0c864b": {
  "i": [
   431
  ]
 },
 "item:epee-rouillee:guide:d9248649b774": {
  "f": [
   12682
  ]
 },
 "item:tortankite:flag:12504": {
  "f": [
   12504
  ]
 },
 "item:muscle:flag:1106": {
  "f": [
   1106
  ]
 },
 "item:piquants:flag:1110": {
  "f": [
   1110
  ]
 },
 "item:anti-para:flag:1103": {
  "f": [
   1103
  ]
 },
 "item:rappel-max:flag:1108": {
  "f": [
   1108
  ]
 },
 "item:poke-ball:flag:1104": {
  "f": [
   1104
  ]
 },
 "item:poke-ball:flag:3031": {
  "f": [
   3031
  ]
 },
 "item:super-bonbon:flag:1107": {
  "f": [
   1107
  ]
 },
 "item:gros-champi:flag:3014": {
  "f": [
   3014
  ]
 },
 "item:ecaillecoeur:flag:3013": {
  "f": [
   3013
  ]
 },
 "item:attaque:flag:1114": {
  "f": [
   1114
  ]
 },
 "item:potion:flag:1115": {
  "f": [
   1115
  ]
 },
 "item:poke-ball:flag:1113": {
  "f": [
   1113
  ]
 },
 "item:mouchoir-soie:flag:1117": {
  "f": [
   1117
  ]
 },
 "item:precision:flag:1119": {
  "f": [
   1119
  ]
 },
 "item:super-potion:flag:1120": {
  "f": [
   1120
  ]
 },
 "item:super-ball:flag:2905": {
  "f": [
   2905
  ]
 },
 "item:perle:flag:2904": {
  "f": [
   2904
  ]
 },
 "item:petit-champi:flag:2906": {
  "f": [
   2906
  ]
 },
 "item:antidote:flag:2860": {
  "f": [
   2860
  ]
 },
 "item:super-bonbon:flag:1116": {
  "f": [
   1116
  ]
 },
 "item:pokeplumet:flag:1122": {
  "f": [
   1122
  ]
 },
 "item:boue-noire:flag:1138": {
  "f": [
   1138
  ]
 },
 "item:cuillere-tordue:flag:1132": {
  "f": [
   1132
  ]
 },
 "item:def-spe:flag:1135": {
  "f": [
   1135
  ]
 },
 "item:joyau-poison:flag:2899": {
  "f": [
   2899
  ]
 },
 "item:restes:flag:1131": {
  "f": [
   1131
  ]
 },
 "item:special:flag:1134": {
  "f": [
   1134
  ]
 },
 "item:hyper-ball:flag:2898": {
  "f": [
   2898
  ]
 },
 "item:pv-plus:flag:2902": {
  "f": [
   2902
  ]
 },
 "item:os-rare:flag:1133": {
  "f": [
   1133
  ]
 },
 "item:pepite:flag:2900": {
  "f": [
   2900
  ]
 },
 "item:perle:flag:1136": {
  "f": [
   1136
  ]
 },
 "item:ecaillecoeur:flag:1137": {
  "f": [
   1137
  ]
 },
 "item:max-repousse:flag:2901": {
  "f": [
   2901
  ]
 },
 "item:roucarnagite:guide:1394c30318ff": {
  "f": [
   12530
  ]
 },
 "item:galekingite:flag:12645": {
  "f": [
   12645
  ]
 },
 "item:casque-brut:flag:1142": {
  "f": [
   1142
  ]
 },
 "item:joyau-roche:flag:2936": {
  "f": [
   2936
  ]
 },
 "item:pierre-dure:flag:1140": {
  "f": [
   1140
  ]
 },
 "item:hyper-ball:flag:1144": {
  "f": [
   1144
  ]
 },
 "item:proteine:flag:1146": {
  "f": [
   1146
  ]
 },
 "item:super-bonbon:flag:1143": {
  "f": [
   1143
  ]
 },
 "item:vase-scelle:guide:6bea947f2f4d": {
  "f": [
   12702
  ]
 },
 "item:grande-perle:flag:1145": {
  "f": [
   1145
  ]
 },
 "item:corde-sortie:flag:1483": {
  "f": [
   1483
  ]
 },
 "item:corde-sortie:flag:2930": {
  "f": [
   2930
  ]
 },
 "item:max-repousse:flag:1141": {
  "f": [
   1141
  ]
 },
 "item:max-repousse:flag:2931": {
  "f": [
   2931
  ]
 },
 "item:tesson-bleu:flag:2932": {
  "f": [
   2932
  ]
 },
 "item:tesson-jaune:flag:2935": {
  "f": [
   2935
  ]
 },
 "item:tesson-rouge:flag:2934": {
  "f": [
   2934
  ]
 },
 "item:tesson-vert:flag:2933": {
  "f": [
   2933
  ]
 },
 "item:nemeliosite:guide:f0428f4ca42b": {
  "f": [
   12743
  ]
 },
 "item:accro-griffe:flag:1149": {
  "f": [
   1149
  ]
 },
 "item:eau-mystique:flag:1153": {
  "f": [
   1153
  ]
 },
 "item:loupe:flag:1151": {
  "f": [
   1151
  ]
 },
 "item:lumargile:flag:1150": {
  "f": [
   1150
  ]
 },
 "item:poudreclaire:flag:1152": {
  "f": [
   1152
  ]
 },
 "item:hyper-potion:flag:2958": {
  "f": [
   2958
  ]
 },
 "item:hyper-potion:flag:2963": {
  "f": [
   2963
  ]
 },
 "item:gemme-sesame:guide:2fec14f8748d": {
  "i": [
   1001
  ],
  "v": [
   20483,
   1
  ]
 },
 "item:poussiere-etoile:flag:1147": {
  "f": [
   1147
  ]
 },
 "item:poussiere-etoile:flag:2959": {
  "f": [
   2959
  ]
 },
 "item:poussiere-etoile:flag:2964": {
  "f": [
   2964
  ]
 },
 "item:tesson-jaune:flag:2960": {
  "f": [
   2960
  ]
 },
 "item:tesson-jaune:flag:2965": {
  "f": [
   2965
  ]
 },
 "item:tesson-rouge:flag:2957": {
  "f": [
   2957
  ]
 },
 "item:tesson-rouge:flag:2962": {
  "f": [
   2962
  ]
 },
 "item:tesson-vert:flag:2961": {
  "f": [
   2961
  ]
 },
 "item:tesson-vert:flag:2966": {
  "f": [
   2966
  ]
 },
 "item:demolossite:flag:12640": {
  "f": [
   12640
  ]
 },
 "item:joyau-sol:flag:2871": {
  "f": [
   2871
  ]
 },
 "item:huile-max:flag:1157": {
  "f": [
   1157
  ]
 },
 "item:pierre-feu:flag:2875": {
  "f": [
   2875
  ]
 },
 "item:morceau-etoile:flag:2874": {
  "f": [
   2874
  ]
 },
 "item:pepite:flag:1161": {
  "f": [
   1161
  ]
 },
 "item:poussiere-etoile:flag:1159": {
  "f": [
   1159
  ]
 },
 "item:ecaillecoeur:flag:1160": {
  "f": [
   1160
  ]
 },
 "item:super-repousse:flag:2876": {
  "f": [
   2876
  ]
 },
 "item:tesson-bleu:flag:1155": {
  "f": [
   1155
  ]
 },
 "item:tesson-bleu:flag:2873": {
  "f": [
   2873
  ]
 },
 "item:tesson-jaune:flag:1156": {
  "f": [
   1156
  ]
 },
 "item:tesson-rouge:flag:1154": {
  "f": [
   1154
  ]
 },
 "item:tesson-rouge:flag:2872": {
  "f": [
   2872
  ]
 },
 "item:tesson-vert:flag:1158": {
  "f": [
   1158
  ]
 },
 "item:mega-gemme-g-de-dunaconda:guide:ac67204bce77": {
  "f": [
   12646
  ]
 },
 "item:tenefixite:flag:12502": {
  "f": [
   12502
  ]
 },
 "item:pierre-soleil:flag:2878": {
  "f": [
   2878
  ]
 },
 "item:hyper-ball:flag:1361": {
  "f": [
   1361
  ]
 },
 "item:ecaillecoeur:flag:2877": {
  "f": [
   2877
  ]
 },
 "item:mega-gemme-g-de-papilusion:flag:12641": {
  "f": [
   12641
  ]
 },
 "item:hyper-potion:flag:1169": {
  "f": [
   1169
  ]
 },
 "item:hyper-potion:flag:2967": {
  "f": [
   2967
  ]
 },
 "item:carte:guide:c0e1214f237e": {
  "i": [
   442
  ]
 },
 "item:super-repousse:flag:1168": {
  "f": [
   1168
  ]
 },
 "item:brutapodite:guide:1e33a8b44af1": {
  "f": [
   12736
  ]
 },
 "item:soin-ball:flag:1164": {
  "f": [
   1164
  ]
 },
 "item:petit-champi:flag:3003": {
  "f": [
   3003
  ]
 },
 "item:lockpinite:guide:04263abe2f46": {
  "i": [
   683
  ],
  "v": [
   20533,
   3
  ]
 },
 "item:scarabruite:flag:1167": {
  "f": [
   1167
  ]
 },
 "item:scarhinoite:guide:bf1bdab0c069": {
  "i": [
   663
  ]
 },
 "item:joyau-plante:flag:3005": {
  "f": [
   3005
  ]
 },
 "item:pierre-plante:flag:3004": {
  "f": [
   3004
  ]
 },
 "item:airmurite:guide:13f7c00c853d": {
  "f": [
   12652
  ]
 },
 "item:empiflorite:flag:12505": {
  "f": [
   12505
  ]
 },
 "item:jungkite:guide:c1211501739f": {
  "f": [
   12745
  ]
 },
 "item:kangourexite:flag:12503": {
  "f": [
   12503
  ]
 },
 "item:elixir:flag:1173": {
  "f": [
   1173
  ]
 },
 "item:pierre-lune:flag:1172": {
  "f": [
   1172
  ]
 },
 "item:pp-plus:flag:1178": {
  "f": [
   1178
  ]
 },
 "item:proteine:flag:2970": {
  "f": [
   2970
  ]
 },
 "item:costume-docteur:guide:c06aa1430492": {
  "i": [
   884
  ]
 },
 "item:gros-champi:flag:2969": {
  "f": [
   2969
  ]
 },
 "item:ecaillecoeur:flag:1177": {
  "f": [
   1177
  ]
 },
 "item:floreclatite:guide:1069af6d64c0": {
  "f": [
   12653
  ]
 },
 "item:pharampite:guide:d39a9d8954f2": {
  "f": [
   12748
  ]
 },
 "item:aimant:flag:1193": {
  "f": [
   1193
  ]
 },
 "item:joyau-electrik:flag:2885": {
  "f": [
   2885
  ]
 },
 "item:hyper-potion:flag:1189": {
  "f": [
   1189
  ]
 },
 "item:hyper-potion:flag:2882": {
  "f": [
   2882
  ]
 },
 "item:rappel:flag:1194": {
  "f": [
   1194
  ]
 },
 "item:total-soin:flag:1188": {
  "f": [
   1188
  ]
 },
 "item:peau-metal:flag:1198": {
  "f": [
   1198
  ]
 },
 "item:pierre-foudre:flag:1196": {
  "f": [
   1196
  ]
 },
 "item:hyper-ball:flag:2884": {
  "f": [
   2884
  ]
 },
 "item:carbone:flag:1192": {
  "f": [
   1192
  ]
 },
 "item:carbone:flag:2883": {
  "f": [
   2883
  ]
 },
 "item:fer:flag:1195": {
  "f": [
   1195
  ]
 },
 "item:corde-sortie:flag:1197": {
  "f": [
   1197
  ]
 },
 "item:max-repousse:flag:1190": {
  "f": [
   1190
  ]
 },
 "item:tesson-jaune:flag:2881": {
  "f": [
   2881
  ]
 },
 "item:hyper-potion:flag:1184": {
  "f": [
   1184
  ]
 },
 "item:hyper-ball:flag:2973": {
  "f": [
   2973
  ]
 },
 "item:sombre-ball:flag:1180": {
  "f": [
   1180
  ]
 },
 "item:super-repousse:flag:2971": {
  "f": [
   2971
  ]
 },
 "item:tesson-bleu:flag:1186": {
  "f": [
   1186
  ]
 },
 "item:tesson-jaune:flag:1179": {
  "f": [
   1179
  ]
 },
 "item:tesson-vert:flag:2972": {
  "f": [
   2972
  ]
 },
 "item:steelixite:guide:8f6fd44ce3bb": {
  "f": [
   12733
  ]
 },
 "item:joyau-dragon:flag:2975": {
  "f": [
   2975
  ]
 },
 "item:total-soin:flag:2974": {
  "f": [
   2974
  ]
 },
 "item:bouclier-rouille:guide:6be43c137307": {
  "f": [
   12680
  ]
 },
 "item:corde-sortie:flag:1182": {
  "f": [
   1182
  ]
 },
 "item:absolite:flag:12644": {
  "f": [
   12644
  ]
 },
 "item:elixir:flag:1204": {
  "f": [
   1204
  ]
 },
 "item:rappel:flag:2977": {
  "f": [
   2977
  ]
 },
 "item:pierre-plante:flag:1203": {
  "f": [
   1203
  ]
 },
 "item:zinc:flag:1201": {
  "f": [
   1201
  ]
 },
 "item:petit-champi:flag:2976": {
  "f": [
   2976
  ]
 },
 "item:gallamite:guide:0ad0cdb162e0": {
  "f": [
   12749
  ]
 },
 "item:lugulabrite:flag:12496": {
  "f": [
   12496
  ]
 },
 "item:joyau-spectre:flag:2978": {
  "f": [
   2978
  ]
 },
 "item:hyper-potion:flag:1205": {
  "f": [
   1205
  ]
 },
 "item:rappel:flag:1207": {
  "f": [
   1207
  ]
 },
 "item:pp-plus:flag:1208": {
  "f": [
   1208
  ]
 },
 "item:cameruptite:guide:ffadc8af5f44": {
  "f": [
   12654
  ]
 },
 "item:heatranite:guide:b466289e1572": {
  "f": [
   12739
  ]
 },
 "item:mega-gemme-g-de-ronflex:guide:8f4bd95f4e6d": {
  "i": [
   852
  ],
  "f": [
   12639
  ]
 },
 "item:boule-fumee:flag:1217": {
  "f": [
   1217
  ]
 },
 "item:joyau-eau:flag:2907": {
  "f": [
   2907
  ]
 },
 "item:joyau-feu:flag:2913": {
  "f": [
   2913
  ]
 },
 "item:orbe-flamme:flag:1225": {
  "f": [
   1225
  ]
 },
 "item:orbe-toxique:flag:1224": {
  "f": [
   1224
  ]
 },
 "item:elixir:flag:2909": {
  "f": [
   2909
  ]
 },
 "item:elixir:flag:2914": {
  "f": [
   2914
  ]
 },
 "item:hyper-potion:flag:1223": {
  "f": [
   1223
  ]
 },
 "item:rappel:flag:1219": {
  "f": [
   1219
  ]
 },
 "item:total-soin:flag:1216": {
  "f": [
   1216
  ]
 },
 "item:pierre-feu:flag:1210": {
  "f": [
   1210
  ]
 },
 "item:calcium:flag:2911": {
  "f": [
   2911
  ]
 },
 "item:calcium:flag:2916": {
  "f": [
   2916
  ]
 },
 "item:pp-plus:flag:1221": {
  "f": [
   1221
  ]
 },
 "item:morceau-etoile:flag:2910": {
  "f": [
   2910
  ]
 },
 "item:morceau-etoile:flag:2917": {
  "f": [
   2917
  ]
 },
 "item:pepite:flag:1222": {
  "f": [
   1222
  ]
 },
 "item:corde-sortie:flag:1482": {
  "f": [
   1482
  ]
 },
 "item:max-repousse:flag:1218": {
  "f": [
   1218
  ]
 },
 "item:tesson-bleu:flag:2912": {
  "f": [
   2912
  ]
 },
 "item:tesson-jaune:flag:2915": {
  "f": [
   2915
  ]
 },
 "item:tesson-rouge:flag:2918": {
  "f": [
   2918
  ]
 },
 "item:tesson-vert:flag:2908": {
  "f": [
   2908
  ]
 },
 "item:alakazamite:guide:c785f2cd1210": {
  "f": [
   12746
  ]
 },
 "item:branettite:flag:12497": {
  "f": [
   12497
  ]
 },
 "item:darkraite:guide:9f5dbc6a29d8": {
  "f": [
   12737
  ]
 },
 "item:rune-sort:flag:1211": {
  "f": [
   1211
  ]
 },
 "item:total-soin:flag:1214": {
  "f": [
   1214
  ]
 },
 "item:pierre-nuit:flag:1213": {
  "f": [
   1213
  ]
 },
 "item:super-bonbon:flag:1212": {
  "f": [
   1212
  ]
 },
 "item:carchacrokite-z:guide:f662e3483724": {
  "i": [
   720
  ]
 },
 "item:leviatorite:guide:e93923420780": {
  "i": [
   659
  ]
 },
 "item:mega-gemme-g-de-monthracite:guide:562f3167ce3c": {
  "f": [
   12655
  ]
 },
 "item:jus-de-baie:flag:1226": {
  "f": [
   1226
  ]
 },
 "item:pierre-eclat:flag:3021": {
  "f": [
   3021
  ]
 },
 "item:plaque-ciel:guide:9f2cdc4fdf96": {
  "f": [
   1431
  ]
 },
 "item:plaque-esprit:guide:9f2cdc4fdf96": {
  "f": [
   1432
  ]
 },
 "item:plaque-fantome:guide:9f2cdc4fdf96": {
  "f": [
   1445
  ]
 },
 "item:plaque-fer:guide:9f2cdc4fdf96": {
  "f": [
   1437
  ]
 },
 "item:plaque-flamme:guide:9f2cdc4fdf96": {
  "f": [
   1424
  ]
 },
 "item:plaque-glace:guide:9f2cdc4fdf96": {
  "f": [
   1435
  ]
 },
 "item:plaque-herbe:guide:9f2cdc4fdf96": {
  "f": [
   1426
  ]
 },
 "item:plaque-insecte:guide:9f2cdc4fdf96": {
  "f": [
   1433
  ]
 },
 "item:plaque-ombre:guide:9f2cdc4fdf96": {
  "f": [
   1436
  ]
 },
 "item:plaque-poing:guide:9f2cdc4fdf96": {
  "f": [
   1428
  ]
 },
 "item:plaque-roc:guide:9f2cdc4fdf96": {
  "f": [
   1434
  ]
 },
 "item:plaque-terre:guide:9f2cdc4fdf96": {
  "f": [
   1444
  ]
 },
 "item:plaque-toxik:guide:9f2cdc4fdf96": {
  "f": [
   1429
  ]
 },
 "item:plaque-volt:guide:9f2cdc4fdf96": {
  "f": [
   1425
  ]
 },
 "item:perle:flag:3023": {
  "f": [
   3023
  ]
 },
 "item:perle:flag:3024": {
  "f": [
   3024
  ]
 },
 "item:ecaillecoeur:flag:3022": {
  "f": [
   3022
  ]
 },
 "item:laggronite:guide:ffc40b908501": {
  "f": [
   12735
  ]
 },
 "item:plaque-draco:flag:1228": {
  "f": [
   1228
  ]
 },
 "item:plaque-hydro:flag:1227": {
  "f": [
   1227
  ]
 },
 "item:ecaillecoeur:flag:2903": {
  "f": [
   2903
  ]
 },
 "item:brutalibrite:guide:848422fd443a": {
  "f": [
   12741
  ]
 },
 "item:proteine:flag:2996": {
  "f": [
   2996
  ]
 },
 "item:grande-perle:flag:1229": {
  "f": [
   1229
  ]
 },
 "item:pepite:flag:1232": {
  "f": [
   1232
  ]
 },
 "item:pepite:flag:2995": {
  "f": [
   2995
  ]
 },
 "item:ecaillecoeur:flag:1230": {
  "f": [
   1230
  ]
 },
 "item:guerison:flag:1265": {
  "f": [
   1265
  ]
 },
 "item:scuba-ball:flag:1263": {
  "f": [
   1263
  ]
 },
 "item:calcium:flag:2943": {
  "f": [
   2943
  ]
 },
 "item:super-bonbon:flag:1262": {
  "f": [
   1262
  ]
 },
 "item:ecaillecoeur:flag:1266": {
  "f": [
   1266
  ]
 },
 "item:max-repousse:flag:1268": {
  "f": [
   1268
  ]
 },
 "item:tesson-bleu:flag:2944": {
  "f": [
   2944
  ]
 },
 "item:dracaufite-x:guide:269da52e3008": {
  "f": [
   12753
  ]
 },
 "item:dracaufite-y:guide:269da52e3008": {
  "f": [
   12754
  ]
 },
 "item:hyper-potion:flag:1237": {
  "f": [
   1237
  ]
 },
 "item:hyper-ball:flag:1238": {
  "f": [
   1238
  ]
 },
 "item:zinc:flag:2991": {
  "f": [
   2991
  ]
 },
 "item:grande-perle:flag:2990": {
  "f": [
   2990
  ]
 },
 "item:morceau-etoile:flag:1235": {
  "f": [
   1235
  ]
 },
 "item:perle:flag:2992": {
  "f": [
   2992
  ]
 },
 "item:ecaillecoeur:flag:2993": {
  "f": [
   2993
  ]
 },
 "item:ecaillecoeur:flag:2994": {
  "f": [
   2994
  ]
 },
 "item:max-repousse:flag:1233": {
  "f": [
   1233
  ]
 },
 "item:tesson-rouge:flag:1234": {
  "f": [
   1234
  ]
 },
 "item:dardargnite:guide:44c38245fb8b": {
  "f": [
   12731
  ]
 },
 "item:potion-max:flag:1246": {
  "f": [
   1246
  ]
 },
 "item:chrono-ball:flag:1244": {
  "f": [
   1244
  ]
 },
 "item:hyper-ball:flag:2989": {
  "f": [
   2989
  ]
 },
 "item:super-bonbon:flag:2987": {
  "f": [
   2987
  ]
 },
 "item:max-repousse:flag:2988": {
  "f": [
   2988
  ]
 },
 "item:golgopathite:guide:8ecd0997ca95": {
  "i": [
   708
  ]
 },
 "item:huile-max:flag:2946": {
  "f": [
   2946
  ]
 },
 "item:carbone:flag:1251": {
  "f": [
   1251
  ]
 },
 "item:pp-plus:flag:2945": {
  "f": [
   2945
  ]
 },
 "item:super-bonbon:flag:1252": {
  "f": [
   1252
  ]
 },
 "item:renes-de-l-unite:flag:1250": {
  "f": [
   1250
  ]
 },
 "item:gros-champi:flag:2947": {
  "f": [
   2947
  ]
 },
 "item:ecaillecoeur:flag:1249": {
  "f": [
   1249
  ]
 },
 "item:tesson-bleu:flag:1253": {
  "f": [
   1253
  ]
 },
 "item:dracolossite:guide:8ae8a3219b24": {
  "f": [
   12742
  ]
 },
 "item:potion-max:flag:2986": {
  "f": [
   2986
  ]
 },
 "item:total-soin:flag:1256": {
  "f": [
   1256
  ]
 },
 "item:pv-plus:flag:2985": {
  "f": [
   2985
  ]
 },
 "item:joyau-tenebres:flag:2984": {
  "f": [
   2984
  ]
 },
 "item:elixir:flag:1258": {
  "f": [
   1258
  ]
 },
 "item:rapide-ball:flag:1260": {
  "f": [
   1260
  ]
 },
 "item:fer:flag:1259": {
  "f": [
   1259
  ]
 },
 "item:pv-plus:flag:1257": {
  "f": [
   1257
  ]
 },
 "item:pepite:flag:1261": {
  "f": [
   1261
  ]
 },
 "item:brasegalite:guide:10a309b98aa2": {
  "f": [
   12728
  ]
 },
 "item:hexadronite:guide:10a309b98aa2": {
  "f": [
   12730
  ]
 },
 "item:aligatueurite:flag:12536": {
  "f": [
   12536
  ]
 },
 "item:mega-gemme-g-de-tortank:guide:21747ed6559f": {
  "i": [
   857
  ],
  "f": [
   12649
  ]
 },
 "item:grelot-coque:flag:1271": {
  "f": [
   1271
  ]
 },
 "item:guerison:flag:2828": {
  "f": [
   2828
  ]
 },
 "item:proteine:flag:1264": {
  "f": [
   1264
  ]
 },
 "item:ecaillecoeur:flag:1404": {
  "f": [
   1404
  ]
 },
 "item:ecaillecoeur:flag:3028": {
  "f": [
   3028
  ]
 },
 "item:sharpedite:guide:a2da7912aa50": {
  "f": [
   12734
  ]
 },
 "item:pp-plus:flag:1270": {
  "f": [
   1270
  ]
 },
 "item:grande-perle:flag:1269": {
  "f": [
   1269
  ]
 },
 "item:meganiumite:flag:12537": {
  "f": [
   12537
  ]
 },
 "item:roitiflamite:guide:46bc51fac138": {
  "f": [
   12750
  ]
 },
 "item:pic-venin:flag:1275": {
  "f": [
   1275
  ]
 },
 "item:potion-max:flag:1272": {
  "f": [
   1272
  ]
 },
 "item:calcium:flag:1273": {
  "f": [
   1273
  ]
 },
 "item:carbone:flag:3015": {
  "f": [
   3015
  ]
 },
 "item:super-bonbon:flag:1274": {
  "f": [
   1274
  ]
 },
 "item:tesson-vert:flag:3016": {
  "f": [
   3016
  ]
 },
 "item:sepiatrocite:guide:e65a1f441c30": {
  "i": [
   707
  ]
 },
 "item:joyau-glace:flag:2895": {
  "f": [
   2895
  ]
 },
 "item:potion-max:flag:2893": {
  "f": [
   2893
  ]
 },
 "item:griffe-rasoir:flag:1285": {
  "f": [
   1285
  ]
 },
 "item:pierre-lune:flag:1284": {
  "f": [
   1284
  ]
 },
 "item:pierre-lune:flag:2894": {
  "f": [
   2894
  ]
 },
 "item:pierre-soleil:flag:1281": {
  "f": [
   1281
  ]
 },
 "item:hyper-ball:flag:2897": {
  "f": [
   2897
  ]
 },
 "item:carbone:flag:1279": {
  "f": [
   1279
  ]
 },
 "item:pp-plus:flag:1282": {
  "f": [
   1282
  ]
 },
 "item:pointeau-adn:guide:2ce3abe77801": {
  "i": [
   628,
   629
  ]
 },
 "item:morceau-etoile:flag:1276": {
  "f": [
   1276
  ]
 },
 "item:morceau-etoile:flag:1286": {
  "f": [
   1286
  ]
 },
 "item:morceau-etoile:flag:2896": {
  "f": [
   2896
  ]
 },
 "item:max-repousse:flag:1277": {
  "f": [
   1277
  ]
 },
 "item:tesson-jaune:flag:1243": {
  "f": [
   1243
  ]
 },
 "item:mega-gemme-g-de-corvaillus:guide:64b8a46a9357": {
  "f": [
   12684
  ]
 },
 "item:potion-max:flag:1302": {
  "f": [
   1302
  ]
 },
 "item:total-soin:flag:1300": {
  "f": [
   1300
  ]
 },
 "item:bis-ball:flag:1298": {
  "f": [
   1298
  ]
 },
 "item:hyper-ball:flag:2920": {
  "f": [
   2920
  ]
 },
 "item:calcium:flag:1299": {
  "f": [
   1299
  ]
 },
 "item:fer:flag:1295": {
  "f": [
   1295
  ]
 },
 "item:pp-plus:flag:2921": {
  "f": [
   2921
  ]
 },
 "item:pv-plus:flag:1301": {
  "f": [
   1301
  ]
 },
 "item:super-bonbon:flag:3018": {
  "f": [
   3018
  ]
 },
 "item:morceau-etoile:flag:1294": {
  "f": [
   1294
  ]
 },
 "item:morceau-etoile:flag:3017": {
  "f": [
   3017
  ]
 },
 "item:ecaillecoeur:flag:1297": {
  "f": [
   1297
  ]
 },
 "item:tesson-jaune:flag:2919": {
  "f": [
   2919
  ]
 },
 "item:tesson-vert:flag:1472": {
  "f": [
   1472
  ]
 },
 "item:rappel-max:flag:1355": {
  "f": [
   1355
  ]
 },
 "item:pierre-eclat:flag:1356": {
  "f": [
   1356
  ]
 },
 "item:soin-ball:flag:1357": {
  "f": [
   1357
  ]
 },
 "item:calcium:flag:2998": {
  "f": [
   2998
  ]
 },
 "item:pp-max:flag:3000": {
  "f": [
   3000
  ]
 },
 "item:miroir-sacre:guide:8a46da3c1d83": {
  "i": [
   638
  ],
  "f": [
   1028
  ]
 },
 "item:gros-champi:flag:2997": {
  "f": [
   2997
  ]
 },
 "item:petit-champi:flag:2999": {
  "f": [
   2999
  ]
 },
 "item:absolite-z:flag:12552": {
  "f": [
   12552
  ]
 },
 "item:baggaidite:guide:0f64f6e26691": {
  "i": [
   699
  ]
 },
 "item:diancite:guide:c5e52429c2d4": {
  "f": [
   12705
  ]
 },
 "item:drattakite:guide:4c2f3b4adede": {
  "f": [
   12747
  ]
 },
 "item:eokite:guide:4c2f3b4adede": {
  "f": [
   12657
  ]
 },
 "item:lucarite-z:guide:4c2f3b4adede": {
  "f": [
   12656
  ]
 },
 "item:mega-gemme-g-de-mackogneur:guide:af81c236ef94": {
  "f": [
   12658
  ]
 },
 "item:croc-dragon:flag:1305": {
  "f": [
   1305
  ]
 },
 "item:joyau-normal:flag:2929": {
  "f": [
   2929
  ]
 },
 "item:guerison:flag:1308": {
  "f": [
   1308
  ]
 },
 "item:guerison:flag:1312": {
  "f": [
   1312
  ]
 },
 "item:guerison:flag:2924": {
  "f": [
   2924
  ]
 },
 "item:max-elixir:flag:1313": {
  "f": [
   1313
  ]
 },
 "item:max-elixir:flag:2927": {
  "f": [
   2927
  ]
 },
 "item:rappel-max:flag:1315": {
  "f": [
   1315
  ]
 },
 "item:rappel-max:flag:2925": {
  "f": [
   2925
  ]
 },
 "item:ecaille-draco:flag:1422": {
  "f": [
   1422
  ]
 },
 "item:pierre-nuit:flag:2922": {
  "f": [
   2922
  ]
 },
 "item:hyper-ball:flag:1310": {
  "f": [
   1310
  ]
 },
 "item:hyper-ball:flag:1306": {
  "f": [
   1306
  ]
 },
 "item:fer:flag:2923": {
  "f": [
   2923
  ]
 },
 "item:pp-max:flag:1307": {
  "f": [
   1307
  ]
 },
 "item:pp-plus:flag:1191": {
  "f": [
   1191
  ]
 },
 "item:super-bonbon:flag:1314": {
  "f": [
   1314
  ]
 },
 "item:super-bonbon:flag:2928": {
  "f": [
   2928
  ]
 },
 "item:masque-turquoise:guide:b288144b004e": {
  "f": [
   12779
  ]
 },
 "item:morceau-etoile:flag:1118": {
  "f": [
   1118
  ]
 },
 "item:corde-sortie:flag:1309": {
  "f": [
   1309
  ]
 },
 "item:max-repousse:flag:1311": {
  "f": [
   1311
  ]
 },
 "item:tesson-rouge:flag:2926": {
  "f": [
   2926
  ]
 },
 "item:potion-max:flag:1352": {
  "f": [
   1352
  ]
 },
 "item:hyper-ball:flag:3001": {
  "f": [
   3001
  ]
 },
 "item:pv-plus:flag:3002": {
  "f": [
   3002
  ]
 },
 "item:zeraorite:guide:f0ebeb439de3": {
  "f": [
   12699
  ]
 },
 "item:joyau-combat:flag:2865": {
  "f": [
   2865
  ]
 },
 "item:joyau-insecte:flag:2866": {
  "f": [
   2866
  ]
 },
 "item:max-elixir:flag:2863": {
  "f": [
   2863
  ]
 },
 "item:rappel-max:flag:1366": {
  "f": [
   1366
  ]
 },
 "item:total-soin:flag:1367": {
  "f": [
   1367
  ]
 },
 "item:pierre-soleil:flag:1363": {
  "f": [
   1363
  ]
 },
 "item:filet-ball:flag:1359": {
  "f": [
   1359
  ]
 },
 "item:hyper-ball:flag:2864": {
  "f": [
   2864
  ]
 },
 "item:hyper-ball:flag:2870": {
  "f": [
   2870
  ]
 },
 "item:pp-max:flag:1358": {
  "f": [
   1358
  ]
 },
 "item:proteine:flag:1370": {
  "f": [
   1370
  ]
 },
 "item:pv-plus:flag:1369": {
  "f": [
   1369
  ]
 },
 "item:super-bonbon:flag:2868": {
  "f": [
   2868
  ]
 },
 "item:champi-suave:flag:2867": {
  "f": [
   2867
  ]
 },
 "item:pepite:flag:1368": {
  "f": [
   1368
  ]
 },
 "item:max-repousse:flag:1360": {
  "f": [
   1360
  ]
 },
 "item:tesson-vert:flag:2869": {
  "f": [
   2869
  ]
 },
 "item:guerison:flag:1376": {
  "f": [
   1376
  ]
 },
 "item:hyper-ball:flag:2953": {
  "f": [
   2953
  ]
 },
 "item:super-bonbon:flag:1380": {
  "f": [
   1380
  ]
 },
 "item:super-bonbon:flag:2952": {
  "f": [
   2952
  ]
 },
 "item:pepite:flag:3030": {
  "f": [
   3030
  ]
 },
 "item:rappel-max:flag:1383": {
  "f": [
   1383
  ]
 },
 "item:rappel-max:flag:2955": {
  "f": [
   2955
  ]
 },
 "item:protecteur:flag:1382": {
  "f": [
   1382
  ]
 },
 "item:hyper-ball:flag:2956": {
  "f": [
   2956
  ]
 },
 "item:carbone:flag:2954": {
  "f": [
   2954
  ]
 },
 "item:corde-sortie:flag:1381": {
  "f": [
   1381
  ]
 },
 "item:max-repousse:flag:1385": {
  "f": [
   1385
  ]
 },
 "item:mewtwoite-x:guide:7cca8b08497e": {
  "f": [
   12661
  ]
 },
 "item:mewtwoite-y:guide:7cca8b08497e": {
  "f": [
   12662
  ]
 },
 "item:guerison:flag:3029": {
  "f": [
   3029
  ]
 },
 "item:max-elixir:flag:1394": {
  "f": [
   1394
  ]
 },
 "item:ameliorator:flag:1390": {
  "f": [
   1390
  ]
 },
 "item:chrono-ball:flag:1389": {
  "f": [
   1389
  ]
 },
 "item:pp-plus:flag:2820": {
  "f": [
   2820
  ]
 },
 "item:gracidee:guide:f38097a76884": {
  "i": [
   466
  ]
 },
 "item:tesson-jaune:flag:1388": {
  "f": [
   1388
  ]
 },
 "item:joyau-psy:flag:2862": {
  "f": [
   2862
  ]
 },
 "item:pierre-aube:flag:1399": {
  "f": [
   1399
  ]
 },
 "item:pierre-lune:flag:1393": {
  "f": [
   1393
  ]
 },
 "item:tissu-fauche:flag:1396": {
  "f": [
   1396
  ]
 },
 "item:hyper-ball:flag:1392": {
  "f": [
   1392
  ]
 },
 "item:fer:flag:1398": {
  "f": [
   1398
  ]
 },
 "item:pp-plus:flag:2861": {
  "f": [
   2861
  ]
 },
 "item:pv-plus:flag:1397": {
  "f": [
   1397
  ]
 },
 "item:rappel-max:flag:2950": {
  "f": [
   2950
  ]
 },
 "item:total-soin:flag:1400": {
  "f": [
   1400
  ]
 },
 "item:bis-ball:flag:1405": {
  "f": [
   1405
  ]
 },
 "item:calcium:flag:1402": {
  "f": [
   1402
  ]
 },
 "item:carbone:flag:1403": {
  "f": [
   1403
  ]
 },
 "item:pp-max:flag:2951": {
  "f": [
   2951
  ]
 },
 "item:guerison:flag:1407": {
  "f": [
   1407
  ]
 },
 "item:bel-ecaille:flag:1408": {
  "f": [
   1408
  ]
 },
 "item:hyper-ball:flag:2948": {
  "f": [
   2948
  ]
 },
 "item:proteine:flag:2949": {
  "f": [
   2949
  ]
 },
 "item:scuba-ball:flag:1411": {
  "f": [
   1411
  ]
 },
 "item:perle-triple:flag:1412": {
  "f": [
   1412
  ]
 },
 "item:co-trefonds:flag:3027": {
  "f": [
   3027
  ]
 },
 "item:sel-trefonds:flag:3026": {
  "f": [
   3026
  ]
 },
 "item:tesson-bleu:flag:1410": {
  "f": [
   1410
  ]
 },
 "item:tesson-bleu:flag:3025": {
  "f": [
   3025
  ]
 },
 "item:bel-ecaille:flag:3008": {
  "f": [
   3008
  ]
 },
 "item:fer:flag:1413": {
  "f": [
   1413
  ]
 },
 "item:pp-max:flag:1417": {
  "f": [
   1417
  ]
 },
 "item:pp-max:flag:3006": {
  "f": [
   3006
  ]
 },
 "item:super-bonbon:flag:3007": {
  "f": [
   3007
  ]
 },
 "item:morceau-etoile:flag:1414": {
  "f": [
   1414
  ]
 },
 "item:perle:flag:3011": {
  "f": [
   3011
  ]
 },
 "item:perle-triple:flag:3010": {
  "f": [
   3010
  ]
 },
 "item:ecaillecoeur:flag:3009": {
  "f": [
   3009
  ]
 },
 "item:cd-douteux:flag:1477": {
  "f": [
   1477
  ]
 },
 "item:module-aqua:guide:eb2f4acdf1ab": {
  "i": [
   116
  ]
 },
 "item:module-choc:guide:eb2f4acdf1ab": {
  "i": [
   117
  ]
 },
 "item:module-cryo:guide:eb2f4acdf1ab": {
  "i": [
   119
  ]
 },
 "item:module-pyro:guide:eb2f4acdf1ab": {
  "i": [
   118
  ]
 },
 "item:bouton-fuite:flag:1348": {
  "f": [
   1348
  ]
 },
 "item:pierrallegee:flag:1340": {
  "f": [
   1340
  ]
 },
 "item:guerison:flag:1343": {
  "f": [
   1343
  ]
 },
 "item:guerison:flag:2886": {
  "f": [
   2886
  ]
 },
 "item:pierre-nuit:flag:1341": {
  "f": [
   1341
  ]
 },
 "item:hyper-ball:flag:2889": {
  "f": [
   2889
  ]
 },
 "item:sombre-ball:flag:1349": {
  "f": [
   1349
  ]
 },
 "item:super-bonbon:flag:2888": {
  "f": [
   2888
  ]
 },
 "item:maxi-pepite:flag:1344": {
  "f": [
   1344
  ]
 },
 "item:os-rare:flag:1347": {
  "f": [
   1347
  ]
 },
 "item:os-rare:flag:2890": {
  "f": [
   2890
  ]
 },
 "item:tesson-jaune:flag:2887": {
  "f": [
   2887
  ]
 },
 "item:tesson-rouge:flag:1350": {
  "f": [
   1350
  ]
 },
 "item:joyau-acier:flag:2940": {
  "f": [
   2940
  ]
 },
 "item:rappel-max:flag:1421": {
  "f": [
   1421
  ]
 },
 "item:total-soin:flag:2938": {
  "f": [
   2938
  ]
 },
 "item:peau-metal:flag:1420": {
  "f": [
   1420
  ]
 },
 "item:pierre-eau:flag:2939": {
  "f": [
   2939
  ]
 },
 "item:fer:flag:2942": {
  "f": [
   2942
  ]
 },
 "item:pv-plus:flag:1175": {
  "f": [
   1175
  ]
 },
 "item:maxi-pepite:flag:2941": {
  "f": [
   2941
  ]
 },
 "item:os-rare:flag:1183": {
  "f": [
   1183
  ]
 },
 "item:pepite:flag:1419": {
  "f": [
   1419
  ]
 },
 "item:tesson-bleu:flag:2937": {
  "f": [
   2937
  ]
 },
 "item:tesson-rouge:flag:1187": {
  "f": [
   1187
  ]
 },
 "item:tesson-vert:flag:1185": {
  "f": [
   1185
  ]
 },
 "item:crabominablite:guide:ea1c5eaaae04": {
  "i": [
   724
  ],
  "v": [
   20572,
   1
  ]
 },
 "item:max-elixir:flag:1339": {
  "f": [
   1339
  ]
 },
 "item:pp-plus:flag:1323": {
  "f": [
   1323
  ]
 },
 "item:faiblo-ball:flag:1322": {
  "f": [
   1322
  ]
 },
 "item:super-bonbon:flag:2980": {
  "f": [
   2980
  ]
 },
 "item:grande-perle:flag:1321": {
  "f": [
   1321
  ]
 },
 "item:max-repousse:flag:2979": {
  "f": [
   2979
  ]
 },
 "item:total-soin:flag:1328": {
  "f": [
   1328
  ]
 },
 "item:pierre-aube:flag:2981": {
  "f": [
   2981
  ]
 },
 "item:super-bonbon:flag:1324": {
  "f": [
   1324
  ]
 },
 "item:gros-champi:flag:2982": {
  "f": [
   2982
  ]
 },
 "item:petit-champi:flag:2983": {
  "f": [
   2983
  ]
 },
 "item:ecaillecoeur:flag:1327": {
  "f": [
   1327
  ]
 },
 "item:tesson-vert:flag:1326": {
  "f": [
   1326
  ]
 },
 "item:glaceternel:flag:1338": {
  "f": [
   1338
  ]
 },
 "item:elixir:flag:1332": {
  "f": [
   1332
  ]
 },
 "item:rappel-max:flag:1331": {
  "f": [
   1331
  ]
 },
 "item:pierre-eclat:flag:1335": {
  "f": [
   1335
  ]
 },
 "item:hyper-ball:flag:1336": {
  "f": [
   1336
  ]
 },
 "item:carbone:flag:1329": {
  "f": [
   1329
  ]
 },
 "item:pp-max:flag:1334": {
  "f": [
   1334
  ]
 },
 "item:proteine:flag:1333": {
  "f": [
   1333
  ]
 },
 "item:globe-adamant:guide:84964c62ab30": {
  "f": [
   12774
  ]
 },
 "item:globe-perle:guide:84964c62ab30": {
  "f": [
   12775
  ]
 },
 "item:orbe-adamant:flag:1280": {
  "f": [
   1280
  ]
 },
 "item:orbe-perle:flag:1481": {
  "f": [
   1481
  ]
 },
 "item:orbe-platine:flag:1480": {
  "f": [
   1480
  ]
 },
 "item:morceau-comete:flag:1337": {
  "f": [
   1337
  ]
 },
 "item:morceau-comete:flag:2892": {
  "f": [
   2892
  ]
 },
 "item:tesson-rouge:flag:2891": {
  "f": [
   2891
  ]
 },
 "item:potion-max:flag:1372": {
  "f": [
   1372
  ]
 },
 "item:super-bonbon:flag:1386": {
  "f": [
   1386
  ]
 },
 "item:floettite:guide:56e6257b8c25": {
  "i": [
   706
  ],
  "f": [
   16353
  ]
 },
 "item:argent-aile:guide:597d6f6bf174": {
  "i": [
   482
  ],
  "v": [
   20888,
   1
  ]
 },
 "item:glas-transparent:guide:597d6f6bf174": {
  "i": [
   474
  ],
  "v": [
   20888,
   1
  ]
 },
 "item:masque-de-la-pierre:guide:75d17ff4ba7d": {
  "f": [
   16378
  ]
 },
 "item:masque-du-puits:guide:d93cf3e8fd2e": {
  "f": [
   16380
  ]
 },
 "item:masque-du-fourneau:guide:36551951f74f": {
  "f": [
   16382
  ]
 },
 "item:zygardite:guide:df54cf548a70": {
  "f": [
   16373
  ]
 },
 "item:glaivodite:guide:cf49d136a644": {
  "f": [
   12545
  ]
 },
 "item:mega-gemme-de-terapagos:guide:c0fc15de04b4": {
  "f": [
   12781
  ]
 },
 "item:tyranocivite:flag:12542": {
  "f": [
   12542
  ]
 },
 "item:vieille-carte:guide:5dd0e84e9b7d": {
  "i": [
   1004
  ]
 },
 "tm:CT27": {
  "t": [
   354
  ]
 },
 "tm:CT53": {
  "t": [
   380
  ]
 },
 "tm:CT83": {
  "t": [
   410
  ]
 },
 "tm:CT46": {
  "t": [
   373
  ]
 },
 "tm:CT09": {
  "t": [
   336
  ]
 },
 "tm:CS01": {
  "t": [
   420
  ]
 },
 "tm:CT41": {
  "t": [
   368
  ]
 },
 "tm:CS04": {
  "t": [
   423
  ]
 },
 "tm:CT28": {
  "t": [
   355
  ]
 },
 "tm:CT39": {
  "t": [
   366
  ]
 },
 "tm:CS02": {
  "t": [
   421
  ]
 },
 "tm:CT66": {
  "t": [
   393
  ]
 },
 "tm:CT95": {
  "t": [
   620
  ]
 },
 "tm:CT56": {
  "t": [
   383
  ]
 },
 "tm:CS03": {
  "t": [
   422
  ]
 },
 "tm:CT80": {
  "t": [
   407
  ]
 },
 "tm:CT81": {
  "t": [
   408
  ]
 },
 "tm:CT61": {
  "t": [
   388
  ]
 },
 "tm:CT65": {
  "t": [
   392
  ]
 },
 "tm:CT30": {
  "t": [
   357
  ]
 },
 "tm:CT54": {
  "t": [
   381
  ]
 },
 "tm:CT69": {
  "t": [
   396
  ]
 },
 "tm:CS06": {
  "t": [
   425
  ]
 },
 "tm:CT06": {
  "t": [
   333
  ]
 },
 "tm:CT29": {
  "t": [
   356
  ]
 },
 "tm:CT55": {
  "t": [
   382
  ]
 },
 "tm:CT03": {
  "t": [
   330
  ]
 },
 "tm:CT13": {
  "t": [
   340
  ]
 },
 "tm:CT05": {
  "t": [
   332
  ]
 },
 "tm:CT12": {
  "t": [
   339
  ]
 },
 "tm:CT35": {
  "t": [
   362
  ]
 },
 "tm:CT92": {
  "t": [
   419
  ]
 },
 "tm:CT01": {
  "t": [
   328
  ]
 },
 "tm:CT24": {
  "t": [
   351
  ]
 },
 "tm:CT93": {
  "t": [
   618
  ]
 },
 "tm:CS05": {
  "t": [
   424
  ]
 },
 "tm:CT26": {
  "t": [
   353
  ]
 },
 "tm:CT22": {
  "t": [
   349
  ]
 },
 "tm:CT86": {
  "t": [
   413
  ]
 },
 "tm:CT47": {
  "t": [
   374
  ]
 },
 "tm:CT52": {
  "t": [
   379
  ]
 },
 "tm:CT85": {
  "t": [
   412
  ]
 },
 "tm:CT19": {
  "t": [
   346
  ]
 },
 "tm:CT71": {
  "t": [
   398
  ]
 },
 "tm:CT90": {
  "t": [
   417
  ]
 },
 "tm:CT91": {
  "t": [
   418
  ]
 },
 "tm:CT36": {
  "t": [
   363
  ]
 },
 "tm:CT84": {
  "t": [
   411
  ]
 },
 "tm:CT02": {
  "t": [
   329
  ]
 },
 "tm:CT101": {
  "t": [
   1029
  ]
 },
 "tm:CT111": {
  "t": [
   1039
  ],
  "f": [
   14591
  ]
 },
 "tm:CT119": {
  "t": [
   1047
  ]
 },
 "tm:CT97": {
  "t": [
   1025
  ]
 },
 "tm:CT94": {
  "t": [
   619
  ]
 },
 "tm:CT107": {
  "t": [
   1035
  ]
 },
 "tm:CT99": {
  "t": [
   1027
  ],
  "f": [
   14585
  ]
 },
 "tm:CT18": {"t":[345]},
 "tm:CT103": {
  "t": [
   1031
  ],
  "f": [
   14600
  ]
 },
 "tm:CT110": {
  "t": [
   1038
  ]
 },
 "tm:CT117": {
  "t": [
   1045
  ],
  "f": [
   14438
  ]
 },
 "tm:CT104": {
  "t": [
   1032
  ]
 },
 "tm:CT114": {
  "t": [
   1042
  ],
  "f": [
   14422
  ]
 }
,
"tm:CT120":{"t": [1048]},
"tm:CT121":{"t": [1049]},
"tm:CT122":{"t": [1050]},
"tm:CT123":{"t": [1051]},
"tm:CT124":{"t": [1052]},
"tm:CT125":{"t": [1053]},
"tm:CT126":{"t": [1054]},
"tm:CT127":{"t": [1055]},
"tm:CT128":{"t": [1056]},
"tm:CT129":{"t": [1057]},
"tm:CT130":{"t": [1058]},
"tm:CT131":{"t": [1059]},
"tm:CT132":{"t": [1060]},
"tm:CT133":{"t": [1061]},
"tm:CT134":{"t": [1062]},
"tm:CT135":{"t": [1063]},
"tm:CT136":{"t": [1064]},
"tm:CT137":{"t": [1065]},
"tm:CT138":{"t": [1066]},
"tm:CT139":{"t": [1067]},
"tm:CT140":{"t": [1068]},
"tm:CT141":{"t": [1069]},
"tm:CT142":{"t": [1070]},
"tm:CT143":{"t": [1071]},
"tm:CT144":{"t": [1072]},
"tm:CT145":{"t": [1073]},
"tm:CT146":{"t": [1074]},
"tm:CT147":{"t": [1075]},
"tm:CT148":{"t": [1076]},
"tm:CT149":{"t": [1077]},
"tm:CT150":{"t": [1078]},
"tm:CT151":{"t": [1079]},
"tm:CT152":{"t": [1080]},
"tm:CT153":{"t": [1081]},
"tm:CT154":{"t": [1082]},
"tm:CT155":{"t": [1083]},
"tm:CT156":{"t": [1084]},
"tm:CT157":{"t": [1085]},
"tm:CT158":{"t": [1086]},
"tm:CT159":{"t": [1087]},
"tm:CT160":{"t": [1088]},
"tm:CT161":{"t": [1089]},
"tm:CT162":{"t": [1090]},
"tm:CT163":{"t": [1091]},
"tm:CT164":{"t": [1092]},
"tm:CT165":{"t": [1093]},
"tm:CT166":{"t": [1094]},
"tm:CT167":{"t": [1095]},
"tm:CT168":{"t": [1096]},
"tm:CT169":{"t": [1097]},
"tm:CT170":{"t": [1098]},
"tm:CT171":{"t": [1099]},
"tm:CT172":{"t": [1100]},
"tm:CT173":{"t": [1101]},
"tm:CT174":{"t": [1102]},
"tm:CT175":{"t": [1103]},
"tm:CT176":{"t": [1104]},
"tm:CT177":{"t": [1105]},
"tm:CT178":{"t": [1106]},
"tm:CT179":{"t": [1107]},
"tm:CT180":{"t": [1108]},
"tm:CT181":{"t": [1109]},
"tm:CT182":{"t": [1110]},
"tm:CT183":{"t": [1111]},
"tm:CT184":{"t": [1112],"f":[12468]},
"tm:CT185":{"t": [1113]},
"tm:CT186":{"t": [1114]},
"tm:CT187":{"t": [1115]},
"tm:CT188":{"t": [1116]},
"tm:CT189":{"t": [1117]},
"tm:CT190":{"t": [1118]},
"tm:CT191":{"t": [1119]},
"tm:CT192":{"t": [1120]},
"tm:CT193":{"t": [1121]},
"tm:CT194":{"t": [1122]},
"tm:CT04":{"t":[331]},
"tm:CT08":{"t":[335]},
"tm:CT15":{"t":[342]},
"tm:CT21":{"t":[348]},
"tm:CT68":{"t":[395]}
});
// v1.1.0 and v1.1.1. Live events can arrive before machine ownership.
// Each gift flag is set immediately after the give-item call, not on
// entering the map or winning a battle. Never infer shop purchases.
const liveMachineFlags=Object.freeze({
 // Standard rewards (scripts 1066/1078 and 824).
 "tm:CT54":0x01d5, "tm:CS06":0x019e,
 // Johto NPC rewards (scripts 1457, 1435, 1755, 1505, 1627, 1421).
 "tm:CT97":0x34ba, "tm:CT101":0x34c2, "tm:CT104":0x3537,
 "tm:CT107":0x3473, "tm:CT110":0x34da, "tm:CT119":0x34ab,
 // Unambiguous field pickups.
 "tm:CT153":12789, "tm:CT161":12788, "tm:CT170":12790, "tm:CT172":12791,
 "tm:CT173":12792, "tm:CT174":12793, "tm:CT175":12794, "tm:CT176":12795,
 "tm:CT177":12796, "tm:CT178":12797, "tm:CT179":12798, "tm:CT180":12799,
 "tm:CT181":12686, "tm:CT182":12689, "tm:CT183":12690, "tm:CT185":12692,
 "tm:CT186":12470, "tm:CT187":12471, "tm:CT188":12472, "tm:CT189":12473,
 "tm:CT190":12474, "tm:CT191":12475, "tm:CT192":12476, "tm:CT193":12477,
 "tm:CT194":12478
});
const cache=new WeakMap();
function evidence(decoded){
 let e=cache.get(decoded);
 if(!e){
  e={flags:new Set(decoded.itemEventFlags||[]),
     vars:decoded.itemEventVars||{},
     items:new Set([...(decoded.itemBagIds||[]),...(decoded.heldItemIds||[])]),
     // Full live-bag IDs only match a canonical permanent machine rule (r.t).
     // They never establish collection of ordinary consumables or unrelated items.
     tms:new Set([...(decoded.tmBagIds||[]),...(decoded.extraTmIds||[]),...(decoded.live===true&&Array.isArray(decoded.liveBagIds)?decoded.liveBagIds:[])])};
  cache.set(decoded,e);
 }
 return e;
}
function isCollected(decoded,key){
 if(!decoded||(decoded.itemReadRevision!==revision&&decoded.itemReadRevision!=='20261205-items1')||!Object.prototype.hasOwnProperty.call(rules,key))return false;
 const r=rules[key],e=evidence(decoded);
 return !!((decoded.live===true&&['bb2-110-layout-v1','bb2-111-layout-v1'].includes(decoded.liveLayout)&&Object.prototype.hasOwnProperty.call(liveMachineFlags,key)&&e.flags.has(liveMachineFlags[key]))||
  r.f?.some(id=>e.flags.has(id))||
  (r.v&&e.vars[r.v[0]]===r.v[1])||
  r.i?.some(id=>e.items.has(id))||
  r.t?.some(id=>e.tms.has(id)));
}
root.BB2ItemAuto={revision,isCollected,keys:Object.freeze(Object.keys(rules))};
})(typeof window==='undefined'?globalThis:window);
