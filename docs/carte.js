/* FR : onglet « Carte » — les Cartes de la Ville d'Unys et de Johto extraites du jeu ; chaque lieu ouvre sa fiche « Explorer la zone » (explore-zones.js).
   Positions dans l'image de 256 x 168 : villes et lieux = ronds et carrés du calque des routes du jeu, routes = rectangles et polygones. */
(() => {
'use strict';
const panel=document.getElementById('carte'),wild=document.getElementById('wild'),api=window.bb2ExploreProgress,base=window.BB2_EXPLORE_ZONES;
if(!panel||!wild||!api?.open||!base)return;
const EN=BB2_I18N.usesEnglishData;
const T=s=>BB2_I18N.mapText(s);
// Libellé du lien « Carte » de l'en-tête.
if(EN){const b=document.querySelector('[data-tab="carte"]');if(b?.firstChild)b.firstChild.nodeValue=T('Carte');const p=document.querySelector('.site-links [data-page="profile"]');if(p)p.textContent=T('Profil');}

// « Carte » et « Profil » sont dans l'en-tête du site, à part du guide : la page ouverte y devient la page courante à la place de « Documentation ».
// Le Profil reste l'onglet caché [data-tab="profile"] de la barre ; son lien d'en-tête n'est pas un [data-tab] (bb2-ui-extras.js cherche le premier).
const link=document.querySelector('.site-links [data-tab="carte"]'),doc=document.querySelector('.site-links a[href$="docs/index.html"]');
const prof=document.querySelector('.site-links [data-page="profile"]'),profPanel=document.getElementById('profile');
const plain=e=>e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey;
const current=(a,on)=>{if(on)a?.setAttribute('aria-current','page');else a?.removeAttribute('aria-current');};
function head(){const on=!panel.hidden,p=!!profPanel&&!profPanel.hidden;link?.removeAttribute('aria-selected');current(link,on);current(prof,p);current(doc,!on&&!p);}
const show0=show;show=(...a)=>{show0(...a);head();};head();
link?.addEventListener('click',e=>{if(plain(e)){e.preventDefault();scrollTo(0,0);}});
prof?.addEventListener('click',e=>{if(!plain(e))return;e.preventDefault();document.querySelector('.tabs [data-tab="profile"]')?.click();scrollTo(0,0);});
// « Documentation » sur sa propre page : premier onglet du guide, sans recharger la page.
doc?.addEventListener('click',e=>{if(!plain(e))return;e.preventDefault();document.querySelector('.tabs [data-tab="wild"]')?.click();scrollTo(0,0);});

let mounted=false;
function mountMap(){
 if(mounted)return;
 const data=EN&&window.BB2_EN?.zones?.length===base.length?window.BB2_EN.zones:base;
 // The encounter module moves the same route nodes into #wl-zones.
 const routes=[...wild.querySelectorAll(':scope > .route, #wl-zones .route')];
if(routes.length!==base.length)return;
 mounted=true;
const index=new Map(base.map((d,i)=>[d.id,i]));
const PLACES=[{"id":"aspertia-city","fr":"Pavonnay","en":"Aspertia City","t":"ville","f":[{"c":[13.5,153.6,6]}],"z":["pavonnay-1"],"d":"M11 159v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h2v-1h2v1h2v1h1v1h1v1h1v6h-1v1h-1v1h-1v1z","di":"M16 151h1v4h-1v1h-4v-1h-1v-4h1v-1h4z","v":["route-19"]},{"id":"floccesy-town","fr":"Amaillide","en":"Floccesy Town","t":"ville","f":[{"c":[32.4,127.6,6]}],"z":[],"d":"M30 133v-1h-1v-1h-1v-1h-1v-1h-2v-2h1v-1h1v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1z","di":"M31 124h4v1h1v4h-1v1h-4v-1h-1v-4h1z","v":["floccesy-ranch","route-19","route-20"]},{"id":"virbank-city","fr":"Ondes-sur-Mer","en":"Virbank City","t":"ville","f":[{"c":[68.5,127.6,6]}],"z":["ondes-sur-mer-1"],"d":"M64 130h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1z","di":"M67 130v-1h-1v-4h1v-1h4v1h1v4h-1v1z","v":["route-20"]},{"id":"castelia-city","fr":"Volucité","en":"Castelia City","t":"ville","f":[{"c":[131.5,130.6,6]}],"z":["parc-de-volucite-1"],"d":"M125 130h-1v-2h1zM127 125h2v-1h2v-1h2v1h2v1h1v1h1v1h1v1h1v2h-1v3h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1v-6h1z","di":"M134 128h1v4h-1v1h-4v-1h-1v-4h1v-1h4z","v":["route-4"]},{"id":"nimbasa-city","fr":"Méanville","en":"Nimbasa City","t":"ville","f":[{"c":[131.5,91.6,6]}],"z":[],"d":"M137 94v1h-1v1h-1v1h-2v2h-2v-2h-2v-1h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2z","di":"M134 88v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","v":["join-avenue","route-5","route-16"]},{"id":"driftveil-city","fr":"Port Yoneuve","en":"Driftveil City","t":"ville","f":[{"c":[73.3,91.5,6]}],"z":[],"d":"M68 88h-1v-1h1v-1h3v-2h2v1h4v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1z","di":"M77 93h-1v1h-4v-1h-1v-4h1v-1h4v1h1z","v":["clay-tunnel","route-6","driftveil-drawbridge"]},{"id":"mistralton-city","fr":"Parsemille","en":"Mistralton City","t":"ville","f":[{"c":[39.8,67.6,6]}],"z":[],"d":"M37 73v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h6v1h2v1h1v7h1v1h-1v1h-3v1z","di":"M37 65h1v-1h4v1h1v4h-1v1h-4v-1h-1z","v":["route-6","route-7"]},{"id":"icirrus-city","fr":"Flocombe","en":"Icirrus City","t":"ville","f":[{"c":[73.4,43.7,6]}],"z":["flocombe-1"],"d":"M77 37v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-4v-2h1v-6h1v-1h1v-1h1v-1z","di":"M76 40v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","v":["twist-mountain","route-7","route-8"]},{"id":"opelucid-city","fr":"Janusia","en":"Opelucid City","t":"ville","f":[{"c":[131.5,43.6,6]}],"z":[],"d":"M129 49v-1h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h2v-1h2v1h2v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1z","di":"M129 41h1v-1h4v1h1v4h-1v1h-4v-1h-1z","v":["route-9","route-10","route-11"]},{"id":"lacunosa-town","fr":"Entrelasque","en":"Lacunosa Town","t":"ville","f":[{"c":[189.6,43.7,6]}],"z":[],"d":"M196 46h1v1h-1v1h-3v1h-6v-1h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1z","di":"M187 41h1v-1h4v1h1v4h-1v1h-4v-1h-1z","v":["route-12","route-13"]},{"id":"undella-town","fr":"Vaguelone","en":"Undella Town","t":"ville","f":[{"c":[222.9,67.4,6]}],"z":["vaguelone-1"],"d":"M227 61v1h2v2h1v6h-1v1h-1v1h-1v1h-6v-1h-3v1h-1v-3h1v-2h-3v-2h3v-2h-1v-2h1v-1h1v1h2v-1z","di":"M226 64v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","v":["reversal-mountain","route-13","route-14","undella-bay"]},{"id":"humilau-city","fr":"Papeloa","en":"Humilau City","t":"ville","f":[{"c":[234.5,36.6,6]}],"z":["papeloa-1"],"d":"M236 42v2h-2v-2h-2v-1h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1z","di":"M233 33h4v1h1v4h-1v1h-4v-1h-1v-4h1z","v":["route-21","route-22","undella-bay"]},{"id":"lentimas-town","fr":"Arpentières","en":"Lentimas Town","t":"ville","f":[{"c":[186.5,67.6,6]}],"z":[],"d":"M184 73v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1z","di":"M185 70v-1h-1v-4h1v-1h4v1h1v4h-1v1z","v":["reversal-mountain"]},{"id":"nacrene-city","fr":"Maillard","en":"Nacrene City","t":"ville","f":[{"c":[202.5,118.6,6]}],"z":[],"d":"M206 112v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1zM196 122h1v1h-1z","di":"M206 120h-1v1h-4v-1h-1v-4h1v-1h4v1h1z","v":["pinwheel-forest","route-3"]},{"id":"striaton-city","fr":"Ogoesse","en":"Striaton City","t":"ville","f":[{"c":[227.5,118.6,6]}],"z":["ogoesse-1"],"d":"M222 117v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v2h-1v1h-1v-1h-1v-1h-3v-1h-1v-1h-1v-1h-1v-2h-2v-2z","di":"M230 115v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","v":["route-2","route-3"]},{"id":"accumula-town","fr":"Arabelle","en":"Accumula Town","t":"ville","f":[{"c":[231.5,138.6,6]}],"z":[],"d":"M233 144v2h-2v-2h-2v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h1v-1h3v1h2v1h1v1h1v1h1v6h-1v1h-1v1h-1v1z","di":"M230 135h4v1h1v4h-1v1h-4v-1h-1v-4h1z","v":["route-1","route-2"]},{"id":"nuvema-town","fr":"Renouet","en":"Nuvema Town","t":"ville","f":[{"c":[231.5,158.6,6]}],"z":[],"d":"M229 163h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h2v-1h2v1h2v1h1v1h1v1h1v6h-1v1h-1v1h-1v1h-6z","di":"M229 156h1v-1h4v1h1v4h-1v1h-4v-1h-1z","v":["route-1","route-17"]},{"id":"black-city","fr":"Ville Noire / Forêt Blanche","en":"Black City / White Forest","t":"ville","f":[{"c":[189.7,91.5,6]}],"z":[],"d":"M187 96h-1v-1h-1v-1h-1v-2h-2v-2h2v-2h1v-1h1v-1h1v-1h6v1h2v1h1v7h-1v1h-1v1h-1v1h-6z","di":"M192 88v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","v":["route-14","route-15"]},{"id":"floccesy-ranch","fr":"Ranch d'Amaillide","en":"Floccesy Ranch","t":"lieu","f":[{"s":[40.5,118.5,3]}],"z":["ranch-d-amaillide-1"],"d":"M44 115v6h-6v-6z"},{"id":"virbank-complex","fr":"Z.I. d'Ondes-sur-Mer","en":"Virbank Complex","t":"lieu","f":[{"s":[63.5,138.5,3]}],"z":["z-i-d-ondes-sur-mer-exterieur-1","z-i-d-ondes-sur-mer-interieur-1"],"d":"M67 135v6h-6v-6z"},{"id":"castelia-sewers","fr":"Égouts de Volucité","en":"Castelia Sewers","t":"lieu","f":[{"s":[155.5,143.5,3]}],"z":["egouts-de-volucite-1"],"d":"M153 140h6v6h-6z"},{"id":"relic-passage","fr":"Chemin Enfoui","en":"Relic Passage","t":"lieu","f":[{"s":[104.5,118.5,3]}],"z":["chemin-enfoui-1","chemin-enfoui-2"],"d":"M102 115h6v6h-6z"},{"id":"relic-castle","fr":"Château Enfoui","en":"Relic Castle","t":"lieu","f":[{"s":[114.5,104.5,3]}],"z":["chateau-enfoui-entree-depuis-le-desert-delassant-1","chateau-enfoui-profondeurs-depuis-le-chemin-enfoui-1","chateau-enfoui-salles-les-plus-profondes-1"],"d":"M112 101h6v6h-6z"},{"id":"lostlorn-forest","fr":"Bois des Illusions","en":"Lostlorn Forest","t":"lieu","f":[{"s":[145.5,84.5,3]}],"z":["bois-des-illusions-1"],"d":"M149 81v6h-6v-6z"},{"id":"chargestone-cave","fr":"Grotte Électrolithe","en":"Chargestone Cave","t":"lieu","f":[{"s":[41.5,80.5,3]}],"z":["grotte-electrolithe-1f-1","grotte-electrolithe-b1f-1"],"d":"M39 77h6v6h-6z"},{"id":"mistralton-cave","fr":"Grotte Parsemille","en":"Mistralton Cave","t":"lieu","f":[{"s":[63.5,71.5,3]}],"z":["grotte-parsemille-1f-1","grotte-parsemille-2f-1","espace-guide-1"],"d":"M61 68h6v6h-6z"},{"id":"celestial-tower","fr":"Tour des Cieux","en":"Celestial Tower","t":"lieu","f":[{"s":[53.5,50.5,3]}],"z":["tour-des-cieux-2f-1","tour-des-cieux-3f-1","tour-des-cieux-4f-1","tour-des-cieux-5f-1"],"d":"M51 47h6v6h-6z"},{"id":"reversal-mountain","fr":"Mont Renenvers","en":"Reversal Mountain","t":"lieu","f":[{"s":[205.5,67.5,3]},{"r":[192,66,220,70]},{"r":[192,66,220,70]},{"r":[192,66,220,70]},{"r":[192,66,220,70]},{"r":[192,66,220,70]},{"r":[192,66,220,70]}],"z":["mont-renenvers-exterieur-1","mont-renenvers-interieur-1"],"d":"M209 64v2h6v2h-6v2h-6v-2h-9v-2h9v-2zM214 72h1v-1h2v2h-3z"},{"id":"strange-house","fr":"Manoir de l'Étrange","en":"Strange House","t":"lieu","f":[{"s":[197.5,59.5,3]}],"z":["manoir-de-l-etrange-1"],"d":"M201 56v6h-6v-6z"},{"id":"seaside-cave","fr":"Grotte Littorale","en":"Seaside Cave","t":"lieu","f":[{"s":[234.4,53.8,3]}],"z":["grotte-littorale-1f-1","grotte-littorale-b1f-1"],"d":"M238 56h-6v-6h6z"},{"id":"giant-chasm","fr":"Grotte Cyclopéenne","en":"Giant Chasm","t":"lieu","f":[{"s":[207.5,36.5,3]}],"z":["grotte-cyclopeenne-entree-1","grotte-cyclopeenne-grotte-1","grotte-cyclopeenne-foret-du-cratere-1"],"d":"M205 39v-6h6v6z"},{"id":"abundant-shrine","fr":"Autel Abondance","en":"Abundant Shrine","t":"lieu","f":[{"s":[196.5,77.5,3]}],"z":["autel-abondance-1"],"d":"M194 74h6v6h-6z"},{"id":"victory-road","fr":"Route Victoire","en":"Victory Road","t":"lieu","f":[{"c":[184,16,4]}],"z":["route-victoire-premiere-grotte-1","route-victoire-grotte-avec-eau-1","route-victoire-grotte-de-golemastoc-avec-eau-1","route-victoire-prairie-fleurie-1","route-victoire-exterieur-avec-eau-1","route-victoire-versant-des-combattants-1","route-victoire-grotte-des-dragons-1","route-victoire-derniere-grotte-matis-1"],"d":"M181 20v-1h-1v-2h-1v-3h1v-1h1v-1h6v1h1v2h1v2h-1v2h-1v1z","di":"M183 18v-1h-1v-2h1v-1h2v1h1v2h-1v1z","v":["route-23"]},{"id":"pinwheel-forest","fr":"Forêt d'Empoigne","en":"Pinwheel Forest","t":"lieu","f":[{"s":[193.5,125.5,3]}],"z":["foret-d-empoigne-interieur-de-la-foret-1","foret-d-empoigne-exterieur-de-la-foret-marais-des-combattants-1"],"d":"M191 122h5v1h1v5h-6z"},{"id":"wellspring-cave","fr":"Veine Souterraine","en":"Wellspring Cave","t":"lieu","f":[{"s":[214.5,110.5,3]}],"z":["veine-souterraine-1f-1","veine-souterraine-b1f-1"],"d":"M218 107v6h-6v-6z"},{"id":"dreamyard","fr":"Vestiges du Rêve","en":"Dreamyard","t":"lieu","f":[{"s":[238.5,118.5,3]}],"z":["vestiges-du-reve-exterieur-1","vestiges-du-reve-laboratoire-en-ruines-1"],"d":"M236 115h6v6h-6z"},{"id":"p2-laboratory","fr":"Labo P2","en":"P2 Laboratory","t":"lieu","f":[{"s":[213.5,151.5,3]}],"z":["labo-p2-1"],"d":"M211 148h6v6h-6z"},{"id":"twist-mountain","fr":"Mont Foré","en":"Twist Mountain","t":"lieu","f":[{"s":[71.5,55.5,3]},{"r":[70,47,74,52]},{"r":[70,47,74,52]},{"r":[70,47,74,52]},{"r":[70,47,74,52]},{"r":[70,47,74,52]},{"r":[70,47,74,52]}],"z":["mont-fore-1","salle-iceberg-1"],"d":"M69 52h6v6h-6zM67 48h1v1h-1z"},{"id":"clay-tunnel","fr":"Route Bardane","en":"Clay Tunnel","t":"lieu","f":[{"s":[71.5,77.5,3]},{"r":[70,60,74,87]},{"r":[70,60,74,87]},{"r":[70,60,74,87]},{"r":[70,60,74,87]},{"r":[70,60,74,87]},{"r":[70,60,74,87]}],"z":["route-bardane-1","route-bardane-2","ruines-enfouies-1","salle-pic-rocheux-1","salle-fer-1"],"d":"M73 83h-2v-2h2zM73 67h-2v-2h2zM75 74v6h-6v-6zM73 59v2h-2v-2zM73 68v2h-2v-2zM71 73v-2h2v2zM68 86v1h-1v-2h2v1zM73 64h-2v-2h2z"},{"id":"moor-of-icirrus","fr":"Tourbière Flocombe","en":"Moor of Icirrus","t":"lieu","f":[{"s":[87.5,36.5,3]}],"z":["tourbiere-flocombe-1"],"d":"M91 33v6h-6v-6z"},{"id":"dragonspiral-tower","fr":"Tour Dragospire","en":"Dragonspiral Tower","t":"lieu","f":[{"s":[65.5,31.5,3]}],"z":["tour-dragospire-1","tour-dragospire-2","tour-dragospire-3","tour-dragospire-4"],"d":"M63 34v-6h6v6z"},{"id":"pokémon-league","fr":"Ligue Pokémon","en":"Pokémon League","t":"lieu","f":[{"c":[170,15,6]}],"z":[],"d":"M173 20v1h-6v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v3h-1v1h-1v1h-1v1z","di":"M173 17h-1v1h-4v-1h-1v-4h1v-1h4v1h1z","v":["victory-road"]},{"id":"route-1","fr":"Route 1","en":"Route 1","t":"route","f":[{"r":[231,144,233,152]}],"z":["route-1-1"],"d":"M233 146v5h-2v-5z"},{"id":"route-2","fr":"Route 2","en":"Route 2","t":"route","f":[{"r":[229,124,232,132]}],"z":["route-2-1"],"d":"M232 131h-2v-2h-1v-3h1v-1h1v1h1z"},{"id":"route-3","fr":"Route 3","en":"Route 3","t":"route","f":[{"r":[209,117,222,121]}],"z":["route-3-1"],"d":"M220 117v2h-10v-2z"},{"id":"route-4","fr":"Route 4","en":"Route 4","t":"route","f":[{"r":[130,96,134,124]}],"z":["route-4-1"],"d":"M133 123h-2v-13h2z"},{"id":"route-5","fr":"Route 5","en":"Route 5","t":"route","f":[{"r":[115,89,126,94]}],"z":["route-5-1"],"d":"M124 92h-11v-1h-1v-3h1v1h1v1h10z"},{"id":"route-6","fr":"Route 6","en":"Route 6","t":"route","f":[{"p":[44,68,44,73,68,89,69,84]}],"z":["route-6-1"],"d":"M63 81v1h1v1h2v1h1v3h-1v-1h-2v-1h-1v-1h-2v-1h-1v-1h-1v-1h-2v-1h-1v-1h-2v-1h-1v-1h-1v-1h-2v-1h-1v-1h-2v-1h-1v-2h3v1h1v1h2v1h1v1h1v1h2v1h1v1h2v1h1v1h1v1z"},{"id":"route-7","fr":"Route 7","en":"Route 7","t":"route","f":[{"p":[45,64,44,60,68,45,70,48]}],"z":["route-7-1"],"d":"M61 53v1h-1v1h-2v1h-1v1h-2v1h-1v1h-1v1h-2v1h-1v1h-2v1h-1v1h-1v-1h-1v-2h2v-1h1v-1h2v-1h1v-1h2v-1h1v-1h2v-1h1v-1h1v-1h2v-1h1v-1h1v-1h2v-1h1v-1h2v3h-2v1h-1v1h-2v1z"},{"id":"route-8","fr":"Route 8","en":"Route 8","t":"route","f":[{"r":[80,41,94,47]}],"z":["route-8-1"],"d":"M81 44v-2h13v-1h1v-1h2v2h-1v1h-1v1z"},{"id":"route-9","fr":"Route 9","en":"Route 9","t":"route","f":[{"r":[113,41,127,47]}],"z":["route-9-1"],"d":"M113 44v-1h-1v-1h-2v-2h3v1h1v1h10v2z"},{"id":"route-10","fr":"Route 10","en":"Route 10","t":"route","f":[{"r":[130,24,151,27]},{"r":[130,24,133,37]},{"s":[154,26,3]}],"z":["route-10-1"],"d":"M157 29h-6v-2h-17v1h-1v8h-2v-10h1v-1h19v-2h6z"},{"id":"route-11","fr":"Route 11","en":"Route 11","t":"route","f":[{"r":[138,41,151,47]}],"z":["route-11-1"],"d":"M139 44v-2h11v-1h1v-1h3v2h-2v1h-1v1z"},{"id":"route-12","fr":"Route 12","en":"Route 12","t":"route","f":[{"r":[170,41,184,47]}],"z":["route-12-1"],"d":"M169 44v-1h-1v-1h-1v-2h2v1h1v1h12v2z"},{"id":"route-13","fr":"Route 13","en":"Route 13","t":"route","f":[{"p":[195,46,196,51,220,67,219,62]}],"z":["route-13-1"],"d":"M213 60h-2v-1h-1v-1h-1v-1h-2v-1h-1v-1h-2v-1h-1v-1h-1v-1h-2v-1h-1v-1h-2v-1h-1v-2h3v1h1v1h2v1h1v1h1v1h2v1h1v1h2v1h1v1h1v1h2v1h1v1h2v1h1v1h1v1h-1v1h-1v-1h-2v-1h-1z"},{"id":"route-14","fr":"Route 14","en":"Route 14","t":"route","f":[{"p":[194,85,194,90,220,73,220,69]}],"z":["route-14-1"],"d":"M200 82h1v-1h2v-1h1v-1h1v-1h2v-1h1v-1h2v-1h1v-1h1v-1h5v1h-2v1h-1v1h-2v1h-1v1h-1v1h-2v1h-1v1h-2v1h-1v1h-1v1h-2v1h-1v1h-2v1h-1v1h-1v-1h-1v-2h2v-1h1v-1h2z"},{"id":"route-15","fr":"Route 15","en":"Route 15","t":"route","f":[{"r":[169,89,184,94]}],"z":["route-15-1"],"d":"M169 88v1h1v1h12v2h-13v-1h-1v-1h-2v-2z"},{"id":"route-16","fr":"Route 16","en":"Route 16","t":"route","f":[{"r":[138,89,150,94]}],"z":["route-16-1"],"d":"M139 92v-2h11v-1h1v-1h2v2h-1v1h-1v1z"},{"id":"route-17","fr":"Chenal 17","en":"Route 17","t":"route","f":[{"r":[213,156,226,161]}],"z":["route-17-1"],"d":"M210 159v-2h14v2z"},{"id":"route-18","fr":"Route 18","en":"Route 18","t":"route","f":[{"r":[202,156,213,161]}],"z":["route-18-1"],"d":"M202 159v-2h8v2z"},{"id":"route-19","fr":"Route 19","en":"Route 19","t":"route","f":[{"r":[13,131,15,147]},{"p":[12,132,12,130,26,126,27,130]}],"z":["route-19-1"],"d":"M13 131h1v-1h3v-1h3v-1h3v-1h2v3h-3v1h-3v1h-3v1h-1v13h-2z"},{"id":"route-20","fr":"Route 20","en":"Route 20","t":"route","f":[{"r":[39,126,63,130]}],"z":["route-20-1","bois-du-serment-1"],"d":"M61 126v2h-21v-2z"},{"id":"route-21","fr":"Chenal 21","en":"Route 21","t":"route","f":[{"r":[233,40,237,51]}],"z":["route-21-1"],"d":"M236 44v6h-2v-6z"},{"id":"route-22","fr":"Route 22","en":"Route 22","t":"route","f":[{"r":[211,35,229,39]}],"z":["route-22-1"],"d":"M211 37v-2h16v2z"},{"id":"route-23","fr":"Route 23","en":"Route 23","t":"route","f":[{"r":[195,35,205,39]},{"r":[195,15,197,39]},{"r":[188,15,197,19]}],"z":["route-23-1"],"d":"M196 37v-1h-1v-18h-1v-1h-5v-2h7v1h1v18h1v1h7v2z"},{"id":"driftveil-drawbridge","fr":"Pont Yoneuve","en":"Driftveil Drawbridge","t":"route","f":[{"r":[80,88,114,94]}],"z":["pont-yoneuve-1"],"d":"M81 92v-2h13v-1h1v-1h17v2h-16v1h-1v1z"},{"id":"village-bridge","fr":"Pont du Hameau","en":"Village Bridge","t":"route","f":[{"r":[150,40,171,46]}],"z":["pont-du-hameau-1"],"d":"M167 40v2h-13v-2z"},{"id":"marvelous-bridge","fr":"Pont de l'Inconnu","en":"Marvelous Bridge","t":"route","f":[{"r":[149,88,170,94]}],"z":["pont-de-l-inconnu-1"],"d":"M166 88v2h-13v-2z"},{"id":"desert-resort","fr":"Désert Délassant","en":"Desert Resort","t":"route","f":[{"r":[119,101,129,108]}],"z":["desert-delassant-exterieur-1","desert-delassant-interieur-1"],"d":"M118 105v-2h8v2z"},{"id":"undella-bay","fr":"Baie Vaguelone","en":"Undella Bay","t":"route","f":[{"r":[238,36,252,70]},{"r":[233,57,252,70]}],"z":["baie-vaguelone-1"],"d":"M253 69h-1v1h-19v-1h-1v-1h-2v-2h4v1h1v1h15v-1h1v-27h-1v-1h-7v-1h-1v-3h2v1h1v1h7v1h1zM230 59h1v-1h1v-1h1v-1h3v2h-1v1h-1v1h-1v1h-1v1h-1v1h-1z"},{"id":"nature-preserve","fr":"Réserve Naturelle","en":"Nature Preserve","t":"hors","f":[],"z":["reserve-naturelle-1"]},{"id":"faraway-island","fr":"Île Lointaine","en":"Faraway Island","t":"hors","f":[],"z":["ile-lointaine-1"]},{"id":"flower-paradise","fr":"Paradis Fleuri","en":"Flower Paradise","t":"hors","f":[],"z":["paradis-fleuri-1"]},{"id":"anville-town","fr":"Rotombourg","en":"Anville Town","t":"lieu","f":[{"s":[6.5,30.5,3]}],"z":[],"d":"M10 27v6h-6v-6z"},{"id":"entralink","fr":"Heylink","en":"Entralink","t":"lieu","f":[{"s":[131.5,67.5,3]}],"z":[],"d":"M135 64v6h-6v-6z"},{"id":"poke-transfer-lab","fr":"Laboratoire Fret","en":"Poké Transfer Lab","t":"lieu","f":[{"s":[176.5,84.5,3]}],"z":[],"d":"M174 81h6v6h-6z"},{"id":"pwt","fr":"PWT","en":"PWT","t":"lieu","f":[{"c":[76.5,103.5,4]}],"z":[],"di":"M76 101h2v1h1v2h-1v1h-2v-1h-1v-2h1z","d":"M74 107v-1h-1v-6h1v-1h6v1h1v6h-1v1z","v":["driftveil-city"]},{"id":"pokestar-studios","fr":"Pokéwood","en":"Pokéstar Studios","t":"lieu","f":[{"c":[63.5,115.5,4]}],"z":[],"di":"M65 114h1v2h-1v1h-2v-1h-1v-2h1v-1h2z","d":"M68 118h-1v1h-6v-1h-1v-6h1v-1h6v1h1z","v":["virbank-city"]},{"id":"join-avenue","fr":"Galerie Concorde","en":"Join Avenue","t":"lieu","f":[{"c":[131.5,104.5,4]}],"z":[],"di":"M130 103h1v-1h2v1h1v2h-1v1h-2v-1h-1z","d":"M129 108v-1h-1v-2h-2v-2h2v-2h1v-1h2v-1h2v1h2v1h1v6h-1v1h-2v2h-2v-2z","v":["nimbasa-city","route-4","desert-resort"]},{"id":"cave-of-being","fr":"Caverne des Esprits","en":"Cave of Being","t":"lieu","f":[{"s":[40.5,138.5,3]}],"z":[],"d":"M38 135h6v6h-6z"},{"id":"liberty-garden","fr":"Île Liberté","en":"Liberty Garden","t":"lieu","f":[{"s":[73.5,145.5,3]}],"z":[],"d":"M71 142h6v6h-6z"}];
// Johto : même construction, à partir de la moitié droite des calques de BB2 (p.r = 'johto').
const PLACES_JOHTO=[{"id":"j-ecruteak-city","fr":"Rosalia","en":"Ecruteak City","t":"ville","r":"johto","f":[{"c":[101,59,6]}],"z":["rosalia-1"],"di":"M103 56v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","d":"M95 58v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-2v1h-2v-1h-2v-1h-1v-1h-1v-1h-1v-2h-1v-2z","v":["j-route-37","j-route-38","j-route-42"]},{"id":"j-mahogany-town","fr":"Acajou","en":"Mahogany Town","t":"ville","r":"johto","f":[{"c":[137,59,6]}],"z":[],"di":"M135 56h4v1h1v4h-1v1h-4v-1h-1v-4h1z","d":"M132 62h-1v-2h-1v-2h1v-2h1v-1h1v-1h1v-1h2v-1h2v1h2v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1z","v":["j-route-42","j-route-43","j-route-44"]},{"id":"j-blackthorn-city","fr":"Ébènelle","en":"Blackthorn City","t":"ville","r":"johto","f":[{"c":[173,59,6]}],"z":["ebenelle-1","antre-du-dragon-1"],"di":"M171 62v-1h-1v-4h1v-1h4v1h1v4h-1v1z","d":"M178 62v1h-1v1h-1v1h-2v1h-2v-1h-2v-1h-1v-1h-1v-1h-1v-2h-1v-2h1v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v6z","v":["j-route-44","j-route-45"]},{"id":"j-olivine-city","fr":"Oliville","en":"Olivine City","t":"ville","r":"johto","f":[{"c":[65,89,6]}],"z":["oliville-1"],"di":"M67 91v1h-4v-1h-1v-4h1v-1h4v1h1v4z","d":"M64 83v-1h2v1h2v1h1v1h1v1h1v6h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1z","v":["j-route-39"]},{"id":"j-violet-city","fr":"Mauville","en":"Violet City","t":"ville","r":"johto","f":[{"c":[119,89,6]}],"z":["mauville-1"],"di":"M122 91h-1v1h-4v-1h-1v-4h1v-1h4v1h1z","d":"M118 96v-1h-2v-1h-1v-1h-1v-1h-1v-2h-1v-2h1v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-2v1z","v":["j-route-31","j-route-32","j-route-36"]},{"id":"j-goldenrod-city","fr":"Doublonville","en":"Goldenrod City","t":"ville","r":"johto","f":[{"c":[92,114,6]}],"z":[],"di":"M94 111v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","d":"M93 108h2v1h1v1h1v1h1v6h-1v1h-1v1h-1v1h-2v1h-2v-1h-2v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1h2v-1h2z","v":["j-route-34","j-route-35"]},{"id":"j-cianwood-city","fr":"Irisia","en":"Cianwood City","t":"ville","r":"johto","f":[{"c":[38,119,6]}],"z":["irisia-1"],"di":"M40 116v1h1v4h-1v1h-4v-1h-1v-4h1v-1z","d":"M35 124h-1v-1h-1v-1h-1v-2h-1v-2h1v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v6h-1v1h-1v1h-1v1h-6z","v":["j-route-47"]},{"id":"j-cherrygrove-city","fr":"Ville Griotte","en":"Cherrygrove City","t":"ville","r":"johto","f":[{"c":[146,129,6]}],"z":[],"di":"M144 126h4v1h1v4h-1v1h-4v-1h-1v-4h1z","d":"M145 123v-1h2v1h2v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1v-6h1v-1h1v-1h1v-1z","v":["j-route-29","j-route-30"]},{"id":"j-new-bark-town","fr":"Bourg Geon","en":"New Bark Town","t":"ville","r":"johto","f":[{"c":[182,129,6]}],"z":[],"di":"M180 132v-1h-1v-4h1v-1h4v1h1v4h-1v1z","d":"M176 130h-1v-2h1v-2h1v-1h1v-1h1v-1h6v1h1v1h1v1h1v2h1v2h-1v2h-1v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-1z","v":["j-route-27","j-route-29"]},{"id":"j-azalea-town","fr":"Écorcia","en":"Azalea Town","t":"ville","r":"johto","f":[{"c":[101,149,6]}],"z":[],"di":"M104 151h-1v1h-4v-1h-1v-4h1v-1h4v1h1z","d":"M104 143v1h1v1h1v1h2v6h-2v1h-1v1h-1v1h-6v-1h-1v-1h-1v-1h-2v-6h2v-1h1v-1h1v-1z","v":["j-ilex-forest","j-slowpoke-well","j-route-34"]},{"id":"j-lake-of-rage","fr":"Lac Colère","en":"Lake of Rage","t":"lieu","r":"johto","f":[{"c":[137,24,4]}],"z":["lac-colere-1"],"di":"M138 23h1v2h-1v1h-2v-1h-1v-2h1v-1h2z","d":"M140 20v1h1v6h-1v1h-2v1h-2v-1h-2v-1h-1v-6h1v-1z","v":["j-route-43"]},{"id":"j-national-park","fr":"Parc Naturel","en":"National Park","t":"lieu","r":"johto","f":[{"c":[92,89,4]}],"z":["parc-naturel-1"],"di":"M93 87v1h1v2h-1v1h-2v-1h-1v-2h1v-1z","d":"M96 90v2h-1v1h-2v1h-2v-1h-2v-1h-1v-6h1v-1h6v1h1v2h1v2z","v":["j-route-35","j-route-36"]},{"id":"j-mt-silver","fr":"Mont Argenté","en":"Mt. Silver","t":"lieu","r":"johto","f":[{"c":[218,89,4]}],"z":["mont-argente-1","mont-argente-1f-1","mont-argente-contreforts-1","mont-argente-salle-a-1","mont-argente-salle-b-1","mont-argente-3f-1","mont-argente-versants-1","mont-argente-grotte-1"],"di":"M216 88h1v-1h2v1h1v2h-1v1h-2v-1h-1z","d":"M222 88h1v2h-1v2h-1v1h-6v-1h-1v-6h1v-1h6v1h1z","v":["j-route-28"]},{"id":"j-victory-road","fr":"Route Victoire","en":"Victory Road","t":"lieu","r":"johto","f":[{"c":[245,89,4]}],"z":["route-victoire-johto-1","route-victoire-johto-2"],"di":"M244 87h2v1h1v2h-1v1h-2v-1h-1v-2h1z","d":"M248 85v1h1v6h-1v1h-2v1h-2v-1h-2v-1h-1v-2h-1v-2h1v-2h1v-1z","v":["j-route-26","j-route-28"]},{"id":"j-indigo-plateau","fr":"Plateau Indigo","en":"Indigo Plateau","t":"lieu","r":"johto","f":[{"c":[245,69,4]}],"z":[],"di":"M246 68h1v2h-1v1h-2v-1h-1v-2h1v-1h2z","d":"M242 72h-1v-6h1v-1h6v1h1v6h-1v1h-6z","v":["j-victory-road"]},{"id":"j-safari-zone","fr":"Parc Safari","en":"Safari Zone","t":"lieu","r":"johto","f":[{"c":[20,94,4]}],"z":[],"di":"M21 95v1h-2v-1h-1v-2h1v-1h2v1h1v2z","d":"M19 99v-1h-2v-1h-1v-6h1v-1h6v1h1v6h-1v1h-2v1z","v":["j-route-48"]},{"id":"j-battle-frontier","fr":"Zone de Combat","en":"Battle Frontier","t":"lieu","r":"johto","f":[{"c":[56,74,4]}],"z":[],"di":"M57 72v1h1v2h-1v1h-2v-1h-1v-2h1v-1z","d":"M53 78v-1h-1v-6h1v-1h6v1h1v6h-1v1z","v":["j-route-40"]},{"id":"j-burned-tower","fr":"Tour Cendrée","en":"Burned Tower","t":"lieu","r":"johto","f":[{"s":[92,47,3]}],"z":["tour-cendree-1","tour-cendree-2"],"d":"M95 50h-6v-6h6z"},{"id":"j-bell-tower","fr":"Tour Carillon","en":"Bell Tower","t":"lieu","r":"johto","f":[{"s":[102,47,3]}],"z":["tour-carillon-1"],"d":"M99 44h6v6h-6z"},{"id":"j-ice-path","fr":"Route de Glace","en":"Ice Path","t":"lieu","r":"johto","f":[{"s":[185,49,3]}],"z":["route-de-glace-1","route-de-glace-2"],"d":"M182 46h6v6h-6z"},{"id":"j-mt-mortar","fr":"Mont Creuset","en":"Mt. Mortar","t":"lieu","r":"johto","f":[{"s":[119,59,3]}],"z":["mont-creuset-1","mont-creuset-2","mont-creuset-3","mont-creuset-4"],"d":"M116 56h6v6h-6z"},{"id":"j-sprout-tower","fr":"Tour Chétiflor","en":"Sprout Tower","t":"lieu","r":"johto","f":[{"s":[131,79,3]}],"z":["tour-chetiflor-1","tour-chetiflor-2"],"d":"M128 82v-6h6v6z"},{"id":"j-olivine-lighthouse","fr":"Phare d'Oliville","en":"Olivine Lighthouse","t":"lieu","r":"johto","f":[{"s":[77,89,3]}],"z":[],"d":"M80 92h-6v-6h6z"},{"id":"j-dark-cave","fr":"Antre Noir","en":"Dark Cave","t":"lieu","r":"johto","f":[{"s":[173,72,3]},{"s":[146,89,3]},{"s":[164,109,3]}],"z":["antre-noir-1","antre-noir-2"],"d":"M143 92v-6h6v6zM176 75h-6v-6h6zM167 106v6h-6v-6z"},{"id":"j-ruins-of-alph","fr":"Ruines d'Alpha","en":"Ruins of Alph","t":"lieu","r":"johto","f":[{"s":[110,99,3]}],"z":["ruines-d-alpha-1","ruines-d-alpha-2"],"d":"M107 102v-6h6v6z"},{"id":"j-whirl-islands","fr":"Tourb'Îles","en":"Whirl Islands","t":"lieu","r":"johto","f":[{"s":[56,119,3]}],"z":["tourb-iles-1","tourb-iles-2"],"d":"M59 122h-6v-6h6z"},{"id":"j-tohjo-falls","fr":"Chutes Tohjo","en":"Tohjo Falls","t":"lieu","r":"johto","f":[{"s":[200,129,3]}],"z":["chutes-tohjo-1"],"d":"M203 126v6h-6v-6z"},{"id":"j-union-cave","fr":"Caves Jumelles","en":"Union Cave","t":"lieu","r":"johto","f":[{"s":[119,139,3]}],"z":["caves-jumelles-1","caves-jumelles-2","caves-jumelles-3"],"d":"M122 136v6h-6v-6z"},{"id":"j-ilex-forest","fr":"Bois aux Chênes","en":"Ilex Forest","t":"lieu","r":"johto","f":[{"s":[92,149,3]}],"z":["bois-aux-chenes-1"],"d":"M89 146h5v6h-5z"},{"id":"j-slowpoke-well","fr":"Puits Ramoloss","en":"Slowpoke Well","t":"lieu","r":"johto","f":[{"s":[110,149,3]}],"z":["puits-ramoloss-1"],"d":"M113 146v6h-5v-6z"},{"id":"j-route-26","fr":"Route 26","en":"Route 26","t":"route","r":"johto","f":[{"r":[245,89,245,129]}],"z":["route-26-1"],"d":"M246 129h-1v1h-3v-2h1v-1h1v-33h2z"},{"id":"j-route-27","fr":"Route 27","en":"Route 27","t":"route","r":"johto","f":[{"r":[182,129,245,129]}],"z":["route-27-1"],"d":"M203 130v-2h39v2zM189 130v-2h8v2z"},{"id":"j-route-28","fr":"Route 28","en":"Route 28","t":"route","r":"johto","f":[{"r":[218,89,245,89]}],"z":["route-28-1"],"d":"M240 88v2h-17v-2z"},{"id":"j-route-29","fr":"Route 29","en":"Route 29","t":"route","r":"johto","f":[{"r":[146,129,182,129]}],"z":["route-29-1"],"d":"M153 130v-2h9v-1h1v-1h2v1h1v1h9v2z"},{"id":"j-route-30","fr":"Route 30","en":"Route 30","t":"route","r":"johto","f":[{"r":[146,89,146,129]}],"z":["route-30-1"],"d":"M147 122h-2v-30h2z"},{"id":"j-route-31","fr":"Route 31","en":"Route 31","t":"route","r":"johto","f":[{"r":[119,89,146,89]}],"z":["route-31-1"],"d":"M143 88v2h-17v-2z"},{"id":"j-route-32","fr":"Route 32","en":"Route 32","t":"route","r":"johto","f":[{"r":[119,89,119,139]},{"r":[110,99,119,99]}],"z":["route-32-1"],"d":"M120 136h-2v-35h-1v-1h-4v-2h4v-1h1v-1h2z"},{"id":"j-route-33","fr":"Route 33","en":"Route 33","t":"route","r":"johto","f":[{"r":[119,139,119,149]},{"r":[101,149,119,149]}],"z":["route-33-1"],"d":"M117 148v-1h1v-5h2v7h-1v1h-6v-2z"},{"id":"j-route-34","fr":"Route 34","en":"Route 34","t":"route","r":"johto","f":[{"r":[92,114,92,149]}],"z":["route-34-1"],"d":"M93 146h-2v-25h2z"},{"id":"j-route-35","fr":"Route 35","en":"Route 35","t":"route","r":"johto","f":[{"r":[92,89,92,114]}],"z":["route-35-1"],"d":"M91 94h2v13h-2z"},{"id":"j-route-36","fr":"Route 36","en":"Route 36","t":"route","r":"johto","f":[{"r":[92,89,119,89]}],"z":["route-36-1"],"d":"M103 88h9v2h-15v-2h2v-1h1v-1h2v1h1z"},{"id":"j-route-37","fr":"Route 37","en":"Route 37","t":"route","r":"johto","f":[{"r":[101,59,101,88]}],"z":["route-37-1"],"d":"M100 66h2v20h-2z"},{"id":"j-route-39","fr":"Route 39","en":"Route 39","t":"route","r":"johto","f":[{"r":[65,59,65,89]}],"z":["route-39-1"],"d":"M68 60h-1v1h-1v21h-2v-23h1v-1h3z"},{"id":"j-route-38","fr":"Route 38","en":"Route 38","t":"route","r":"johto","f":[{"r":[65,59,101,59]}],"z":["route-38-1"],"d":"M68 60v-2h26v2z"},{"id":"j-route-40","fr":"Chenal 40","en":"Route 40","t":"route","r":"johto","f":[{"r":[56,74,56,96]}],"z":["route-40-1"],"d":"M57 84h-2v-2h2zM57 90h-2v-2h2zM57 87h-2v-2h2zM57 93h-2v-2h2zM57 96h-2v-2h2zM57 99h-2v-2h2z"},{"id":"j-route-41","fr":"Chenal 41","en":"Route 41","t":"route","r":"johto","f":[{"r":[56,97,56,119]},{"r":[38,119,56,119]}],"z":["route-41-1"],"d":"M51 120h-2v-2h2zM53 120h-1v-2h1zM46 118h2v2h-2zM57 101v2h-2v-2zM55 99h2v1h-2zM55 106v-2h2v2zM55 109v-2h2v2zM57 110v2h-2v-2zM57 113v2h-2v-2z"},{"id":"j-route-42","fr":"Route 42","en":"Route 42","t":"route","r":"johto","f":[{"r":[101,59,137,59]}],"z":["route-42-1"],"d":"M108 60v-2h8v2zM130 58v2h-8v-2z"},{"id":"j-route-43","fr":"Route 43","en":"Route 43","t":"route","r":"johto","f":[{"r":[137,24,137,59]}],"z":["route-43-1"],"d":"M138 52h-2v-23h2z"},{"id":"j-route-44","fr":"Route 44","en":"Route 44","t":"route","r":"johto","f":[{"r":[137,59,173,59]}],"z":["route-44-1"],"d":"M144 60v-2h22v2z"},{"id":"j-route-45","fr":"Route 45","en":"Route 45","t":"route","r":"johto","f":[{"r":[173,59,173,109]},{"r":[164,109,173,109]}],"z":["route-45-1"],"d":"M172 75h2v34h-1v1h-6v-2h4v-1h1zM174 69h-2v-3h2z"},{"id":"j-route-46","fr":"Route 46","en":"Route 46","t":"route","r":"johto","f":[{"r":[164,109,164,129]}],"z":["route-46-1"],"d":"M163 112h2v14h-2z"},{"id":"j-route-47","fr":"Route 47","en":"Route 47","t":"route","r":"johto","f":[{"r":[20,119,38,119]}],"z":["route-47-1","grotte-falaise-1","portail-falaise-1"],"d":"M20 120v-1h-1v-3h2v1h1v1h9v2z"},{"id":"j-route-48","fr":"Route 48","en":"Route 48","t":"route","r":"johto","f":[{"r":[20,94,20,119]}],"z":["route-48-1"],"d":"M19 99h2v17h-2z"}];
PLACES.push(...PLACES_JOHTO);
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const btn=(text,cls)=>{const b=el('button',cls,text);b.type='button';return b;};
const pl=(n,one,many)=>n+' '+(n>1?many:one);
const zoneName=i=>data[i].name+(data[i].parts>1?' · '+T('Secteur')+' '+data[i].part+'/'+data[i].parts:'');
const post=i=>routes[i].dataset.phase==='post';
// Pokémon de chaque fiche, lus dans l'onglet « Pokémon sauvages » (noms déjà dans la langue choisie).
const mons=routes.map(r=>{const m=new Map();
 for(const li of r.querySelectorAll('.method ol > li')){const n=li.querySelector('.name'),name=(n?.textContent||'').trim();
  if(name&&!m.has(name))m.set(name,{name,src:li.querySelector('.icon img')?.getAttribute('src')});}
 return[...m.values()];});

for(const p of PLACES){p.name=BB2_I18N.domain('locations',p.en,p.fr);p.zi=p.z.map(id=>index.get(id)).filter(i=>i!==undefined);}
const reg=p=>p.r||'unys';
// Fiches sans lieu sur les cartes (ajouts futurs) : trouvables par la recherche, regroupées par nom.
const placed=new Set(PLACES.flatMap(p=>p.zi)),rest=new Map();
base.forEach((d,i)=>{if(placed.has(i))return;const n=data[i].name;if(!rest.has(n))rest.set(n,{name:n,t:'autre',f:[],zi:[]});rest.get(n).zi.push(i);});
const ALL=[...PLACES,...rest.values()];

// Recherche : mots sans accents ; un nombre doit correspondre en entier (« route 4 » ne trouve pas la Route 14).
const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const matches=(v,tokens)=>tokens.every(t=>/^\d+$/.test(t)?v.split(' ').includes(t):v.includes(t));
for(const p of ALL){
 const terms=new Map(),add=(kind,text,i)=>{const k=kind+'|'+norm(text);if(!norm(text))return;if(!terms.has(k))terms.set(k,{kind,text,n:norm(text),zi:new Set()});if(i!==undefined)terms.get(k).zi.add(i);};
 add('place',p.name);
 for(const i of p.zi){
  add('place',data[i].name,i);
  for(const m of mons[i])add('mon',m.name,i);
  for(const x of data[i].legends)add('mon',x.title,i);
  for(const x of data[i].trainers)add('trainer',x.title,i);
  for(const x of data[i].items)add('item',x.title,i);
  for(const x of data[i].tms)add('tm',x.title,i);
 }
 p.terms=[...terms.values()];
}
const KIND={mon:'Pokémon',trainer:T('Dresseur'),item:T('Objet'),tm:T('CT')};

function stats(p){
 let d=0,t=0,full=0;
 for(const i of p.zi){const s=api.zone(i);d+=s.done;t+=s.total;if(s.total&&s.done===s.total)full++;}
 // Plusieurs secteurs : on compte les secteurs terminés (des objectifs sont partagés entre secteurs).
 const many=p.zi.length>1,text=many?full+' / '+p.zi.length+' '+T('secteurs terminés'):d+' / '+t+' '+T('objectifs');
 return{text,ratio:many?full/p.zi.length:t?d/t:0,complete:p.zi.length>0&&full===p.zi.length,started:d>0};
}

// --- Mise en page ---
const NS='http://www.w3.org/2000/svg';
const svgEl=(tag,attrs)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);return e;};
function shape(f,cls){
 let e;
 if(f.c)e=svgEl('circle',{cx:f.c[0],cy:f.c[1],r:f.c[2]});
 else if(f.s)e=svgEl('rect',{x:f.s[0]-f.s[2],y:f.s[1]-f.s[2],width:2*f.s[2],height:2*f.s[2],rx:1});
 else if(f.r){const[a,b,c,d]=f.r;e=svgEl('rect',{x:Math.min(a,c),y:Math.min(b,d),width:Math.max(Math.abs(c-a),1),height:Math.max(Math.abs(d-b),1)});}
 else e=svgEl('polygon',{points:f.p.join(' ')});
 e.setAttribute('class',cls);return e;
}
const wrap=el('div','cx-wrap'),search=el('div','cx-search dexbar'),mapbox=el('div','cx-mapbox'),side=el('div','cx-side');
const input=el('input');input.type='search';input.autocomplete='off';input.placeholder=T('Rechercher un lieu, un Pokémon, un Dresseur, un objet ou une CT');input.setAttribute('aria-label',T('Recherche sur la carte'));
const status=el('p','cx-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const results=el('ul','cx-results');results.hidden=true;
search.append(input,status,results);
const scroller=el('div','cx-scroll'),map=el('div','cx-map'),img=el('img');
img.width=256;img.height=168;img.decoding='async';
const REGIONS={unys:{name:T('Unys'),src:'img/carte/unys.png',alt:BB2_I18N.t("map.map_of_unova")},johto:{name:'Johto',src:'img/carte/johto.png',alt:T('Carte')+' — Johto'}};
const svgs={};for(const r in REGIONS)svgs[r]=svgEl('svg',{viewBox:'0 0 256 168'});
map.append(img,...Object.values(svgs));scroller.append(map);mapbox.append(scroller);
const order={route:0,lieu:1,ville:2};
for(const p of [...PLACES].filter(p=>p.f.length).sort((a,b)=>order[a.t]-order[b.t])){
 const g=svgEl('g',{class:'cx-spot cx-'+p.t+(p.zi.length?'':' cx-empty'),tabindex:0,role:'button'});
 // p.d : contour exact du tracé du jeu (pixels de la carte) ; à défaut, la forme approchée.
 if(p.di)g.append(svgEl('path',{d:p.di,class:'cx-inside'}));
 if(p.d)g.append(svgEl('path',{d:p.d,class:'cx-halo','fill-rule':'evenodd'}),svgEl('path',{d:p.d,class:'cx-shape','fill-rule':'evenodd'}));else for(const f of p.f)g.append(shape(f,'cx-shape'));
 for(const f of p.f)g.append(shape(f,'cx-hit'));
 p.g=g;svgs[reg(p)].append(g);bind(g,p);
}
const legend=el('div','cx-legend');
legend.append(el('p','cx-hint',T('Survolez un lieu pour voir ce qu’on y trouve, cliquez pour ouvrir sa fiche. Sur téléphone : touchez une fois pour l’aperçu.')));
const keys=el('p','cx-keys');keys.append(el('span','cx-key cx-key-done',T('Zone terminée')),el('span','cx-key cx-key-started',T('Zone commencée')),el('span','cx-key cx-key-town',T('Ville visitée')));legend.append(keys);
const off=PLACES.filter(p=>p.t==='hors');
const offBox=off.length?el('div','cx-off'):null;
if(offBox){const box=offBox;box.append(el('h3','',T('Hors carte')));
 for(const p of off){const b=btn(p.name,'cx-chip');p.chip=b;bind(b,p);box.append(b);}legend.append(box);}
side.append(legend);
const tip=el('div','cx-tip');tip.hidden=true;tip.setAttribute('role','group');
// Titre : la région affichée, en liste déroulante ; le choix est retenu d'une visite à l'autre.
const top=el('div','cx-top'),title=el('h1'),region=el('select','cx-region');region.setAttribute('aria-label',T('Région'));
for(const r in REGIONS)region.append(new Option(REGIONS[r].name,r));
title.append(region);top.append(title);
const KEY='bb2-fr-carte-region';let shown='';
function setRegion(r){
 if(!REGIONS[r]||r===shown)return;shown=r;hide();region.value=r;
 img.src=REGIONS[r].src;img.alt=REGIONS[r].alt;
 for(const k in svgs)svgs[k].style.display=k===r?'':'none';
 if(offBox)offBox.hidden=r!=='unys';   // les lieux « Hors carte » sont ceux d'Unys
 try{localStorage.setItem(KEY,r);}catch{}
 window.bb2Stat?.('carte/'+r);   // région affichée (nom fixe de REGIONS)
 if(input.value)run();
}
region.addEventListener('change',()=>setRegion(region.value));
wrap.append(top,search,mapbox,side);panel.replaceChildren(wrap,tip);

// --- Couleurs de progression ---
function paint(){
 for(const p of PLACES){
  const s=stats(p),label=p.name+(p.zi.length?' · '+s.text:'');
  const state=s.complete?'done':s.started?'started':'';
  for(const e of [p.g,p.chip])if(e){e.dataset.state=state;e.setAttribute('aria-label',label);}
 }
 // Ville visitée (bleue) : commencée, ou un lieu qui la touche sur la carte l'est (p.v) ; beaucoup de villes n'ont pas de fiche.
 const byId=new Map(PLACES.map(p=>[p.id,p]));
 for(const p of PLACES)if(p.v)p.g?.classList.toggle('cx-visited',!!p.g.dataset.state||p.v.some(id=>byId.get(id)?.g?.dataset.state));
}

// --- Bulle ---
let cur=null,pinned=false,hideT=0,anchor=null,lastPointer='';
addEventListener('pointerdown',e=>{lastPointer=e.pointerType;},true);
function fill(p){
 tip.replaceChildren();tip.setAttribute('aria-label',p.name);
 const head=el('div','cx-head');head.append(el('h3','',p.name));
 if(p.zi.length&&p.zi.every(post))head.append(el('span','cx-tag',T('Après la Ligue')));
 tip.append(head);
 if(!p.zi.length){tip.append(el('p','cx-muted',T('Pas de Pokémon sauvages ni de fiche pour ce lieu.')));return;}
 const seen=new Map();for(const i of p.zi)for(const m of mons[i])if(!seen.has(m.name))seen.set(m.name,m);
 if(seen.size){const row=el('div','cx-mons');
  for(const m of [...seen.values()].slice(0,12)){const a=el('img');a.src=m.src;a.alt=m.name;a.title=m.name;a.loading='lazy';row.append(a);}
  if(seen.size>12)row.append(el('span','cx-more','+'+(seen.size-12)));tip.append(row);}
 const count=c=>new Set(p.zi.flatMap(i=>data[i][c].map(x=>x.key))).size;
 const parts=[[count('trainers'),T('Dresseur'),T('Dresseurs')],[count('items'),T('objet'),T('objets')],[count('tms'),T('CT'),BB2_I18N.t("map.tms")]].filter(x=>x[0]).map(x=>pl(...x));
 // Dresseurs battus : cochés à la main ou lus dans la sauvegarde importée (explore-zones.js).
 const tk=[...new Set(p.zi.flatMap(i=>data[i].trainers.map(x=>x.key)))],beaten=tk.filter(k=>api.isDone?.(k)).length;
 if(beaten&&parts.length&&count('trainers'))parts[0]=beaten+' / '+tk.length+' '+T('Dresseurs battus');
 if(parts.length)tip.append(el('p','cx-counts',parts.join(' · ')));
 const s=stats(p),bar=el('div','cx-bar'),fillbar=el('i');fillbar.style.width=Math.round(s.ratio*100)+'%';bar.append(fillbar);
 bar.dataset.state=s.complete?'done':s.started?'started':'';
 const prog=el('div','cx-prog');prog.append(bar,el('span','',s.text));tip.append(prog);
 if(p.zi.length===1){const go=btn(T('Voir la zone'),'cx-go');go.addEventListener('click',()=>openZone(p.zi[0]));tip.append(go);}
 else{const list=el('ul','cx-sectors');
  for(const i of p.zi){const z=api.zone(i),b=btn('','cx-sector');b.append(el('span','',zoneName(i)),el('small','',z.done+'/'+z.total));
   b.dataset.state=z.total&&z.done===z.total?'done':z.done?'started':'';b.addEventListener('click',()=>openZone(i));
   const li=el('li');li.append(b);list.append(li);}
  tip.append(list);}
}
const small=matchMedia('(max-width:640px)');
function position(){
 if(small.matches||!anchor){tip.style.left=tip.style.top='';return;}
 const P=panel.getBoundingClientRect(),r=anchor.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
 let x=r.right-P.left+12;if(x+w>P.width)x=r.left-P.left-w-12;x=Math.max(0,Math.min(x,P.width-w));
 const y=Math.max(0,Math.min(r.top-P.top+r.height/2-h/2,P.height-h));
 tip.style.left=x+'px';tip.style.top=y+'px';
}
function openTip(p,a,pin){
 clearTimeout(hideT);
 if(cur!==p){anchor?.classList.remove('cx-on');cur=p;fill(p);}
 anchor=a;a.classList.add('cx-on');pinned=pin;tip.hidden=false;position();
}
function hide(){clearTimeout(hideT);tip.hidden=true;anchor?.classList.remove('cx-on');cur=null;pinned=false;anchor=null;}
const later=()=>{if(!pinned){clearTimeout(hideT);hideT=setTimeout(hide,200);}};
tip.addEventListener('pointerenter',()=>clearTimeout(hideT));
tip.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')later();});
tip.addEventListener('focusout',e=>{if(!tip.contains(e.relatedTarget)&&e.relatedTarget!==anchor)later();});

// Souris : survol = aperçu, clic = fiche (ou liste des secteurs). Toucher : premier appui = aperçu. Clavier : focus = aperçu, Entrée = clic.
function activate(p,a,keyboard){
 if(p.zi.length===1)return openZone(p.zi[0]);
 openTip(p,a,true);
 if(keyboard)tip.querySelector('button')?.focus();
}
function bind(a,p){
 // Mobile map gestures use the original preview/activation logic without
 // simulating a click (which could open a route while the finger is sliding).
 a.addEventListener('bb2:touch-preview',()=>openTip(p,a,true));
 a.addEventListener('bb2:touch-tap',()=>{if(cur===p&&pinned)activate(p,a,false);else openTip(p,a,true);});
 a.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!pinned)openTip(p,a,false);});
 a.addEventListener('pointerleave',e=>{if(e.pointerType!=='touch')later();});
 a.addEventListener('focus',()=>{if(a.matches(':focus-visible')&&!pinned)openTip(p,a,false);});
 a.addEventListener('blur',e=>{if(!tip.contains(e.relatedTarget))later();});
 a.addEventListener('click',e=>{
  e.stopPropagation();
  if(lastPointer==='touch'&&!(cur===p&&pinned))return openTip(p,a,true);
  activate(p,a,false);
 });
 a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(p,a,true);}});
}
map.addEventListener('bb2:touch-empty',hide);
document.addEventListener('click',e=>{if(!tip.hidden&&!tip.contains(e.target))hide();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!tip.hidden){const a=anchor;hide();a?.focus({preventScroll:true});}});
addEventListener('resize',()=>{if(!tip.hidden)position();});

