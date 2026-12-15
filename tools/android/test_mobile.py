from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import base64, json, re, mimetypes, os, shutil
root=Path(__file__).parent/'assets/site'; docs=root/'docs'; out=Path(__file__).parent/'screens';out.mkdir(exist_ok=True)
# Real stylesheet and fragments, isolated browser harness. No network or local server needed.
base=BeautifulSoup((docs/'index.html').read_text(),'html.parser'); styles=[]
for link in base.select('link[rel=stylesheet]'):
 f=docs/link['href'].split('?')[0]
 if link['href'].startswith('/'):f=root/link['href'].lstrip('/').split('?')[0]
 if f.is_file(): styles.append(f.read_text())
css='\n'.join(styles)
header=str(base.select_one('header.topbar'))
js=(docs/'js/mobile-app.js').read_text()
def image_uri(path):
 return 'data:'+str(mimetypes.guess_type(path)[0])+';base64,'+base64.b64encode(path.read_bytes()).decode()
def images(s):
 for img in s.select('img[src]'):
  src=img['src']; f=docs/src.split('?')[0]
  if f.is_file():img['src']=image_uri(f)
  elif src.startswith('/'): 
   f=root/src.lstrip('/').split('?')[0]
   if f.is_file():img['src']=image_uri(f)
 return str(s)
def frag(name):
 soup=BeautifulSoup((docs/'fragments'/f'{name}.html').read_text(),'html.parser')
 if name in ['wild','trainers','venues']:
  items=soup.find_all('section',recursive=False)
  for x in items[2:]:x.decompose()
  for x in soup.select('.trainer')[4:]:x.decompose()
  if name=='wild':
   # Use original encounter cards; the runtime wraps them in wl-zones.
   for route in soup.select('.route'):
    h=soup.new_tag('header'); title=route.find('h2',recursive=False)
    if title:h.append(title.extract()); route.insert(0,h)
    b=soup.new_tag('button',attrs={'class':'ex-launch'});b.string='Explorer la zone · 0/13';h.append(b)
   return '<div class="wl-mod" data-wlayout="mosaic"><div class="wl-sticky"><div class="wl-toolbar"><input class="wl-qbox" placeholder="Rechercher une zone ou un Pokémon"><div class="starter-bar"><span>Région</span><button class="pchip">Toutes</button><button class="pchip">Unys</button><button class="pchip">Johto</button></div><div class="wl-toggles"><button class="wl-ftog">Filtres</button><button class="wl-vtog">Visualisation</button></div></div></div><div class="wl-zones">'+images(soup)+'</div></div>'
  return '<div class="tr-mod"><div class="tr-tgrid">'+images(soup)+'</div></div>'
 if name=='dex':
  for x in soup.select('.dextable tbody tr')[12:]:x.decompose()
  # The source fragment has a blank tbody; data-loader mounts the real rows.
  table=soup.select_one('.dextable'); tbody=table.select_one('tbody')
  if not tbody: tbody=soup.new_tag('tbody');table.append(tbody)
  if not tbody.find('tr'):
   data=json.loads((docs/'data/pokedex.json').read_text());print('dex shape',str(type(data)),list(data)[:5]) if False else None
   mons=data.get('mons',[]) if isinstance(data,dict) else data
   for m in mons[:12]:
    row=soup.new_tag('tr',attrs={'data-k':str(m.get('k','1'))});no=str(m.get('id',m.get('k','1')));name=m.get('n','Pokemon');row.append(BeautifulSoup(f'<td class="dno">{no}</td><td class="dic"><img src="img/ae391b597d2758a3.png"></td><td class="dnm">{name}</td><td class="dty"><span class="type" style="--t:#548252">Plante</span></td>'+''.join('<td class="dst">50</td>' for _ in range(6))+'<td class="dbs">318</td><td class="pf-dex-col"><label class="pf-dex-check"><input type="checkbox"></label></td>','html.parser'));tbody.append(row)
  
  for row in table.select('tbody tr[data-k]'):
   if not row.select_one('.pf-dex-col'):row.append(BeautifulSoup('<td class="pf-dex-col"><label class="pf-dex-check"><span class="pf-dex-check-line"><input type="checkbox"><span class="pf-dex-shiny-star" hidden>★</span></span></label></td>','html.parser'))
  if not table.select_one('thead .pf-dex-col'):table.select_one('thead tr').append(BeautifulSoup('<th class="pf-dex-col">Obtenu</th>','html.parser'))
  bar=soup.select_one('.dexbar'); bar.clear();bar.append(BeautifulSoup('<div class="dex-toolbar"><input id="dexq" placeholder="Rechercher un nom, un type ou un talent"><button class="dex-ftog">Filtres</button></div><div class="pf-dex-tools" hidden><div class="dex-drawer-head">Filtres<button class="dex-drawer-close">×</button></div><div class="pf-dex-line"><strong class="pf-dex-count">717 / 1 025 espèces capturées</strong><progress class="pf-meter" max="1025" value="717"></progress></div><div class="pf-dex-filters"><button class="pf-btn">Toutes</button><button class="pf-btn">Non capturés</button><button class="pf-btn">Espèces vues</button><label class="pf-gen-control">Génération <select id="pf-dex-generation"><option>Toutes</option></select></label></div></div>','html.parser'))
  return images(soup)
 for sel in ['.kirow','.legend','.wrgrade']:
  for x in soup.select(sel)[5:]:x.decompose()
 return images(soup)
