"""Exercise the real Pokédex details renderer with actual ROM-backed localized data.
Isolated Chromium harness: no network or native Android execution required."""
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import json, shutil, os
root=Path(__file__).parent/'assets/site';docs=root/'docs';out=Path(__file__).parent/'screens';out.mkdir(exist_ok=True)
def load(f):return json.loads((docs/f).read_text())
soup=BeautifulSoup((docs/'pokedex/index.html').read_text(),'html.parser'); styles=[]
for link in soup.select('link[rel=stylesheet]'):
 href=link['href'].split('?')[0];p=root/href.lstrip('/') if href.startswith('/') else docs/href
 if p.is_file():styles.append(p.read_text())
styles.extend(s.get_text() for s in soup.select('style'));css='\n'.join(styles)
game=load('data/dex-game.json');fr=load('i18n/fr/dex.json');en=load('i18n/en/dex.json');items=load('data/items-game.json');special=load('data/special-tutors.json');core=load('i18n/en-core.json')['ui']
# Use actual tutor data with the same label rule as items-catalogue.js.
mons=[m for m in game['mons'] if m.get('lv') and m.get('tm') and m.get('egg') and items['monTutors'].get(m['k'])]
keys=['1-0','6-0','25-0']
assert all(any(m['k']==k for m in mons) for k in keys)
rows=''.join(f'<tr data-k="{k}" data-q="test"><td class="dno">{i+1}</td><td class="dnm">{k}</td><td class="dty"></td><td class="dbs">100</td></tr>' for i,k in enumerate(keys))
html='<!doctype html><html class="bb2-mobile" lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body><main id="dex"><div class="dex"><input id="dexq"><table class="dextable"><thead><tr><th>No.</th><th>Name</th><th>Type</th><th>Total</th></tr></thead><tbody>'+rows+'</tbody></table></div></main></body></html>'
reports=[]
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('BB2_CHROMIUM') or shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for lang in ['fr','en','it','es','ja']:
  ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html)
  pack=load(f'i18n/{lang}/ui.json');labels=fr if lang=='fr' else en;overlay=load(f'i18n/{lang}/dex.json') if lang in ['it','es','ja'] else None
  ui={} if lang=='fr' else {**core,**pack.get('ui',{})};messages=pack['messages'];
  page.add_script_tag(path=str(docs/'js/core.js'));page.add_script_tag(path=str(docs/'js/dex-catalogue.js'))
  page.evaluate('''({game,labels,fr,overlay,lang,ui,msg,items,special})=>{document.documentElement.lang=lang;window.BB2_LANG=lang;window.BB2_T=x=>ui[x]??x;window.BB2_I18N={locale:lang,t:k=>msg[k]??k};window.BB2_DEX=BB2DexCatalogue.create(game,labels,fr,overlay);window.BB2WildHeld={renderDex:()=>''};window.BB2Search={};const tutors=new Map();for(const g of items.groups)for(const m of g.moves)tutors.set(m.moveId,(msg['tutors.'+g.color]||g.color)+' · '+m.cost);for(const m of special.moves)tutors.set(m.moveId,msg['tutors.special.'+m.location]||m.location);window.BB2ItemCatalogue={tutorsFor:k=>[...(items.monTutors[k]||[]),...special.moves.filter(m=>m.compatibleKeys.includes(k)).map(m=>m.moveId)].map(id=>[tutors.get(id),id])};}''',dict(game=game,labels=labels,fr=fr,overlay=overlay,lang=lang,ui=ui,msg=messages,items=items,special=special))
  page.add_script_tag(path=str(docs/'js/pokedex.js'))
  page.locator('tr[data-k="1-0"]').tap(); groups=page.locator('.dex-learnset-details');assert groups.count()==4
  assert groups.evaluate_all('ds=>ds.every(d=>!d.open)')
  # Count must be exact and every field must match the game catalogue.
  for k in keys:
   if k!='1-0':page.locator(f'tr[data-k="{k}"]').click()
   g=page.locator('.dex-learnset-details');assert g.count()==4
   assert g.evaluate_all('ds=>ds.every(d=>!d.open)')
   actual=g.evaluate_all('ds=>ds.map(d=>({count:+d.querySelector(".dex-learnset-count").textContent,rows:[...d.querySelectorAll(".dmoves > tbody > tr")].map(r=>[...r.cells].map(c=>c.textContent))}))')
   expect=page.evaluate('''k=>{const d=BB2_DEX,m=d.mons.find(x=>x.k===k);return [m.lv,BB2ItemCatalogue.tutorsFor(k),m.egg.map(id=>['',id]),m.tm].map(list=>list.map(([x,id])=>{const v=d.moves[id];return [String(x),v[0],d.types[v[1]],d.cats[v[2]],String(v[3]||'—'),String(v[4]&&v[4]<=100?v[4]:'—'),String(v[5])]}))}''',k)
   for a,e in zip(actual,expect):
    assert a['count']==len(a['rows'])==len(e),(lang,k,a['count'],len(a['rows']),len(e),a['rows'][:2]);assert [x[1:] for x in a['rows']]==[x[1:] for x in e],(lang,k)
   g.first.locator('summary').tap();assert g.first.get_attribute('open') is not None;g.first.locator('summary').tap();assert g.first.get_attribute('open') is None
  # Open all groups for the Bulbasaur case, including long tutor and TM tables.
  page.locator('tr[data-k="1-0"]').click()
  page.locator('.dex-learnset-details').evaluate_all('ds=>ds.forEach(d=>d.open=true)')
  for w in [320,360,390,480,600,700,701,768,899,900,1024,1100,1101,1280]:
   page.set_viewport_size({'width':w,'height':844 if w<600 else 950});page.wait_for_timeout(30)
   page.evaluate('''()=>{document.documentElement.classList.toggle('bb2-mobile',matchMedia('(max-width: 899px), (pointer:coarse) and (max-width:1100px)').matches);document.querySelectorAll('.dex-learnset-details').forEach(d=>d.open=true)}''')
   result=page.evaluate('''()=>{const bad=[];for(const e of document.querySelectorAll('.dex-learnset .dscroll,.dex-learnset td,.dex-learnset .type,.dex-learnset summary')){if(!e.getClientRects().length)continue;const r=e.getBoundingClientRect();if(e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')bad.push([e.className,e.textContent.slice(0,40),e.scrollWidth-e.clientWidth]);}return {w:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,bad,layout:getComputedStyle(document.querySelector('.dmoves tbody tr')).display}}''')
   reports.append(dict(lang=lang,width=w,**result));print(lang,w,result['layout'],'overflow',result['sw']-result['w'],result['bad'][:3])
   assert result['sw']<=result['w']+2,(lang,w,result)
   assert not result['bad'],(lang,w,result)
   assert result['layout']==('grid' if w<=700 else 'table-row')
  # Width crossing reopens desktop groups, and entering mobile resets groups closed.
  page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(60);assert groups.evaluate_all('ds=>ds.every(d=>!d.open)');page.evaluate('document.documentElement.classList.add("bb2-mobile")')
  if lang=='fr':
   groups.first.scroll_into_view_if_needed();page.screenshot(path=str(out/'learnsets-collapsed-390.png'));groups.first.locator('summary').tap();groups.first.scroll_into_view_if_needed();page.screenshot(path=str(out/'learnsets-level-390.png'));groups.nth(1).locator('summary').tap();groups.nth(1).locator('summary').scroll_into_view_if_needed();page.screenshot(path=str(out/'learnsets-tutor-390.png'))
   page.evaluate('document.documentElement.setAttribute("data-mb-theme","light")');page.screenshot(path=str(out/'learnsets-light-390.png'))
  assert not errors,errors;ctx.close()
 browser.close()
(out/'learnsets-results.json').write_text(json.dumps(reports,indent=2,ensure_ascii=False));print('PASS',len(reports),'layout checks; 15 actual localized Pokémon details, 4 methods each')
