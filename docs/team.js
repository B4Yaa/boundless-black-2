/* FR : carte « Équipe » de l'en-tête et page Équipe (#team).
   Les 6 Pokémon de l'équipe viennent de la sauvegarde importée dans le Profil (profile-save-reader.js, champ team) ;
   noms, types, statistiques de base, talents et capacités : Pokédex du site (BB2_DEX) ;
   objets, lieux et natures : data/team-names.json, tiré des ROM FR et EN. */
(()=>{
'use strict';
const card=document.querySelector('.bb2-mini-team'),panel=document.getElementById('team'),dex=window.BB2_DEX;
if(!card||!panel||!dex)return;
const EN=BB2_I18N.usesEnglishData;
const lang=window.BB2_LANG;
const overlayLang=['fr','en','it','es','ja'].includes(lang)?lang:(EN?'en':'fr');
const t=(k,p)=>BB2_I18N.t(`team.${k}`,p);   // clés team.* des ui.json FR et EN
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const img=(src,alt,cls)=>{const i=el('img',cls);i.src=src;i.alt=alt;i.loading='lazy';i.decoding='async';return i;};
const mons=new Map(dex.mons.map(m=>[m.k,m]));
const fmt=n=>Number(n).toLocaleString(BB2_I18N.locale);

// Images : celles du Pokédex du site (normales), img/shiny/ pour les chromatiques.
const dexImg=k=>window.bb2Profile?.getNormalSprite?.(k)||document.querySelector(`#dex tr[data-k="${CSS.escape(k)}"] .dic img`)?.getAttribute('src')||'';
// Type forms 1–16 are storage identities, not additional Pokédex entries.
const arceusType=k=>/^493-(?:[1-9]|1[0-6])$/.test(k)?Number(k.split('-')[1]):null;
const sprite=m=>arceusType(m.key)!==null?'img/storage-forms/'+(m.shiny?'shiny/':'')+m.key+'.png':m.shiny?'img/shiny/'+m.key+'.png':dexImg(m.key);
const species=k=>{
 const type=arceusType(k),base=mons.get('493-0');
 if(type!==null&&base)return {...base,n:base.n+' ('+dex.types[type]+')',t:[type]};
 return mons.get(k)||mons.get(k.split('-')[0]+'-0');
};

// Noms d'objets, de lieux et de natures (data/team-names.json, versionné par le manifeste) : chargés seulement s'il y a une équipe.
let names=null,namesLoading=false;
const opened=new Set();   // cartes dépliées, gardées quand la page se redessine
function loadNames(){
 if(names||namesLoading||!window.BB2_TEAM_NAMES)return;namesLoading=true;
 BB2_DATA.entry(window.BB2_TEAM_NAMES).then(j=>{if(j?.schema!==1)throw Error('team-names schema');names=j[EN?'en':'fr'];render();})
  .catch(e=>{namesLoading=false;console.error('BB2 team names',e);});
}
// Noms de la ROM : on écarte les lignes à codes de contrôle et les emplacements vides.
const clean=s=>typeof s==='string'&&s&&s!=='???'&&!/[\u0000-\u001fĀ-ſ]/.test(s)?s:'';
const itemName=id=>{const name=clean(names?.items?.[id]);return name?BB2_I18N.domain('items',name,name):(id?'#'+id:'');};
// Ball : 1 à 16 = même numéro d'objet ; 17 à 24 = Balls de Johto (492 à 499) ; 25 = Rêve Ball (576).
const ballItem=b=>b<=16?b:b<=24?475+b:b===25?576:0;

// Ordre PV, Atq, Déf, Atq Spé, Déf Spé, Vit : celui du lecteur (ivs, evs, stats) et du Pokédex.
const STATS=['hp','atk','def','spa','spd','spe'];
// Nature : n/5 monte et n%5 baisse, dans l'ordre Atq, Déf, Vit, Atq Spé, Déf Spé.
const NAT_STAT=[1,2,5,3,4];
const natureEffect=n=>{const up=NAT_STAT[Math.floor(n/5)],down=NAT_STAT[n%5];return up===down?null:{up,down};};

// --- Carte de l'en-tête ---
const slots=el('span','bb2-team-slots');
card.replaceChildren(el('span','bb2-team-label',t('title')),slots);
card.hidden=false;

// --- Page ---
const wrap=el('div','tm-wrap');panel.append(wrap);

function team(){return window.bb2Profile?.getTeam?.()||null;}
function render(){
 const list=team(),imported=window.bb2Profile?.trainerDataStatus?.()!=='none';
 if(!panel.hidden&&list?.length)loadNames();
 slots.replaceChildren();
 for(let i=0;i<6;i++){
  const m=list?.[i],s=el('span','bb2-team-slot');
  if(m){const src=sprite(m),sp=species(m.key);if(src)s.append(img(src,''));s.title=(m.nickname||sp?.n||'')+' · '+t('level_short')+' '+m.level;}
  else s.classList.add('is-empty');
  slots.append(s);
 }
 card.setAttribute('aria-label',t('open')+(list?.length?' : '+list.map(m=>m.nickname||species(m.key)?.n||'?').join(', '):''));
 if(!panel.hidden)page(list,imported);
 live(list);
}

function page(list,imported){
 wrap.replaceChildren();
 const head=el('header','tm-head'),h=el('h1','',t('title'));head.append(h);
 const who=window.bb2Profile?.getTrainerIdentity?.();
 if(who?.name)head.append(el('p','tm-sub',who.name));
 wrap.append(head);
 if(!list?.length){
  const box=el('div','tm-empty');
  box.append(el('p','',imported?t('reimport'):t('no_save')));
  const go=el('button','tm-btn',t('open_profile'));go.type='button';
  go.addEventListener('click',()=>{document.querySelector('.tabs [data-tab="profile"]')?.click();scrollTo(0,0);});
  box.append(go);wrap.append(box);return;
 }
 const grid=el('div','tm-grid');
 for(const m of list)grid.append(monCard(m));
 wrap.append(grid);const analysis=window.BB2Companion?.teamPanel(list);if(analysis)wrap.append(analysis);wrap.append(obsBar(list));
}

// Overlay OBS (overlay.html) : l'équipe et les badges voyagent dans le fragment du lien, jamais envoyé au serveur.
// Format v1 : {v,l:langue,p:[{n:surnom sinon nom d'espèce dans la langue du site,l:niveau,s:chromatique,g:0 mâle|1 femelle|2 sans,i:image}],b:[masque Unys,masque Johto]}.
function obsData(list){
 const masks=window.bb2Profile?.getBadgeMasks?.()||{u:0,j:0};
 return {v:1,l:overlayLang,p:list.slice(0,6).map(m=>({n:String(m.nickname||species(m.key)?.n||'').slice(0,24),l:m.level,s:m.shiny?1:0,g:m.gender===0||m.gender===1?m.gender:2,i:sprite(m)})),b:[masks.u,masks.j]};
}
function obsLink(list){
 const bytes=new TextEncoder().encode(JSON.stringify(obsData(list)));
 const b64=btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 return new URL('overlay.html#d='+b64,document.baseURI).href;
}
// Overlay en direct (overlay.html#live=1) : la fenêtre demande les données toutes les 2 s sur un BroadcastChannel
// (même navigateur, même site) ; cet onglet répond et relance aussitôt la lecture de la save, car ses propres minuteurs
// sont fortement ralentis quand il passe en arrière-plan derrière le jeu.
const chan=window.BroadcastChannel?new BroadcastChannel('bb2-overlay'):null;
let liveData=null;
function live(list){
 liveData=list?.length?obsData(list):null;
 if(liveData)chan?.postMessage({type:'team',data:liveData});
}
chan?.addEventListener('message',e=>{
 if(e.data?.type!=='hello')return;
 if(liveData)chan.postMessage({type:'team',data:liveData});
 window.bb2Profile?.syncNow?.();
});
function openLive(opt,w,h,status){
 window.bb2Stat?.('obs/direct');
 const win=window.open(new URL('overlay.html#live=1&l='+overlayLang+opt,document.baseURI).href,'bb2-overlay'+opt,`popup,width=${w},height=${h}`);
 if(!win)status.textContent=t('obs_live_blocked');
}
const liveSize=(opt,h)=>[opt.includes('column')?400:opt.includes('badges')&&!opt.includes('team')?360:780,h+40];
// Copie un lien ; si le presse-papiers est refusé, le lien s'affiche pour être copié à la main.
async function copyLink(link,status){
 window.bb2Stat?.('obs/lien');
 try{await navigator.clipboard.writeText(link);status.textContent=t('obs_copied');}
 catch{
  const box=el('input','tm-obs-link');box.readOnly=true;box.value=link;box.setAttribute('aria-label',t('obs_link'));
  status.replaceChildren(t('obs_copy_manual')+' ',box);box.select();
 }
}
// Variantes montrées par « Voir les options » : [clé du titre, options du lien, hauteur de l'aperçu].
const OBS_VARIANTS=[['obs_v_default','',255],['obs_v_team','&show=team',176],['obs_v_badges','&show=badges',100],
 ['obs_v_column','&layout=column',540],['obs_v_team_column','&show=team&layout=column',462],['obs_v_badges_column','&show=badges&layout=column',100]];
function obsDemo(list){
 const box=el('div','tm-obs-demo'),link=obsLink(list);
 box.append(el('p','tm-obs-note',t('obs_demo_intro')));
 const rows=el('div','tm-obs-rows'),cols=el('div','tm-obs-cols');
 for(const [key,opt,h] of OBS_VARIANTS){
  const card=el('figure','tm-obs-case'),cap=el('figcaption'),copy=el('button','tm-btn',t('obs_copy')),go=el('button','tm-btn tm-btn-soft',t('obs_live_open')),status=el('span','tm-obs-status');
  copy.type=go.type='button';status.setAttribute('role','status');copy.addEventListener('click',()=>copyLink(link+opt,status));
  go.addEventListener('click',()=>openLive(opt,...liveSize(opt,h),status));
  cap.append(el('strong','',t(key)),el('code','',opt||'—'),copy,go,status);
  const screen=el('div','tm-obs-screen'),frame=el('iframe');
  frame.src=link+opt;frame.title=t(key);frame.loading='lazy';frame.style.height=h+'px';
  screen.append(frame);card.append(cap,screen);(opt.includes('column')?cols:rows).append(card);
 }
 box.append(rows,cols);
 return box;
}
function obsBar(list){
 const bar=el('div','tm-obs'),go=el('button','tm-btn',t('obs_live')),btn=el('button','tm-btn tm-btn-soft',t('obs_link')),demo=el('button','tm-btn tm-btn-soft',t('obs_demo')),status=el('span','tm-obs-status');
 go.type=btn.type=demo.type='button';
 go.addEventListener('click',()=>openLive('',...liveSize('',255),status));status.setAttribute('role','status');demo.setAttribute('aria-expanded','false');
 btn.addEventListener('click',()=>copyLink(obsLink(list),status));
 let preview=null;
 demo.addEventListener('click',()=>{
  const open=demo.getAttribute('aria-expanded')!=='true';demo.setAttribute('aria-expanded',String(open));
  if(open&&!preview){preview=obsDemo(list);bar.append(preview);window.bb2Stat?.('obs/options');}
  if(preview)preview.hidden=!open;
 });
 bar.append(go,btn,demo,status,el('p','tm-obs-note',t('obs_live_note')),el('p','tm-obs-note',t('obs_note')));
 return bar;
}

function typeChip(i){const c=el('span','type',dex.types[i]);c.style.setProperty('--t',dex.colours[i]);return c;}

function monCard(m){
 const sp=species(m.key),art=el('article','tm-mon'),name=m.nickname||sp?.n||m.key;
 // En-tête : image (lien vers le Pokédex), nom, espèce, niveau, sexe, chromatique, types.
 const top=el('div','tm-top'),pic=el('a','tm-pic');pic.href='#dex/'+encodeURIComponent(arceusType(m.key)!==null?'493-0':m.key);pic.title=t('view_dex');
 const src=sprite(m);if(src)pic.append(img(src,sp?.n||''));
 const id=el('div','tm-id'),line=el('h2','',name);
 if(m.gender===0||m.gender===1){const g=el('span','tm-gender '+(m.gender?'is-f':'is-m'),m.gender?'♀':'♂');g.setAttribute('aria-label',t(m.gender?'female':'male'));line.append(g);}
 if(m.shiny){const s=el('span','tm-shiny','★');s.title=s.ariaLabel=t('shiny');line.append(s);}
 id.append(line);
 const sub=el('p','tm-species');sub.append(el('strong','',t('level_short')+' '+m.level));if(m.nickname&&sp)sub.append(' · '+sp.n);id.append(sub);
 const types=el('p','tm-types');for(const i of sp?.t||[])types.append(typeChip(i));id.append(types);
 top.append(pic,id);art.append(top);

 // PV restants.
 const max=m.stats[0]||1,hp=el('div','tm-hp'),bar=el('span','tm-hpbar'),fill=el('i');
 fill.style.width=Math.max(0,Math.min(100,m.hp/max*100))+'%';fill.dataset.level=m.hp/max>.5?'ok':m.hp/max>.2?'mid':'low';
 bar.append(fill);hp.append(el('span','',t('stat_hp')),bar,el('span','tm-hpnum',fmt(m.hp)+' / '+fmt(max)));art.append(hp);

 // Résumé (carte fermée) : talent, objet, nature et les 4 capacités.
 const row=(dl,k,v,title)=>{const d=el('div');d.append(el('dt','',k));const dd=el('dd');dd.append(v);if(title)dd.title=title;d.append(dd);dl.append(d);};
 const brief=el('dl','tm-facts tm-brief');
 const ab=dex.abilities[m.ability],abv=el('span','',ab?.[0]||'#'+m.ability);
 if(m.hiddenAbility||(sp?.h&&sp.h===m.ability))abv.append(el('small','tm-tag',t('hidden_ability')));
 row(brief,t('ability'),abv,ab?.[1]);
 row(brief,t('item'),m.heldItem?itemName(m.heldItem):t('no_item'));
 const natureName=names?.natures?.[m.nature];
 const nat=el('span','',EN&&natureName?BB2_I18N.t(`trainers.nat_${natureName.toLowerCase()}`):natureName||'#'+m.nature),fx=natureEffect(m.nature);
 if(fx){const lab=i=>t('stat_'+STATS[i]);nat.append(el('small','tm-nat',' +'+lab(fx.up)+' −'+lab(fx.down)));}
 row(brief,t('nature'),nat);
 const chips=el('ul','tm-chips');
 for(const id of m.moves){const d=dex.moves[id],li=el('li','',d?.[0]||'#'+id);if(d)li.style.setProperty('--t',dex.colours[d[1]]);chips.append(li);}
 art.append(brief,chips);

 // Détails (carte dépliée sur toute la largeur) : fiche complète, capacités détaillées, statistiques.
 const more=el('details','tm-more'),body=el('div','tm-more-body');more.append(el('summary','',t('details')),body);
 more.open=opened.has(m.slot);more.addEventListener('toggle',()=>{if(more.open)opened.add(m.slot);else opened.delete(m.slot);});
 const dl=el('dl','tm-facts');
 const bi=ballItem(m.ball);row(dl,t('ball'),bi?itemName(bi):'—');
 row(dl,t('friendship'),fmt(m.friendship)+' / 255');
 if(m.ot)row(dl,t('ot'),m.ot);
 const placeName=clean(names?.places?.[m.metLocation]),place=BB2_I18N.domain('locations',placeName,placeName),date=m.metDate?new Date(Date.UTC(...m.metDate.map((v,i)=>i===1?v-1:v))).toLocaleDateString(BB2_I18N.locale,{timeZone:'UTC'}):'';
 row(dl,t('met'),[t('level_short')+' '+m.metLevel,place,date].filter(Boolean).join(' · '));
 if(m.pokerus)row(dl,t('pokerus'),(m.pokerus&15)?t('pokerus_active'):t('pokerus_cured'));
 body.append(dl);

 // Capacités : type, catégorie, puissance, précision, PP.
 const mv=el('section','tm-moves');mv.append(el('h3','',t('moves')));
 const ul=el('ul');
 m.moves.forEach((id,i)=>{
  const d=dex.moves[id],li=el('li');
  if(!d){li.append(el('span','tm-mname','#'+id));ul.append(li);return;}
  const [mname,type,cat,power,acc,pp]=d,maxPP=Math.floor(pp*(5+m.ppUps[i])/5);
  li.style.setProperty('--t',dex.colours[type]);
  li.append(el('span','tm-mname',mname),typeChip(type),el('span','tm-mcat',dex.cats[cat]),
   el('span','tm-mnum',power?String(power):'—'),el('span','tm-mnum',acc&&acc<=100?acc+' %':'—'),el('span','tm-mpp',m.pp[i]+' / '+maxPP+' '+t('pp')));
  ul.append(li);
 });
 mv.append(ul);body.append(mv);

 // Statistiques : base, IV, EV, valeur (flèches de nature).
 const st=el('section','tm-stats');st.append(el('h3','',t('stats')));
 const table=el('table'),thead=el('thead'),hr=el('tr');
 for(const c of ['',t('base'),'IV','EV',t('value')])hr.append(el('th','',c));
 thead.append(hr);table.append(thead);
 const tb=el('tbody');let tot=[0,0,0,0];
 STATS.forEach((k,si)=>{
  const tr=el('tr'),base=sp?.s?.[si]??0,val=m.stats[si];tot=[tot[0]+base,tot[1]+m.ivs[si],tot[2]+m.evs[si],tot[3]+val];
  const th=el('th','',t('stat_'+k));if(fx?.up===si)th.className='is-up';if(fx?.down===si)th.className='is-down';
  const v=el('td','tm-val'),b=el('span','tm-bar'),f=el('i');f.style.width=Math.min(100,val/(k==='hp'?714:504)*100)+'%';b.append(f);v.append(el('span','',fmt(val)),b);
  const iv=el('td','',String(m.ivs[si]));if(m.ivs[si]===31)iv.className='is-max';
  tr.append(th,el('td','',String(base)),iv,el('td','',String(m.evs[si])),v);tb.append(tr);
 });
 const tr=el('tr','tm-total');tr.append(el('th','',t('total')),...tot.map(n=>el('td','',fmt(n))));tb.append(tr);
 table.append(tb);st.append(table);body.append(st);
 art.append(more);
 return art;
}

// Page courante dans l'en-tête : la carte Équipe à la place de « Documentation ».
const doc=document.querySelector('.site-links a[href$="docs/index.html"]');
function head(){
 const on=!panel.hidden;card.removeAttribute('aria-selected');
 if(on){card.setAttribute('aria-current','page');doc?.removeAttribute('aria-current');}else card.removeAttribute('aria-current');
}
const show0=show;show=(...a)=>{show0(...a);head();if(a[0]==='team')render();};
// Tab navigation restores the previous vertical position.
addEventListener('bb2-profile-progress',render);
render();head();
})();
