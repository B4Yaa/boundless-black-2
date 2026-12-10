import json, pathlib
from bs4 import BeautifulSoup
p=pathlib.Path(__file__).resolve().parents[1]/'docs'; load=lambda x:json.loads((p/x).read_text()); langs=['fr','en','it','es']; packs=[load(f'i18n/{l}/dex.json') for l in langs]; ui=[load(f'i18n/{l}/ui.json') for l in langs]; en=load('i18n/en-runtime.json'); out={}
def uniq(a):return list(dict.fromkeys(x for x in a if isinstance(x,str) and x.strip()))
for cat in ['pokemon','moves','abilities']:
 out[cat]={}
 for k in packs[0][cat]:
  vals=[d[cat].get(k) for d in packs];vals=[v[0] if isinstance(v,list) else v.get('name') if isinstance(v,dict) else v for v in vals];out[cat][k]=uniq(vals)
team=load('data/team-names.json');out['items']={};out['locations']={}
for cat in ['items','locations']:
 for f,e in zip(team['fr'].get(cat,[]),team['en'].get(cat,[])):
  vals=uniq([f,e,*[u.get('domains',{}).get(cat,{}).get(e) for u in ui]])
  if len(vals)>1:
   for v in vals:out[cat][v]=vals
# Names attached to stable HTML translation slots, including trainer and zone names.
out['slots']={};out['labels']={}
for section,sel in [('wild','.route h2,.name'),('trainers','.tname,.tclass,.place h2'),('key-items','.kiwhere b,.item-locations li'),('legendaries','.lname,.lfacts dd'),('secrets','.lname,.lfacts dd'),('tms','.tm-name b')]:
 ep=load(f'i18n/en-{section}.json') if (p/f'i18n/en-{section}.json').exists() else en['patches'];
 if 'patches' in ep:ep=ep['patches']
 sec=section if section in ['trainers','key-items'] else 'core'; overlays=[load(f'i18n/{l}/{sec}.json') for l in ['it','es']]
 for n in BeautifulSoup((p/f'fragments/{section}.html').read_text(),'html.parser').select(sel):
  k=n.get('data-bb2-i18n');fr=n.get('data-bb2-fr') or n.get_text(' ',strip=True)
  if not k:continue
  def txt(v):return v.get('text') if isinstance(v,dict) else v
  e=txt(ep.get(k));vals=uniq([fr,e,*[txt(d.get(k)) for d in overlays]])
  if len(vals)>1:out['slots'][k]=vals
# Trainer class/name translations without slots may still have data-bb2-fr.
for vals in out['slots'].values():
 for v in vals:
  if len(v)<100:out['labels'][v]=uniq(out['labels'].get(v,[])+vals)
# Intern identical alias arrays; the public category/key API is unchanged.
groups=[]; indices={}; packed={}
for category, mapping in out.items():
 packed[category]={}
 for key, values in mapping.items():
  group=tuple(values)
  if group not in indices:
   indices[group]=len(groups);groups.append(values)
  packed[category][key]=indices[group]
payload=json.dumps([groups,packed],ensure_ascii=False,separators=(',',':'))
(p/'js/companion-aliases.js').write_text(
 '/* Generated search aliases: shared arrays, lazily expanded categories. */\n'
 '(function(){const [groups,packed]='+payload+';const result={};'
 'for(const [category,mapping] of Object.entries(packed)){'
 'Object.defineProperty(result,category,{enumerable:true,configurable:true,get(){'
 'const value=Object.fromEntries(Object.entries(mapping).map(([k,i])=>[k,groups[i]]));'
 'Object.defineProperty(result,category,{enumerable:true,value});return value;}});}'
 'window.BB2SearchAliases=result;})();\n')
print({k:len(v) for k,v in out.items()})