// --- Ouverture d'une fiche et retour ---
let fromMap=false,back=null;
async function openZone(i){
 back=anchor||back;hide();fromMap=true;
 show('wild');if(!await api.open(i)){fromMap=false;return;}
 const b=document.querySelector('#explore-zone .ex-top button');if(b)b.textContent=T('← Retour à la carte');
}
// Un onglet choisi pendant la fiche l'emporte sur le retour à la carte.
addEventListener('click',e=>{if(e.target.closest?.('[data-tab]'))fromMap=false;},true);
addEventListener('bb2-zone-close',()=>{
 if(!fromMap)return;fromMap=false;show('carte');paint();
 const a=back;back=null;requestAnimationFrame(()=>requestAnimationFrame(()=>a?.focus?.({preventScroll:true})));
});
const paintVisible=()=>{if(!panel.hidden)paint();};
addEventListener('bb2-zone-progress',paintVisible);
addEventListener('bb2-profile-progress',paintVisible);
addEventListener('bb2:tab-active',e=>{if(e.detail.id==='carte'){paint();hide();}});

// --- Recherche ---
let found=[];
function run(){
 const q=norm(input.value),tokens=q.split(' ').filter(Boolean);
 for(const p of PLACES)p.g?.classList.remove('cx-match');
 hide();
 if(q.length<2){map.classList.remove("cx-searching");results.hidden=true;results.replaceChildren();status.textContent='';found=[];return;}
 found=[];
 for(const p of ALL){
  const hit=p.terms.filter(t=>matches(t.n,tokens));if(!hit.length)continue;
  const byName=hit.some(t=>t.kind==='place');
  // Les fiches précises qui correspondent ; à défaut (nom du lieu seul), toutes celles du lieu.
  const own=[...new Set(hit.flatMap(t=>[...t.zi]))],zi=own.length?own:p.zi;
  found.push({p,byName,zi,why:byName?[]:hit});
 }
 found.sort((a,b)=>(b.byName-a.byName)||((reg(a.p)!==shown)-(reg(b.p)!==shown))||a.p.name.localeCompare(b.p.name));
 map.classList.add("cx-searching");
 for(const f of found)f.p.g?.classList.add('cx-match');
 status.textContent=found.length?pl(found.length,T('lieu'),T('lieux')):T('Aucun résultat.');
 results.replaceChildren();
 for(const f of found.slice(0,40)){
  const b=btn('','cx-result'),li=el('li');
  const top=el('span','cx-rname',f.p.name);if(f.p.g&&reg(f.p)!==shown)top.append(el('small','',' · '+REGIONS[reg(f.p)].name));
  else if(f.p.t==='hors')top.append(el('small','',' · '+T('Hors carte')));
  b.append(top);
  if(f.why.length){const w=f.why.slice(0,3).map(t=>KIND[t.kind]+' : '+t.text).join(' · ')+(f.why.length>3?' …':'');b.append(el('small','cx-why',w));}
  b.addEventListener('click',e=>{e.stopPropagation();pick(f,b);});
  li.append(b);results.append(li);
 }
 results.hidden=!found.length;
}
// Un seul secteur concerné : la fiche s'ouvre ; sinon la bulle s'affiche sur la carte avec la liste des secteurs.
function pick(f,b){
 if(f.p.g)setRegion(reg(f.p));   // la carte du lieu, aussi au retour de sa fiche
 if(f.zi.length===1)return openZone(f.zi[0]);
 const a=f.p.g||f.p.chip||b;
 if(f.p.g)mapbox.scrollIntoView({block:'nearest'});
 openTip(f.p,a,true);
}
input.addEventListener('input',run);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&found[0]){e.preventDefault();pick(found[0],results.querySelector('button'));}});

let saved=null;try{saved=localStorage.getItem(KEY);}catch{}
setRegion(REGIONS[saved]?saved:'unys');
paint();
}
// Keep header navigation eager; build the map and its search index on first use.
addEventListener('bb2:ready',()=>{if(!panel.hidden)mountMap();});
addEventListener('bb2:tab-active',e=>{if(e.detail.id==='carte')mountMap();});
})();
