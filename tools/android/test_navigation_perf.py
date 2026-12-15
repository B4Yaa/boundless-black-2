"""Isolated Chromium performance harness. Real catalogue rows; no Android runtime or server."""
from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import json, statistics, re, shutil
root=Path(__file__).parent
# Reuse the representative sections and genuine CSS from the mobile UI regression fixture.
fixture={'__file__':str(root/'test_mobile.py')}
exec((root/'test_mobile.py').read_text().split('report=[]',1)[0],fixture)
html=fixture['html'];docs=root/'assets/site/docs'
# The production fragment is real: all 1,317 original species/form rows.
# Runtime adds 16 derived Arceus rows; clone the corresponding source row
# for this layout benchmark only, with distinct keys, not as game data.
soup=BeautifulSoup((docs/'fragments/dex.html').read_text(),'html.parser');rows=soup.select('tbody tr[data-k]');assert len(rows)==1317
for row in rows:
 for img in row.select('img'):img['src']='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
 row.append(BeautifulSoup('<td class="pf-dex-col"><label class="pf-dex-check"><input type="checkbox"></label></td>','html.parser'))
rows_html=''.join(map(str,rows))
html=html.replace('</body>','<script>window.showCalls=[];window.heavyMs=0;const originalShow=show;show=id=>{showCalls.push([id,performance.now(),!!document.querySelector(".mb-bottom [data-mb-pending]" )]);const until=performance.now()+heavyMs;while(performance.now()<until){}originalShow(id);};</script></body>')
report={}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=__import__('os').environ.get('BB2_CHROMIUM') or shutil.which('chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1);page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(html,wait_until='domcontentloaded',timeout=20000);page.wait_for_selector('.mb-bottom');
 # Inspect the state in the click task and on the next animation frame,
 # before deliberately heavy synchronous catalogue work is invoked.
 metrics=page.evaluate('''async()=>{showCalls=[];heavyMs=250;let t=performance.now();document.querySelector('.mb-bottom [data-mb-tab=dex]').click();const immediate={pending:document.querySelector('[data-mb-tab=dex][data-mb-pending=true]')!==null,oldVisible:!document.querySelector('#wild').hidden,calls:showCalls.length,ms:performance.now()-t};const firstFrame=await new Promise(r=>requestAnimationFrame(()=>r({pending:!!document.querySelector('.mb-bottom [data-mb-pending]'),calls:showCalls.length,ms:performance.now()-t})));return {immediate,firstFrame};}''')
 assert metrics['immediate']['pending'] and metrics['immediate']['oldVisible'] and metrics['immediate']['calls']==0
 assert metrics['firstFrame']['pending'] and metrics['firstFrame']['calls']==0
 page.wait_for_selector('#dex:visible');page.wait_for_function("!document.querySelector('.mb-bottom [data-mb-pending]')");assert page.locator('.mb-bottom [aria-current=page]').get_attribute('data-mb-tab')=='dex';assert page.evaluate('showCalls.length')==1
 report['first_feedback']=metrics;print('first feedback',metrics,flush=True)
 page.evaluate('heavyMs=0;showCalls=[]');page.locator('.mb-bottom [data-mb-tab=dex]').tap();page.wait_for_timeout(200);assert page.evaluate('showCalls.length')==0
 # Two requests in the same frame: only the last wins; selecting current cancels pending navigation.
 page.evaluate("document.querySelector('.mb-bottom [data-mb-tab=wild]').click();document.querySelector('.mb-bottom [data-mb-tab=profile]').click()")
 page.wait_for_selector('#profile:visible');assert page.evaluate('showCalls.map(x=>x[0])')==['profile']
 page.evaluate("showCalls=[];document.querySelector('.mb-bottom [data-mb-tab=wild]').click();document.querySelector('.mb-bottom [data-mb-tab=profile]').click()")
 page.wait_for_timeout(200);assert page.evaluate('showCalls.length')==0
 # Insert the entire real list, then compare the same DOM on repeat display.
 page.locator('.dextable tbody').evaluate('(body,html)=>body.innerHTML=html',rows_html)
 cdp=ctx.new_cdp_session(page);cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
 result=page.evaluate('''async()=>{const table=document.querySelector('.dextable');const first=table.querySelector('tbody tr');const all=[...table.querySelectorAll('tbody tr[data-k]')];let style=document.createElement('style');document.head.append(style);const frame=()=>new Promise(r=>requestAnimationFrame(r));const results={normal:[],deferred:[]};for(let i=0;i<8;i++){const mode=i%2?'deferred':'normal';show('profile');style.textContent=mode==='normal'?'html.bb2-mobile .dextable>tbody>tr[data-k]{content-visibility:visible!important;contain-intrinsic-block-size:none!important}':'';await frame();await frame();const t=performance.now();show('dex');const height=table.getBoundingClientRect().height;const x=first.getBoundingClientRect();const layout=performance.now()-t;await frame();await frame();results[mode].push({layout,frames:performance.now()-t,height,first:x.height,firstSettled:first.getBoundingClientRect().height,firstTop:first.getBoundingClientRect().top});}return {results,count:all.length,support:CSS.supports('content-visibility','auto'),css:getComputedStyle(first).containIntrinsicBlockSize};}''')
 report['layout_benchmark']=result;print('layout',json.dumps(result),flush=True)
 assert result['count']==1317 and result['support'];assert page.evaluate("getComputedStyle(document.querySelector('tbody tr[data-k]')).contentVisibility")=='auto'
 # Offscreen DOM remains searchable; hide rows via the original hidden attribute.
 page.evaluate('''()=>{const rows=[...document.querySelectorAll('.dextable tbody tr[data-k]')];rows.forEach((r,i)=>r.hidden=i!==rows.length-1);scrollTo(0,0)}''');assert page.locator('.dextable tbody tr[data-k]:visible').count()==1
 last=page.locator('.dextable tbody tr[data-k]:visible');last.scroll_into_view_if_needed();last.locator('input').check();assert last.locator('input').is_checked()
 assert page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth+2')
 page.evaluate('''()=>{const rows=[...document.querySelectorAll('.dextable tbody tr[data-k]')];rows.forEach(r=>r.hidden=false);scrollTo(0,0)}''');assert page.locator('.dextable tbody tr[data-k]').count()==1317;assert not errors,errors
 report['checks']=['immediate pending state','first frame before heavy work','one activation','same-tab no-op','latest request wins','cancel pending','full real fragment rows','filter hidden','checkbox preserved','no horizontal overflow']
 b.close()
(root/'screens/navigation-performance.json').write_text(json.dumps(report,indent=2));print('PASS',report['checks'],flush=True)
