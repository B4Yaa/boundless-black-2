/* BB2 Shiny Hunt V2.3 — independent of the save reader and exploration storage. */
(()=>{
'use strict';
const KEY='bb2-shiny-hunt-v1';
const huntTitle=()=>window.BB2_LANG==='ja'?'✦ 色違い厳選':'✦ Shiny Hunt';
const base=new URL('.',document.currentScript?.src||location.href);
const fmt=n=>n.toLocaleString(BB2_I18N.locale);
const cap=n=>Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,Number.isSafeInteger(n)?n:0));
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const el=(tag,cls,text)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(text!==undefined)a.textContent=text;return a;};
const btn=(text,cls='bb2-sh-btn')=>{const b=el('button',cls,text);b.type='button';return b;};
function init(launch){
 const root=document.getElementById('pf-root'), dex=document.getElementById('dexdata');
 if(!root||!dex||!root.querySelector('.pf-heading')||document.getElementById('bb2-sh-dialog'))return false;
 const mons=BB2Core.getDex().mons, other=new Map((window.BB2_EN?.dex?.mons||[]).map(m=>[m.k,m]));
 if(!Array.isArray(mons)||!mons.length)throw new Error('Pokédex catalogue unavailable');
 const entries=mons.map(m=>{
  let terms;
  return {key:m.k,name:m.n,num:m.d,get terms(){return terms??=norm([m.n,m.frName,other.get(m.k)?.n,other.get(m.k)?.frName,...BB2Search.aliases('pokemon',m.k),m.d,'#'+m.d].filter(Boolean).join(' '));}};
 });
 const byKey=new Map(entries.map(m=>[m.key,m]));
 const s={target:null,counts:{},step:1,key:null,pad:null,paused:false,history:[],size:null,position:null};
 let storageOK=true, capture=null, frame=0, frameHost=null, prevPads=new Map(), ready=false, heldKeys=new Set();
 let detached=null, opening=false, preferPopup=false;
 const host=()=>detached?.win||window;
 const hostDoc=()=>host().document;
 const open=()=>!!detached||modal.open;
 // Kept local to the tracker, like its independent UI; no translation pack migration.
 const windowLabels={
  fr:{detach:'Détacher',attach:'Rattacher',popup:'Fenêtre séparée',pip:'Toujours au premier plan',blocked:'Fenêtre bloquée. Autorisez les pop-ups puis réessayez.',tip:'Gardez la documentation ouverte. Le clavier nécessite le focus du tracker ; la manette dépend du navigateur.',classic:'Pour garder cette fenêtre au premier plan, utilisez PowerToys (Win + Ctrl + T).',cancel:'Annuler',confirm:'Confirmer'},
  en:{detach:'Detach',attach:'Attach',popup:'Separate window',pip:'Always on top',blocked:'Window blocked. Allow pop-ups and try again.',tip:'Keep the documentation open. Keyboard shortcuts require tracker focus; controller input depends on the browser.',classic:'To keep this window on top, use PowerToys (Win + Ctrl + T).',cancel:'Cancel',confirm:'Confirm'},
  it:{detach:'Sgancia',attach:'Riaggancia',popup:'Finestra separata',pip:'Sempre in primo piano',blocked:'Finestra bloccata. Consenti i pop-up e riprova.',tip:'Lascia aperta la documentazione. Le scorciatoie da tastiera richiedono il focus del contatore; il controller dipende dal browser.',classic:'Per tenere la finestra in primo piano, usa PowerToys (Win + Ctrl + T).',cancel:'Annulla',confirm:'Conferma'},
  es:{detach:'Separar',attach:'Acoplar',popup:'Ventana independiente',pip:'Siempre visible',blocked:'Ventana bloqueada. Permite las ventanas emergentes y vuelve a intentarlo.',tip:'Mantén abierta la documentación. Los atajos de teclado requieren el foco del contador; el mando depende del navegador.',classic:'Para mantener la ventana en primer plano, usa PowerToys (Win + Ctrl + T).',cancel:'Cancelar',confirm:'Confirmar'}
 };
 windowLabels.ja={detach:'別ウィンドウ',attach:'元に戻す',popup:'別ウィンドウ',pip:'常に手前に表示',blocked:'ウィンドウがブロックされました。ポップアップを許可して再試行してください。',tip:'攻略サイトを開いたままにしてください。キーボード操作にはカウンターのフォーカスが必要です。コントローラーの入力はブラウザーによって異なります。',classic:'ウィンドウを常に手前に表示するにはPowerToys（Win + Ctrl + T）を使用してください。',cancel:'キャンセル',confirm:'確認'};
 const words=windowLabels[BB2_I18N.locale.split('-')[0]]||windowLabels.en;
 // Browser-specific instructions stay with the detached-window UI translations.
 const windowGuides={
  fr:{title:'Fenêtre indépendante — Opera GX',lines:[
   'Pour garder le tracker au premier plan sans barre d’adresse classique, activez le Picture-in-Picture interactif si votre version d’Opera GX le permet.',
   '1. Saisissez opera://flags dans la barre d’adresse.',
   '2. Recherchez New Automatic Video Conferencing Popout et New Automatic Video Popout, puis réglez les deux options sur Enabled.',
   '3. Redémarrez Opera GX, ouvrez la documentation et cliquez sur Détacher dans le Shiny Hunt Tracker.',
   'Ces options sont expérimentales. Si elles sont absentes ou si le mode ne fonctionne pas, le tracker reste utilisable dans une fenêtre séparée classique. Gardez la documentation ouverte.'
  ]},
  en:{title:'Detached window — Opera GX',lines:[
   'To keep the tracker on top without the standard address bar, enable interactive Picture-in-Picture if your version of Opera GX supports it.',
   '1. Enter opera://flags in the address bar.',
   '2. Search for New Automatic Video Conferencing Popout and New Automatic Video Popout, then set both options to Enabled.',
   '3. Restart Opera GX, open the documentation and click Detach in the Shiny Hunt Tracker.',
   'These are experimental flags. If they are missing or the mode does not work, you can still use the tracker in a standard separate window. Keep the documentation open.'
  ]},
  it:{title:'Finestra separata — Opera GX',lines:[
   'Per mantenere il contatore in primo piano senza la normale barra degli indirizzi, attiva il Picture-in-Picture interattivo se la tua versione di Opera GX lo supporta.',
   '1. Digita opera://flags nella barra degli indirizzi.',
   '2. Cerca New Automatic Video Conferencing Popout e New Automatic Video Popout, quindi imposta entrambe le opzioni su Enabled.',
   '3. Riavvia Opera GX, apri la documentazione e fai clic su Sgancia nello Shiny Hunt Tracker.',
   'Queste opzioni sono sperimentali. Se non sono disponibili o la modalità non funziona, puoi comunque usare il contatore in una normale finestra separata. Lascia aperta la documentazione.'
  ]},
  es:{title:'Ventana independiente — Opera GX',lines:[
   'Para mantener el contador en primer plano sin la barra de direcciones habitual, activa el Picture-in-Picture interactivo si tu versión de Opera GX lo admite.',
   '1. Escribe opera://flags en la barra de direcciones.',
   '2. Busca New Automatic Video Conferencing Popout y New Automatic Video Popout y configura ambas opciones en Enabled.',
   '3. Reinicia Opera GX, abre la documentación y pulsa Separar en el Shiny Hunt Tracker.',
   'Estas opciones son experimentales. Si no están disponibles o el modo no funciona, puedes seguir usando el contador en una ventana independiente normal. Mantén abierta la documentación.'
  ]}
 };
 windowGuides.ja={title:'別ウィンドウ — Opera GX',lines:['アドレスバーなしで常に手前に表示するには、対応するOpera GXでインタラクティブなピクチャーインピクチャーを有効にしてください。','1. アドレスバーに opera://flags と入力します。','2. New Automatic Video Conferencing Popout と New Automatic Video Popout を検索し、両方を Enabled に設定します。','3. Opera GXを再起動し、攻略サイトの色違い厳選カウンターで「別ウィンドウ」を選択します。','これらは実験的な設定です。利用できない場合も通常の別ウィンドウでカウンターを使用できます。攻略サイトは開いたままにしてください。']};
 const windowGuide=windowGuides[BB2_I18N.locale.split('-')[0]]||windowGuides.en;
 try{
  const a=JSON.parse(localStorage.getItem(KEY)||'null');
  if(a&&typeof a==='object'){
   s.target=byKey.has(a.target)?a.target:null;
   for(const [k,v] of Object.entries(a.counts||{}))if(byKey.has(k)&&Number.isSafeInteger(v)&&v>=0)s.counts[k]=v;
   if(Number.isSafeInteger(a.step)&&a.step>=1&&a.step<=999)s.step=a.step;
   if(a.key&&typeof a.key.code==='string'&&typeof a.key.label==='string')s.key={code:a.key.code,label:a.key.label,ctrl:!!a.key.ctrl,alt:!!a.key.alt,shift:!!a.key.shift,meta:!!a.key.meta};
   if(a.pad&&Number.isInteger(a.pad.button)&&a.pad.button>=0&&typeof a.pad.id==='string')s.pad={id:a.pad.id,button:a.pad.button};
   s.paused=!!a.paused;
   if(Array.isArray(a.history))s.history=a.history.filter(h=>h&&typeof h.id==='string'&&byKey.has(h.key)&&Number.isSafeInteger(h.count)&&h.count>=0&&Number.isFinite(h.at));
   if(a.size&&Number.isFinite(a.size.w)&&Number.isFinite(a.size.h))s.size={w:a.size.w,h:a.size.h};
   if(a.position&&Number.isFinite(a.position.x)&&Number.isFinite(a.position.y))s.position={x:a.position.x,y:a.position.y};
  }
 }catch{storageOK=false;}
 // V1/V2 allowed switching targets without creating archive entries.
 // Make those existing, unfinished counters accessible from History as well.
 let migrated=false;
 for(const [key,n] of Object.entries(s.counts)){
  if(key===s.target)continue;
  if(n>0&&!s.history.some(h=>h.kind==='paused'&&h.key===key))
   s.history.push({id:huntId(),kind:'paused',key,count:n,at:Date.now(),legacy:true});
  delete s.counts[key];migrated=true;
 }
 const style=el('link');style.rel='stylesheet';style.href=new URL('shiny-hunt.css?v=2.3',base).href;style.id='bb2-sh-styles';if(!document.getElementById(style.id))document.head.append(style);
 // The launcher already exists; the dialog is constructed only on first click.

 const modal=el('dialog','bb2-sh-dialog');modal.id='bb2-sh-dialog';modal.setAttribute('aria-labelledby','bb2-sh-title');
 const inner=el('div','bb2-sh-inner'), top=el('div','bb2-sh-top'), title=el('h2','', huntTitle());title.id='bb2-sh-title';
 const close=btn('×','bb2-sh-close');close.setAttribute('aria-label',BB2_I18N.t("hunt.close"));const tools=el('div','bb2-sh-top-tools'), help=btn(BB2_I18N.t("hunt.how_to_set_up")), history=btn(BB2_I18N.t("hunt.history"));
 help.setAttribute('aria-expanded','false');history.setAttribute('aria-expanded','false');
 const detach=btn(words.detach||'Detach','bb2-sh-btn bb2-sh-detach');
 const detachIcon=el('span','bb2-sh-detach-icon','↗');detachIcon.setAttribute('aria-hidden','true');
 const detachText=el('span','',words.detach||'Detach');detach.replaceChildren(detachIcon,detachText);
 const detachNotice=el('p','bb2-sh-window-notice');detachNotice.hidden=true;detachNotice.setAttribute('role','status');
 tools.append(help,history,detach,close);top.append(title,tools);inner.append(top,detachNotice);
 const searchWrap=el('div','bb2-sh-search'), search=el('input','bb2-sh-input');search.type='search';search.placeholder=BB2_I18N.t("hunt.search_for_a_pokemon");search.autocomplete='off';search.setAttribute('aria-label',search.placeholder);
 search.setAttribute('aria-controls','bb2-sh-results');
 const results=el('div','bb2-sh-results');results.id='bb2-sh-results';results.hidden=true;
 searchWrap.append(search,results);inner.append(searchWrap);
 const display=el('section','bb2-sh-display'), art=el('div','bb2-sh-art'), sprite=el('img','bb2-sh-sprite'), placeholder=el('span','bb2-sh-placeholder','✦');
 sprite.alt='';sprite.hidden=true;art.append(sprite,placeholder);
 const monName=el('strong','bb2-sh-name'), spriteNote=el('small','bb2-sh-sprite-note');spriteNote.hidden=true;
 const counterLabel=el('span','bb2-sh-muted',BB2_I18N.t("hunt.encounters_ee9316")), count=el('output','bb2-sh-count');count.setAttribute('aria-live','polite');count.setAttribute('aria-atomic','true');
 const actions=el('div','bb2-sh-actions'), minus=btn('−1'), plus=btn('+1','bb2-sh-btn bb2-sh-primary'), later=btn(BB2_I18N.t("hunt.later"));
 const got=btn(BB2_I18N.t("hunt.got_it"),'bb2-sh-btn bb2-sh-got');
 const catchPrompt=el('div','bb2-sh-catch-prompt'), catchText=el('p'), catchActions=el('div','bb2-sh-actions'), catchCancel=btn(words.cancel||'Cancel'), catchConfirm=btn(words.confirm||'Confirm','bb2-sh-btn bb2-sh-got');
 catchPrompt.hidden=true;catchPrompt.setAttribute('role','group');catchPrompt.setAttribute('aria-live','polite');catchActions.append(catchCancel,catchConfirm);catchPrompt.append(catchText,catchActions);
 actions.append(minus,plus,later);display.append(art,monName,spriteNote,counterLabel,count,actions,got,catchPrompt);inner.append(display);
 const settings=el('div','bb2-sh-settings'), stepRow=el('div','bb2-sh-row',BB2_I18N.t("hunt.encounters_per_press")), step=el('input','bb2-sh-input bb2-sh-step');step.type='number';step.min='1';step.max='999';step.step='1';step.value=String(s.step);const stepBox=el('div','bb2-sh-stepbox'), arrows=el('div','bb2-sh-arrows'), up=btn('','bb2-sh-arrow bb2-sh-up'), down=btn('','bb2-sh-arrow bb2-sh-down');
 up.setAttribute('aria-label',BB2_I18N.t("hunt.increase"));down.setAttribute('aria-label',BB2_I18N.t("hunt.decrease"));
 step.setAttribute('aria-label',BB2_I18N.t("hunt.encounters_per_press"));arrows.append(up,down);stepBox.append(step,arrows);stepRow.append(stepBox);settings.append(stepRow);
 const keyRow=el('div','bb2-sh-row'), keyLabel=el('span','',BB2_I18N.t("hunt.keyboard")), keyBind=btn(''), keyClear=btn('×','bb2-sh-btn bb2-sh-clear');
 keyClear.setAttribute('aria-label',BB2_I18N.t("hunt.clear_keyboard_binding"));keyRow.append(keyLabel,keyBind,keyClear);
 const padRow=el('div','bb2-sh-row'), padLabel=el('span','',BB2_I18N.t("hunt.controller")), padBind=btn(''), padClear=btn('×','bb2-sh-btn bb2-sh-clear');
 padClear.setAttribute('aria-label',BB2_I18N.t("hunt.clear_controller_binding"));padRow.append(padLabel,padBind,padClear);
 const pause=btn('','bb2-sh-btn bb2-sh-pause'), hint=el('p','bb2-sh-hint'), connection=el('small','bb2-sh-muted'), warning=el('small','bb2-sh-warning');
 warning.hidden=true;
 settings.append(keyRow,padRow,connection,pause,hint,warning);inner.append(settings);
 const secondary=el('section','bb2-sh-secondary'), back=btn(BB2_I18N.t("hunt.back_to_counter")), panelTitle=el('h3'), panelBody=el('div','bb2-sh-panel-body');
 secondary.hidden=true;secondary.append(back,panelTitle,panelBody);inner.append(secondary);
 modal.append(inner);document.body.append(modal);
 let panel=null;
 const helpText=[
  [BB2_I18N.t("hunt.reset_hunting"),BB2_I18N.t("hunt.in_desmume_enable_config_background_input_disable_background_paus")],
  [BB2_I18N.t("hunt.set_up_the_shortcut"),BB2_I18N.t("hunt.assign_the_same_reset_key_or_controller_button_in_your_emulator_a")],
  [BB2_I18N.t("hunt.chain_hunting"),BB2_I18N.t("hunt.for_chain_hunting_preferably_disable_background_input_and_pause_t")],
  [BB2_I18N.t("hunt.shiny_caught"),BB2_I18N.t("hunt.confirm_the_catch_using_got_it_then_save_in_game_the_next_complet")]
 ];
 function renderHistory(){
  panelBody.replaceChildren();
  if(!s.history.length){panelBody.append(el('p','bb2-sh-muted',BB2_I18N.t("hunt.no_saved_hunts")));return;}
  for(const h of [...s.history].reverse()){
   const m=byKey.get(h.key);if(!m)continue;
   const row=el('div','bb2-sh-history-row'), img=el('img','bb2-sh-history-sprite'), info=el('div','bb2-sh-history-info'), badge=el('small','bb2-sh-history-status');
   img.alt=m.name;img.src=new URL('img/shiny/'+m.key+'.png',base).href;img.addEventListener('error',()=>{img.hidden=true;});
   const status=h.kind==='paused'?'paused':window.bb2Profile?.getHuntShinyStatus?.(h.id)||'unverified';
   const labels={paused:BB2_I18N.t("hunt.on_hold"),pending:BB2_I18N.t("hunt.awaiting_save"),confirmed:BB2_I18N.t("hunt.save_verified"),rejected:BB2_I18N.t("hunt.not_found_in_save"),unverified:BB2_I18N.t("hunt.unverified")};
   badge.dataset.status=status;badge.textContent=labels[status]||labels.unverified;
   const date=new Intl.DateTimeFormat(BB2_I18N.locale,{dateStyle:'short',timeStyle:'short'}).format(new Date(h.at));
   info.append(el('strong','',m.name),el('small','bb2-sh-muted',fmt(h.count)+' '+BB2_I18N.t("hunt.encounters")+(h.legacy?'':' · '+date)),badge);
   row.append(img,info);
   if(h.kind==='paused'){
    const resume=btn(BB2_I18N.t("hunt.resume"),'bb2-sh-btn bb2-sh-resume');
    resume.addEventListener('click',()=>{select(m);showPanel(null);});
    row.append(resume);
   }
   panelBody.append(row);
  }
 }
 function showPanel(which){
  cancelCatch();cancelCapture();panel=which;secondary.hidden=!which;searchWrap.hidden=display.hidden=settings.hidden=!!which;
  help.setAttribute('aria-expanded',String(which==='help'));history.setAttribute('aria-expanded',String(which==='history'));
  if(which==='help'){
   panelTitle.textContent=BB2_I18N.t("hunt.how_to_set_up");panelBody.replaceChildren();
   if(detached){const section=el('div','bb2-sh-guide-section');section.append(el('strong','',detached.mode==='pip'?words.pip:words.popup),el('p','',words.tip+(detached.mode==='popup'?' '+words.classic:'')));panelBody.append(section);}
   const operaGuide=el('div','bb2-sh-guide-section');operaGuide.append(el('strong','',windowGuide.title));
   for(const line of windowGuide.lines)operaGuide.append(el('p','',line));
   panelBody.append(operaGuide);
   for(const [heading,body] of helpText){const section=el('div','bb2-sh-guide-section');section.append(el('strong','',heading),el('p','',body));panelBody.append(section);}
  }else if(which==='history'){panelTitle.textContent=BB2_I18N.t("hunt.hunt_history");renderHistory();}
  if(which)back.focus();else close.focus();
  if(modal.open&&s.position&&!s.size)restoreSize();
 }
 help.addEventListener('click',()=>showPanel(panel==='help'?null:'help'));
 history.addEventListener('click',()=>showPanel(panel==='history'?null:'history'));
 back.addEventListener('click',()=>showPanel(null));
 window.addEventListener('bb2-profile-progress',()=>{if(panel==='history')renderHistory();});
 // Eight pointer handles keep resize independent of the scrolling content.
 function fitSize(w,h){return {w:Math.max(Math.min(300,innerWidth-24),Math.min(w,innerWidth-24)),h:Math.max(Math.min(270,innerHeight-24),Math.min(h,innerHeight-24))};}
 function setPosition(left,top,w,h){
  modal.style.margin='0';modal.style.inset='auto';
  modal.style.left=Math.max(12,Math.min(left,innerWidth-w-12))+'px';
  modal.style.top=Math.max(12,Math.min(top,innerHeight-h-12))+'px';
 }
 function setSize(w,h,left,top){
  const size=fitSize(w,h);modal.style.width=size.w+'px';modal.style.height=size.h+'px';
  setPosition(left,top,size.w,size.h);
 }
 function rememberPosition(){
  const r=modal.getBoundingClientRect();s.position={x:r.left,y:r.top};
 }
 function restoreSize(){
  if(s.size){
   const size=fitSize(s.size.w,s.size.h);
   setSize(size.w,size.h,s.position?.x??(innerWidth-size.w)/2,s.position?.y??(innerHeight-size.h)/2);
  }else if(s.position){
   const r=modal.getBoundingClientRect();setPosition(s.position.x,s.position.y,r.width,r.height);
  }
 }
 // Drag using empty/non-interactive space, without stealing controls or resize handles.
 let drag=null;
 const noDrag='button,input,textarea,select,label,a,summary,[contenteditable],[role="button"],[role="link"],.bb2-sh-results,.bb2-sh-resize';
 inner.addEventListener('pointerdown',e=>{
  if(detached||!modal.open||drag||e.button!==0||e.pointerType!=='mouse'||!(e.target instanceof Element)||e.target.closest(noDrag))return;
  const r=modal.getBoundingClientRect(), ir=inner.getBoundingClientRect();
  if(e.clientX>=ir.left+inner.clientWidth||e.clientY>=ir.top+inner.clientHeight)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top,moved:false};
  e.preventDefault();inner.setPointerCapture(e.pointerId);
 });
 inner.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.hypot(dx,dy)<4)return;
  if(!drag.moved){drag.moved=true;modal.classList.add('bb2-sh-dragging');}
  const r=modal.getBoundingClientRect();
  setPosition(drag.left+dx,drag.top+dy,r.width,r.height);
 });
 function endDrag(e){
  if(!drag||drag.id!==e.pointerId)return;
  const moved=drag.moved;drag=null;modal.classList.remove('bb2-sh-dragging');
  if(inner.hasPointerCapture(e.pointerId))inner.releasePointerCapture(e.pointerId);
  if(moved){rememberPosition();save();}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])inner.addEventListener(event,endDrag);
 for(const dir of ['n','ne','e','se','s','sw','w','nw']){
  const handle=el('div','bb2-sh-resize bb2-sh-resize-'+dir);handle.setAttribute('aria-hidden','true');modal.append(handle);
  handle.addEventListener('pointerdown',e=>{
   if(e.button!==0)return;e.preventDefault();e.stopPropagation();
   const r=modal.getBoundingClientRect(), x=e.clientX,y=e.clientY;
   handle.setPointerCapture(e.pointerId);
   const move=ev=>{
    const dx=ev.clientX-x,dy=ev.clientY-y, w=r.width+(dir.includes('e')?dx:dir.includes('w')?-dx:0), h=r.height+(dir.includes('s')?dy:dir.includes('n')?-dy:0);
    const size=fitSize(w,h);setSize(size.w,size.h,dir.includes('w')?r.right-size.w:r.left,dir.includes('n')?r.bottom-size.h:r.top);
   };
   const end=()=>{handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',end);const r=modal.getBoundingClientRect();s.size={w:r.width,h:r.height};rememberPosition();save();};
   handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',end);
  });
 }
 window.addEventListener('resize',()=>{if(modal.open&&(s.size||s.position))restoreSize();});
 function save(){
  try{localStorage.setItem(KEY,JSON.stringify(s));storageOK=true;}catch{storageOK=false;}
  warning.hidden=storageOK;warning.textContent=BB2_I18N.t("hunt.local_storage_unavailable_this_hunt_will_not_be_saved");
 }
 function current(){return s.target?s.counts[s.target]||0:0;}
 function renderCount(){count.textContent=fmt(current());plus.textContent='+'+s.step;minus.disabled=!s.target||current()===0;plus.disabled=!s.target;later.disabled=!s.target;got.disabled=!s.target;up.disabled=s.step>=999;down.disabled=s.step<=1;}
 function add(delta){if(!s.target)return;s.counts[s.target]=cap(Math.min(Number.MAX_SAFE_INTEGER,Math.max(0,current()+delta)));save();renderCount();}
 function renderTarget(){
  cancelCatch();
  const m=byKey.get(s.target);monName.textContent=m?.name||BB2_I18N.t("hunt.choose_a_pokemon");
  sprite.hidden=true;placeholder.hidden=false;spriteNote.hidden=true;
  if(m){
   sprite.alt=m.name+' shiny';sprite.src=new URL('img/shiny/'+m.key+'.png',base).href;
  }else sprite.removeAttribute('src');
  renderCount();
 }
 sprite.addEventListener('load',()=>{if(s.target){sprite.hidden=false;placeholder.hidden=true;spriteNote.hidden=true;}});
 sprite.addEventListener('error',()=>{if(!s.target)return;sprite.hidden=true;placeholder.hidden=false;spriteNote.hidden=false;spriteNote.textContent=BB2_I18N.t("hunt.shiny_sprite_unavailable_for_this_form");});
 function huntId(){return typeof crypto.randomUUID==='function'?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
 function parkTarget(){
  if(!s.target)return;
  const key=s.target,n=current();
  s.history=s.history.filter(h=>h.kind!=='paused'||h.key!==key);
  s.history.push({id:huntId(),kind:'paused',key,count:n,at:Date.now()});
  delete s.counts[key];s.target=null;
 }
 function select(m){
  if(s.target!==m.key){
   if(s.target){if(current()>0)parkTarget();else{delete s.counts[s.target];s.target=null;}}
   const parked=s.history.find(h=>h.kind==='paused'&&h.key===m.key);
   if(parked){
    s.counts[m.key]=parked.count;
    s.history=s.history.filter(h=>h.kind!=='paused'||h.key!==m.key);
   }
   s.target=m.key;
  }
  search.value=m.name;results.hidden=true;cancelCapture();save();renderTarget();search.blur();
 }
 function suggestions(){
  const q=norm(search.value), matches=q?entries.map(m=>({m,score:BB2Search.score(m.terms,q)})).filter(r=>Number.isFinite(r.score)).sort((a,b)=>a.score-b.score||Number(norm(b.m.name).startsWith(q))-Number(norm(a.m.name).startsWith(q))).slice(0,15).map(r=>r.m):[];
  results.replaceChildren();
  if(q&&!matches.length)results.append(el('span','bb2-sh-no-results',BB2_I18N.t("hunt.no_pokemon_found")));
  for(const m of matches){const b=btn(m.name+' · #'+m.num,'bb2-sh-result');b.addEventListener('click',()=>select(m));results.append(b);}
  results.hidden=!q;return matches;
 }
 search.addEventListener('input',suggestions);search.addEventListener('focus',()=>{if(search.value) suggestions();});
 search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const m=suggestions()[0];if(m)select(m);}else if(e.key==='ArrowDown'&&!results.hidden){e.preventDefault();results.querySelector('button')?.focus();}});
 results.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const next=e.key==='ArrowDown'?hostDoc().activeElement?.nextElementSibling:hostDoc().activeElement?.previousElementSibling; (next||search).focus();}});
 inner.addEventListener('click',e=>{if(!searchWrap.contains(e.target))results.hidden=true;});
 minus.addEventListener('click',()=>add(-1));plus.addEventListener('click',()=>add(s.step));
 later.addEventListener('click',()=>{
  if(!s.target)return;
  parkTarget();search.value='';results.hidden=true;cancelCapture();save();renderTarget();
 });
 function changeStep(v){s.step=Number.isFinite(v)?Math.max(1,Math.min(999,Math.trunc(v))):1;step.value=String(s.step);save();renderCount();}
 step.addEventListener('change',()=>changeStep(Number(step.value)));
 up.addEventListener('click',()=>changeStep(s.step+1));down.addEventListener('click',()=>changeStep(s.step-1));
 let catchKey=null;
 function cancelCatch(){catchKey=null;catchPrompt.hidden=true;got.hidden=false;}
 got.addEventListener('click',()=>{
  const m=byKey.get(s.target);if(!m)return;
  if(!detached){if(confirm(BB2_I18N.t('hunt.confirm',{name:m.name})))completeCatch(m);return;}
  // Native confirm dialogs are not reliable in Document Picture-in-Picture.
  cancelCapture();catchKey=m.key;catchText.textContent=BB2_I18N.t('hunt.confirm',{name:m.name});
  catchPrompt.hidden=false;got.hidden=true;catchCancel.focus();
 });
 catchCancel.addEventListener('click',()=>{cancelCatch();got.focus();});
 catchConfirm.addEventListener('click',()=>{const m=byKey.get(catchKey);cancelCatch();if(m&&m.key===s.target)completeCatch(m);});
 function completeCatch(m){
  const id=huntId();
  const h={id,key:m.key,count:current(),at:Date.now()};
  const api=window.bb2Profile;
  if(typeof api?.declareHuntShiny!=='function'){
   if(detached){detachNotice.hidden=false;detachNotice.textContent=BB2_I18N.t("hunt.profile_module_is_outdated_refresh_the_page_before_confirming_the");}
   else alert(BB2_I18N.t("hunt.profile_module_is_outdated_refresh_the_page_before_confirming_the"));return;
  }
  if(api.declareHuntShiny(m.key,id)!=='pending')return;
  s.history.push(h);delete s.counts[m.key];s.target=null;search.value='';results.hidden=true;cancelCapture();save();renderTarget();
 }
 function renderBinds(){
  keyBind.textContent=capture==='key'?BB2_I18N.t("hunt.press_a_key"):s.key?.label||BB2_I18N.t("hunt.bind");
  padBind.textContent=capture==='pad'?BB2_I18N.t("hunt.press_a_button"):s.pad?BB2_I18N.t("hunt.button")+s.pad.button:BB2_I18N.t("hunt.bind");
  padBind.title=s.pad?.id||'';
  keyClear.disabled=!s.key;padClear.disabled=!s.pad;
  pause.textContent=s.paused?BB2_I18N.t("hunt.resume_shortcuts"):BB2_I18N.t("hunt.ii_pause_shortcuts");
  pause.setAttribute('aria-pressed',String(s.paused));
  hint.textContent='';hint.hidden=true;
 }
 function cancelCapture(){capture=null;renderBinds();}
 keyBind.addEventListener('click',()=>{capture=capture==='key'?null:'key';renderBinds();keyBind.blur();});
 padBind.addEventListener('click',()=>{capture=capture==='pad'?null:'pad';ready=false;renderBinds();padBind.blur();});
 keyClear.addEventListener('click',()=>{s.key=null;cancelCapture();save();});
 padClear.addEventListener('click',()=>{s.pad=null;cancelCapture();save();});
 pause.addEventListener('click',()=>{s.paused=!s.paused;cancelCapture();save();});
 const eligible=()=>open()&&!panel&&!catchKey&&!hostDoc().hidden&&hostDoc().hasFocus();
 const padEligible=()=>open()&&!panel&&!catchKey&&!hostDoc().hidden&&(!!detached||hostDoc().hasFocus());
 const editable=e=>!!e.target?.closest?.('input,textarea,select,[contenteditable="true"]');
 const modifierCodes=/^(Shift|Control|Alt|Meta)(Left|Right)$/;
 function sameKey(e,b){return b&&e.code===b.code&&e.ctrlKey===b.ctrl&&e.altKey===b.alt&&e.shiftKey===b.shift&&e.metaKey===b.meta;}
 function keyDown(e){
  if(detached&&catchKey&&e.key==='Escape'){e.preventDefault();cancelCatch();got.focus();return;}
  if(!eligible())return;
  if(capture==='key'){
   if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancelCapture();return;}
   if(e.repeat||modifierCodes.test(e.code)||!e.code||e.code==='Unidentified')return;
   e.preventDefault();e.stopImmediatePropagation();
   // Browser-reserved combinations may not reach a website at all.
   const label=[e.ctrlKey?'Ctrl':'',e.altKey?'Alt':'',e.shiftKey?'Shift':'',e.metaKey?'Meta':'',e.code==='Space'?'Space':e.key.length===1?e.key.toUpperCase():e.key].filter(Boolean).join(' + ');
   s.key={code:e.code,label,ctrl:e.ctrlKey,alt:e.altKey,shift:e.shiftKey,meta:e.metaKey};heldKeys.add(e.code);cancelCapture();save();return;
  }
  if(capture||editable(e)||s.paused||!s.target||!sameKey(e,s.key))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(e.repeat||heldKeys.has(e.code))return;
  heldKeys.add(e.code);add(s.step);
 }
 window.addEventListener('keydown',keyDown,true);
 const keyUp=e=>heldKeys.delete(e.code);
 window.addEventListener('keyup',keyUp,true);
 function pads(){
  try{const nav=host().navigator;return typeof nav.getGamepads==='function'?Array.from(nav.getGamepads()).filter(Boolean):[];}catch{return [];}
 }
 function tick(){
  if(!open())return;
  const connected=pads(), active=padEligible();
  connection.textContent=connected.length?BB2_I18N.t("hunt.controller_detected"):BB2_I18N.t("hunt.press_a_controller_button_to_detect_it");
  const next=new Map(), edges=[];
  for(const pad of connected){
   const key=pad.index+'|'+pad.id, now=Array.from(pad.buttons,b=>!!b.pressed||b.value>=0.65), before=prevPads.get(key);
   next.set(key,now);
   if(active&&ready&&before)now.forEach((v,i)=>{if(v&&!before[i])edges.push({id:pad.id,button:i});});
  }
  if(active&&eligible()&&capture==='pad'&&edges.length){
   s.pad=edges[0];cancelCapture();save();
  }else if(active&&!capture&&!s.paused&&s.target&&s.pad&&edges.some(e=>e.id===s.pad.id&&e.button===s.pad.button))add(s.step);
  prevPads=next;ready=active;scheduleFrame();
 }
 function loseFocus(){ready=false;heldKeys.clear();}
 function stopFrame(){if(frameHost&&frame)try{frameHost.cancelAnimationFrame(frame);}catch{}frame=0;frameHost=null;loseFocus();prevPads.clear();}
 function scheduleFrame(){frameHost=host();frame=frameHost.requestAnimationFrame(tick);}
 function startFrame(){stopFrame();scheduleFrame();}
 function setWindowNotice(text){detachNotice.textContent=text;detachNotice.hidden=!text;}
 function setDetachedControls(active){
  detachIcon.textContent=active?'↙':'↗';detachText.textContent=active?(words.attach||'Attach'):(words.detach||'Detach');
  detach.title=detachText.textContent;detach.setAttribute('aria-label',detachText.textContent);
 }
 function returnToPage(reopen=true,closeWindow=true){
  const d=detached;if(!d)return;
  detached=null;stopFrame();cancelCatch();cancelCapture();
  try{
   d.win.removeEventListener('keydown',keyDown,true);d.win.removeEventListener('keyup',keyUp,true);
   d.win.removeEventListener('blur',loseFocus);d.doc.removeEventListener('visibilitychange',loseFocus);
   d.win.removeEventListener('pagehide',d.onClose);
  }catch{/* Child may already have navigated or closed. */}
  modal.prepend(inner);setDetachedControls(false);setWindowNotice('');
  if(closeWindow)try{d.win.close();}catch{}
  if(reopen){if(!modal.open)modal.showModal();restoreSize();startFrame();detach.focus();}
 }
 function attachWindow(win,mode){
  const doc=win.document;
  doc.title=(window.BB2_LANG==='ja'?'色違い厳選':'Shiny Hunt')+' · Boundless Black 2';doc.documentElement.lang=BB2_I18N.locale;
  const computed=getComputedStyle(document.body), rootStyle=getComputedStyle(document.documentElement);
  doc.documentElement.style.colorScheme='dark';
  for(const name of ['--ink','--bg','--card','--line','--soft','--muted','--accent'])doc.documentElement.style.setProperty(name,rootStyle.getPropertyValue(name));
  doc.body.className='bb2-sh-window-body';doc.body.style.font=computed.font;doc.body.style.margin='0';doc.body.style.background=computed.backgroundColor;doc.body.style.color=computed.color;
  const css=doc.createElement('style');
  try{css.textContent=Array.from(document.getElementById('bb2-sh-styles').sheet.cssRules,r=>r.cssText).join('\n');doc.head.append(css);}catch{
   const link=doc.createElement('link');link.rel='stylesheet';link.href=style.href;doc.head.append(link);
  }
  const shell=doc.createElement('div');shell.className='bb2-sh-dialog bb2-sh-detached';doc.body.append(shell);
  const d={win,doc,mode,onClose:()=>{if(detached===d)returnToPage(true,false);}};
  stopFrame();cancelCatch();cancelCapture();if(drag)endDrag({pointerId:drag.id});
  detached=d;modal.close();shell.append(inner);setDetachedControls(true);
  setWindowNotice((mode==='pip'?words.pip:words.popup)+' · '+words.tip+(mode==='popup'?' '+words.classic:''));
  if(panel==='help')showPanel('help');
  win.addEventListener('keydown',keyDown,true);win.addEventListener('keyup',keyUp,true);
  win.addEventListener('blur',loseFocus);doc.addEventListener('visibilitychange',loseFocus);
  win.addEventListener('pagehide',d.onClose,{once:true});
  startFrame();detach.focus();
 }
 async function detachTracker(){
  if(detached){returnToPage();return;}
  if(opening||!modal.open)return;
  opening=true;detach.disabled=true;
  const width=Math.max(330,Math.min(520,Math.round(modal.getBoundingClientRect().width)||410));
  const height=Math.max(400,Math.min(740,Math.round(modal.getBoundingClientRect().height)||640));
  let win=null,mode='popup';
  try{
   if(!preferPopup&&typeof window.documentPictureInPicture?.requestWindow==='function'){
    try{win=await window.documentPictureInPicture.requestWindow({width,height});mode='pip';}catch{preferPopup=true;}
   }
   if(!win&&modal.open)win=window.open('about:blank','_blank',`popup,width=${width},height=${height},resizable=yes,scrollbars=yes`);
   if(!win){preferPopup=true;setWindowNotice(words.blocked);return;}
   if(!modal.open){win.close();return;}
   attachWindow(win,mode);
  }catch(error){
   if(detached)returnToPage(true);else if(win)try{win.close();}catch{}
   preferPopup=true;setWindowNotice(words.blocked);console.warn('[BB2 Shiny Hunt] Detach failed',error);
  }finally{opening=false;detach.disabled=false;}
 }
 detach.addEventListener('click',detachTracker);setDetachedControls(false);
 // The tracker deliberately keeps the original Profile API and storage owner.
 // Close the child on navigation/reload rather than leave a dead interface.
 window.addEventListener('pagehide',()=>{if(detached)returnToPage(false);});
 window.addEventListener('blur',loseFocus);document.addEventListener('visibilitychange',loseFocus);
 function openTracker(){
  if(detached){try{detached.win.focus();}catch{}return;}
  if(modal.open)return;search.value=byKey.get(s.target)?.name||'';results.hidden=true;renderTarget();renderBinds();
  warning.hidden=storageOK;modal.showModal();showPanel(null);restoreSize();close.focus();startFrame();
 }
 launch.addEventListener('click',openTracker);
 close.addEventListener('click',()=>{if(detached)returnToPage(false);else modal.close();});
 modal.addEventListener('cancel',e=>{if(capture){e.preventDefault();cancelCapture();}});
 modal.addEventListener('close',()=>{if(detached||modal.open)return;if(drag)endDrag({pointerId:drag.id});stopFrame();cancelCatch();cancelCapture();launch.focus();});
 renderTarget();renderBinds();if(migrated&&storageOK)save();
 function mountLaunch(){
  const heading=document.querySelector('#pf-root .pf-heading');
  if(heading&&launch.parentNode!==heading)heading.append(launch);
 }
 mountLaunch();
 // The profile can be rebuilt after startup; retain the same event handlers and dialog.
 const mountObserver=new MutationObserver(mountLaunch);
 mountObserver.observe(root,{childList:true,subtree:true});
 return openTracker;
}
function boot(){
 if(document.getElementById('bb2-sh-dialog'))return;
 const root=document.getElementById('pf-root');
 if(!root){console.warn('[BB2 Shiny Hunt] Profile root not found');return;}
 const observer=new MutationObserver(attempt);
 function attempt(){
  if(!root.querySelector('.pf-heading')||!document.getElementById('dexdata'))return;
  observer.disconnect();
  const launch=btn(huntTitle(),'bb2-sh-launch');launch.id='bb2-sh-launch';
  const mountLaunch=()=>{const heading=root.querySelector('.pf-heading');if(heading&&launch.parentNode!==heading)heading.append(launch);};
  const launcherObserver=new MutationObserver(mountLaunch);
  launcherObserver.observe(root,{childList:true,subtree:true});mountLaunch();
  function firstOpen(){
   try{
    const open=init(launch);if(typeof open!=='function')return;
    launch.removeEventListener('click',firstOpen);launcherObserver.disconnect();open();
   }catch(error){console.error('[BB2 Shiny Hunt] Initialization failed',error);}
  }
  launch.addEventListener('click',firstOpen);
 }
 observer.observe(root,{childList:true,subtree:true});
 attempt();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