map_src=image_uri(docs/'img/carte/unys.png')
map_html=f'''<div class="cx-wrap"><div class="cx-top"><h1><select class="cx-region"><option>Unys</option><option>Johto</option></select></h1></div><div class="cx-search dexbar"><input type="search" placeholder="Rechercher un lieu ou un Pokémon"></div><div class="cx-mapbox"><div class="cx-scroll"><div class="cx-map"><img src="{map_src}"><svg viewBox="0 0 256 168"><g class="cx-spot" role="button" tabindex="0" aria-label="Route 1"><circle class="cx-hit" cx="100" cy="80" r="8"/></g><g class="cx-spot" role="button" tabindex="0" aria-label="Route 2"><circle class="cx-hit" cx="155" cy="80" r="8"/></g></svg></div></div></div><div class="cx-side"><div class="cx-legend"><p class="cx-hint">Touchez une zone pour voir son aperçu.</p><div class="cx-keys"><span class="cx-key cx-key-done">Zone terminée</span><span class="cx-key cx-key-started">Zone commencée</span></div></div></div></div>'''
profile='''<div class="pf-wrap"><div class="pf-heading"><h1>Mon profil</h1></div><div class="pf-stats"><div class="pf-stat"><span>Pokédex national</span><strong>783 / 1 025</strong></div><div class="pf-stat"><span>Pokémon shiny</span><strong>93</strong></div><div class="pf-stat"><span>Badges</span><strong>16 / 16</strong></div><div class="pf-stat"><span>Formes alternatives</span><strong>134 / 308</strong></div></div><div class="pf-panel"><h2>Progression du Living Dex</h2><strong class="pf-overall-number">717 / 1 025 · 70,0 %</strong><progress class="pf-meter" value="717" max="1025"></progress><div class="pf-progress-row"><span>Génération 1</span><progress class="pf-meter" value="90" max="151"></progress><span class="pf-progress-val">90 / 151</span></div></div><div class="cp-panel cp-profile-tools"><h2>Outils</h2><button class="cp-btn" id="box-open">Boîtes PC</button><button class="cp-btn">Sauvegardes de secours</button><button class="cp-btn">Partager mon profil</button></div></div>'''
sections={'wild':frag('wild'),'dex':frag('dex'),'carte':map_html,'profile':profile,'trainers':frag('trainers'),'venues':frag('venues'),'key-items':frag('key-items'),'tms':frag('tms'),'legendaries':frag('legendaries'),'level-caps':frag('level-caps'),'secrets':frag('secrets'),'warp-ride':frag('warp-ride'),'natures':frag('natures'),'story-guide':'<div class="sg-root"><div class="sg-panel sg-next"><h1>Prochaine étape</h1><p>Suivre le rival vers la Frégate Plasma.</p></div><div class="sg-controls"><select><option>Quête principale</option></select><button>Tout afficher</button></div></div>','team':'<div class="pf-panel">Équipe active</div>','shiny-rates':'<div class="keyitem-list"><div class="keyitems"><h2>Taux de shiny</h2><p>DexNav</p></div></div>'}
# Keep all main elements but one visible. Stub only the existing navigation event listener (not the new one).
html='<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body>'+header+''.join('<main id="'+k+'"'+('' if k=='wild' else ' hidden')+'>'+v+'</main>' for k,v in sections.items())+'''<dialog class="cp-dialog plus-dialog plus-wide" id="box-dialog"><div class="cp-dialog-head"><h2>Boîtes PC</h2><button class="cp-btn" onclick="this.closest('dialog').close()">×</button></div><div class="cp-controls plus-box-controls"><select><option>Toutes les boîtes</option></select><input class="cp-input" type="search" placeholder="Nom ou numéro Pokédex"><button class="cp-btn">Ranger en Living Dex</button></div><div class="plus-box-grid">'''+''.join('<button class="plus-slot"><span class="plus-slot-number">1 / '+str(i+1)+'</span><strong>Pokémon '+str(i+1)+'</strong><small>#'+str(i+1)+'</small></button>' for i in range(12))+'''</div></dialog><script>window.BB2_LANG='fr';function show(id){document.querySelectorAll('main').forEach(x=>x.hidden=x.id!==id);document.querySelectorAll('.tabs [data-tab]').forEach(x=>x.setAttribute('aria-selected',String(x.dataset.tab===id)));scrollTo(0,0)}document.querySelectorAll('[data-tab]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();show(a.dataset.tab)}));document.querySelector('.site-links').append(Object.assign(document.createElement('button'),{className:'cp-search-trigger',textContent:'Search'}));document.querySelector('#box-open').onclick=()=>document.querySelector('#box-dialog').showModal();document.querySelector('.dex-ftog').onclick=()=>document.querySelector('.pf-dex-tools').hidden=!document.querySelector('.pf-dex-tools').hidden;document.querySelector('.dex-drawer-close').onclick=()=>document.querySelector('.pf-dex-tools').hidden=true;document.querySelectorAll('.dextable th[data-sort]').forEach(h=>h.onclick=()=>{const old=h.getAttribute('aria-sort');document.querySelectorAll('.dextable th').forEach(x=>x.removeAttribute('aria-sort'));h.setAttribute('aria-sort',old==='ascending'?'descending':'ascending')});window.markerClicks=0;document.querySelector('.cx-spot').addEventListener('click',()=>markerClicks++);document.querySelector('.cx-spot').addEventListener('bb2:touch-tap',()=>markerClicks++);window.previews=0;document.querySelectorAll('.cx-spot').forEach(m=>m.addEventListener('bb2:touch-preview',()=>previews++));window.themes=[];window.BB2Android={setAppTheme:v=>themes.push(v)};</script><script>'''+js+'</script></body></html>'
report=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('BB2_CHROMIUM') or shutil.which('chromium') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html,wait_until='domcontentloaded',timeout=20000);page.wait_for_selector('.mb-bottom');print('shell mounted');assert page.locator('.mb-section,.mb-section-select,.mb-section-title').count()==0;assert page.locator('.mb-header-actions button').count()==1;assert page.locator('.mb-bottom [data-mb-tab=more]').count()==1;assert page.locator('.mb-header-actions button').get_attribute('aria-label')=='Rechercher'
 # Simulated touch clicks and menu access; check underlying original handlers.
 page.locator('.mb-bottom [data-mb-tab=dex]').tap();page.wait_for_selector('#dex:visible');assert page.locator('#dex').is_visible();assert not page.locator('.pf-dex-tools').is_visible();page.locator('.dex-ftog').tap();assert page.locator('.pf-dex-tools').is_visible();page.wait_for_selector('.mb-filter-sheet');page.screenshot(path=str(out/'filters-390.png'));page.locator('#pf-dex-generation').tap();page.wait_for_selector('.mb-option-dialog[open]');page.locator('.mb-option').first.tap();page.wait_for_selector('.mb-option-dialog',state='hidden');page.locator('.dex-drawer-close').tap();page.wait_for_selector('.mb-filter-sheet',state='hidden');page.locator('.mb-dex-sort').select_option('b');assert page.locator('.dextable th[data-sort=b]').get_attribute('aria-sort')=='ascending';page.locator('.mb-dex-reverse').tap();assert page.locator('.dextable th[data-sort=b]').get_attribute('aria-sort')=='descending';page.screenshot(path=str(out/'pokedex-390.png'));page.locator('.mb-bottom [data-mb-tab=carte]').tap();page.wait_for_selector('#carte:visible');assert page.locator('#carte').is_visible();box=page.locator('.cx-scroll');assert abs(box.bounding_box()['width']-page.locator('.cx-map').bounding_box()['width'])<3;page.screenshot(path=str(out/'map-390.png'));page.locator('.mb-map-tools button').nth(2).tap();assert page.locator('.mb-map-scale').inner_text()=='135%';page.locator('.mb-map-tools button').nth(1).tap();assert page.locator('.mb-map-scale').inner_text()=='100%';
 # real touch via CDP: pinch outward, then drag; verify transform and no false activation.
 cdp=ctx.new_cdp_session(page);bb=box.bounding_box();x=bb['x']+bb['width']/2;y=bb['y']+bb['height']/2
 def touch(kind,pts):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':a,'y':b,'id':i} for i,a,b in pts]})
 touch('touchStart',[(1,x-30,y),(2,x+30,y)]);touch('touchMove',[(1,x-70,y),(2,x+70,y)]);touch('touchEnd',[]);page.wait_for_timeout(100);assert int(page.locator('.mb-map-scale').inner_text()[:-1])>150;assert page.evaluate('markerClicks')==0;# Pan with exactly one finger, starting on map, through multiple moves.
 before=page.locator('.cx-map').evaluate('(m)=>m.style.transform');touch('touchStart',[(3,x,y)]);touch('touchMove',[(3,x+25,y+12)]);touch('touchMove',[(3,x+55,y+25)]);touch('touchMove',[(3,x+80,y+32)]);touch('touchEnd',[]);page.wait_for_timeout(50);assert page.locator('.cx-map').evaluate('(m)=>m.style.transform')!=before
 page.wait_for_timeout(450);page.evaluate('''()=>{window.resetEvents=[];for(const x of ['pointerdown','pointerup','click','pointercancel'])document.addEventListener(x,e=>resetEvents.push([x,e.target.tagName,e.target.textContent.slice(0,20),e.pointerId,e.defaultPrevented]),true)}''');page.locator('.mb-map-tools button').nth(1).tap();page.wait_for_timeout(100);print('RESET',page.evaluate('resetEvents'),page.locator('.mb-map-scale').inner_text(),errors);assert page.locator('.mb-map-scale').inner_text()=='100%';
 # Scrub from off-marker to marker at full extent, without opening the full route.
 bb=page.locator('.cx-spot').first.bounding_box();mx=bb['x']+bb['width']/2;my=bb['y']+bb['height']/2
 print('SCRUB',bb,mx,my,page.evaluate('(p)=>document.elementsFromPoint(...p).map(x=>[x.tagName,x.className.baseVal||x.className])',[mx,my]),page.locator('.mb-map-scale').inner_text());page.evaluate('''()=>{window.mapEvents=[];for(const x of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','bb2:touch-preview'])document.addEventListener(x,e=>mapEvents.push([x,e.target.tagName,e.target.className.baseVal||e.target.className,e.pointerId,e.clientX,e.clientY]),true)}''');touch('touchStart',[(4,mx-35,my)]);touch('touchMove',[(4,mx-18,my)]);touch('touchMove',[(4,mx,my)]);bb2=page.locator('.cx-spot').nth(1).bounding_box();touch('touchMove',[(4,bb2['x']+bb2['width']/2,bb2['y']+bb2['height']/2)]);touch('touchEnd',[]);page.wait_for_timeout(50);print('SCRUB RESULT',page.evaluate('[previews,markerClicks,mapEvents]'));assert page.evaluate('previews')>=2 and page.evaluate('markerClicks')==0
 # Directly tap an actual SVG hit target after reset.
 page.locator('.cx-spot').first.tap();assert page.evaluate('markerClicks')==1
 page.locator('.mb-bottom [data-mb-tab=more]').tap();assert page.locator('.mb-menu').is_visible();page.screenshot(path=str(out/'menu-390.png'));page.locator('.mb-theme-row [data-theme=light]').tap();assert page.locator('html').get_attribute('data-mb-theme')=='light';assert page.evaluate('themes.at(-1)')=='light';page.screenshot(path=str(out/'light-390.png'));page.locator('.mb-theme-row [data-theme=dark]').tap();assert page.evaluate('themes.at(-1)')=='dark';page.locator('.mb-menu [data-mb-tab=profile]').tap();page.wait_for_selector('#profile:visible');assert page.locator('#profile').is_visible();page.locator('#box-open').tap();assert page.locator('#box-dialog').is_visible();page.screenshot(path=str(out/'boxes-390.png'));page.locator('#box-dialog .cp-dialog-head button').tap();page.screenshot(path=str(out/'profile-390.png'));page.locator('.mb-bottom [data-mb-tab=wild]').tap();page.wait_for_selector('#wild:visible');page.evaluate('scrollTo(0,document.documentElement.scrollHeight)');page.wait_for_timeout(50);assert page.locator('.mb-bottom').bounding_box()['y']+page.locator('.mb-bottom').bounding_box()['height']<=845;page.evaluate('scrollTo(0,0)');page.wait_for_timeout(50);assert page.locator('.mb-bottom').bounding_box()['y']+page.locator('.mb-bottom').bounding_box()['height']<=845;page.screenshot(path=str(out/'wild-390.png'))
 for width in [320,360,375,390,412,430,480,600,768,1024,1280]:
  page.set_viewport_size({'width':width,'height':844 if width<600 else 950});page.wait_for_timeout(70)
  for sec in sections:
   page.evaluate('(id)=>show(id)',sec);page.wait_for_timeout(20)
   m=page.evaluate('''()=>({w:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,inner:innerWidth,visible:document.querySelector('main:not([hidden])').id,main:document.querySelector('main:not([hidden])').scrollWidth,mainWidth:document.querySelector('main:not([hidden])').clientWidth})''')
   report.append(dict(width=width,section=sec,**m))
  print('width',width,'page overflows',[(a['section'],a['sw']-a['w']) for a in report if a['width']==width and a['sw']>a['w']+2]);
 # reset and validate landscape + language labels
 page.set_viewport_size({'width':844,'height':390});page.evaluate('show("carte")');page.wait_for_timeout(100);page.screenshot(path=str(out/'map-landscape.png'));page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(100);
 for lang in ['fr','en','it','es','ja']:
  page.evaluate('(l)=>{window.BB2_LANG=l;document.documentElement.lang=l;dispatchEvent(new Event("bb2:tab-active"))}',lang);page.wait_for_timeout(40);page.locator('.mb-bottom [data-mb-tab=more]').tap();assert page.locator('.mb-menu').is_visible();assert page.locator('.mb-menu select').count()==1;assert page.locator('.mb-menu [data-mb-tab=story-guide]').count()==1;page.locator('.mb-menu .mb-menu-head button').tap()
 print('errors',errors)
 b.close()
(out/'layout-results.json').write_text(json.dumps(report,indent=2));print('checks',len(report),'overflows',sum(a['sw']>a['w']+2 for a in report),'internal',[(a['width'],a['section'],a['main']-a['mainWidth']) for a in report if a['width']<900 and a['main']>a['mainWidth']+3][:40]);assert not errors

assert len(report)==176 and all(a["sw"]<=a["w"]+2 for a in report)
assert all(a["main"]<=a["mainWidth"]+3 for a in report if a["width"]<900)
