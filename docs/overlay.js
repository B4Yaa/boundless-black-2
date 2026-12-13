/* FR : overlay OBS — équipe et badges sur fond transparent.
   Données : fragment #d=<base64url de JSON> écrit par la page Équipe (team.js, obsLink) ; options : show=team,badges et layout=row|column.
   Mode direct (#live=1&l=fr|en) : fond vert pour le filtre « Clé de couleur » d'OBS, données reçues de l'onglet du site par BroadcastChannel.
   Le lien peut venir de n'importe qui : chaque valeur est vérifiée et le texte n'est inséré qu'avec textContent. */
(()=>{
'use strict';
const root=document.getElementById('ov');
const args=new URLSearchParams(location.hash.slice(1));
const IMG=/^img\/[\w/.-]+\.png$/;
const safeImg=s=>typeof s==='string'&&IMG.test(s)&&!s.includes('..')?s:null;
const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max?x:null;

function decode(s){
 try{
  const bin=atob(s.replace(/-/g,'+').replace(/_/g,'/'));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin,c=>c.charCodeAt(0))));
 }catch{return null;}
}
// Ne garde que ce qui est valide ; une donnée hors bornes est ignorée.
function clean(d){
 if(!d||typeof d!=='object'||d.v!==1)return null;
 const out={lang:['fr','en','it','es','ja'].includes(d.l)?d.l:null,team:null,badges:null};
 if(Array.isArray(d.p)&&d.p.length<=6)out.team=d.p.filter(m=>m&&typeof m==='object').map(m=>({
  name:typeof m.n==='string'?m.n.slice(0,24):'',   // 24 : noms d'espèce longs (« Ursaking Lune Vermeille »)
  level:int(m.l,1,100),shiny:m.s===1,gender:int(m.g,0,1),img:safeImg(m.i)}));
 if(Array.isArray(d.b)&&d.b.length===2){const u=int(d.b[0],0,255),j=int(d.b[1],0,255);if(u!==null&&j!==null)out.badges={u,j};}
 return out;
}

const live=args.get('live')==='1';
const data=live?null:clean(decode(args.get('d')||''));
const show=new Set((args.get('show')||'team,badges').split(',').filter(x=>x==='team'||x==='badges'));
if(!show.size)show.add('team').add('badges');
root.classList.toggle('is-column',args.get('layout')==='column');
const browserLang=navigator.language?.toLowerCase().split('-')[0];
const lang=data?.lang||(['fr','en','it','es','ja'].includes(args.get('l'))?args.get('l'):null)||(['fr','en','it','es','ja'].includes(browserLang)?browserLang:'en');
document.documentElement.lang=lang;
document.documentElement.classList.toggle('is-live',live);

const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const pic=(src,cls)=>{const i=el('img',cls);i.src=src;i.alt='';i.decoding='async';return i;};

// Libellés : clés team.* de i18n/<langue>/ui.json, comme sur le site.
const loadUi=id=>fetch('i18n/'+id+'/ui.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
Promise.all([loadUi(lang),lang==='en'?Promise.resolve(null):loadUi('en')]).then(([ui,base])=>{
 const t=k=>ui?.messages?.[k]||base?.messages?.[k]||'';
 if(!live){draw(data,t);return;}
 root.append(el('p','ov-empty',t('team.obs_live_waiting')));
 const chan=new BroadcastChannel('bb2-overlay');let last='';
 chan.onmessage=e=>{
  if(e.data?.type!=='team')return;
  const s=JSON.stringify(e.data.data),d=clean(e.data.data);
  if(s!==last&&d){last=s;draw(d,t);}
 };
 const hello=()=>chan.postMessage({type:'hello'});hello();setInterval(hello,2000);
});

function draw(data,t){
 root.replaceChildren();
 if(!data||(!data.team&&!data.badges)){root.append(el('p','ov-empty',t('team.obs_no_data')));return;}
 if(show.has('team')&&data.team){
  const team=el('div','ov-team');
  for(const m of data.team){
   const card=el('figure','ov-mon');
   const box=el('div','ov-pic');if(m.img)box.append(pic(m.img));card.append(box);
   const cap=el('figcaption');
   if(m.name)cap.append(el('span','ov-name',m.name));
   const line=el('span','ov-line');
   if(m.level!==null)line.append(el('span','',t('team.level_short')+' '+m.level));
   if(m.gender!==null)line.append(el('span','ov-gender '+(m.gender?'is-f':'is-m'),m.gender?'♀':'♂'));
   if(m.shiny)line.append(el('span','ov-shiny','★'));
   cap.append(line);card.append(cap);team.append(card);
  }
  root.append(team);
 }
 if(show.has('badges')&&data.badges&&window.BB2_BADGE_IMAGES){
  const wrap=el('div','ov-badges');
  for(const r of ['u','j']){
   const row=el('div','ov-badge-row');
   BB2_BADGE_IMAGES[r].forEach((src,i)=>row.append(pic(src,'ov-badge'+(data.badges[r]&1<<i?'':' is-off'))));
   wrap.append(row);
  }
  root.append(wrap);
 }
}
})();
