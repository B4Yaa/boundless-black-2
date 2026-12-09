"""Populate the OFFLINE Spanish review workspace from pinned bilingual references.
Usage: py tools/apply-spanish-dictionaries.py <extracted dictionary directory>
No writes to docs/. Candidates are not automatically approved.
"""
import collections, csv, hashlib, json, re, sys, unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
W=ROOT/'tools/translations-v56/es'
assert json.loads((W/'workspace.json').read_text(encoding='utf-8'))['sourceHash']=='5a291ff194ec955e42a6b317ab7f07dcdf730f0b3f7c347e5cc8654ec7ff2542','Workspace changed; re-review manual drafts'
D=Path(sys.argv[1]).resolve()
P=D/'pokeapi'; K=D/'pkhex/PKHeX.Core/Resources/text'
def read(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def write(p,v): p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
manifest=read(D/'sources.json')
for name,meta in manifest['files'].items():
 p=(D/name).resolve(); assert p.is_relative_to(D),name
 b=p.read_bytes(); assert len(b)==meta['bytes'] and hashlib.sha256(b).hexdigest()==meta['sha256'],name
assert not manifest['warnings'],manifest['warnings']
def norm(s):
 # Only normalize case, accents, punctuation and whitespace; no fuzzy matching.
 return ''.join(c for c in unicodedata.normalize('NFKD',s.casefold()) if c.isalnum() or c in '♀♂')
def csvrows(name): return list(csv.DictReader((P/(name+'.csv')).open(encoding='utf-8-sig',newline='')))
def bilingual(name,idcol,field='name'):
 groups=collections.defaultdict(dict)
 for r in csvrows(name):
  if r['local_language_id'] in ('7','9') and r[field]: groups[r[idcol]][r['local_language_id']]=r[field]
 return [(v['9'],v['7'],f'PokéAPI {name} #{k}') for k,v in groups.items() if '7'in v and '9'in v]
def paired(path):
 a=(K/path.replace('{lang}','en')).read_text(encoding='utf-8-sig').splitlines(); b=(K/path.replace('{lang}','es')).read_text(encoding='utf-8-sig').splitlines(); assert len(a)==len(b),path
 return [(x,y,f'PKHeX {path} line {i+1}') for i,(x,y) in enumerate(zip(a,b)) if x.strip() and y.strip() and not re.search(r'[\\<>]',x+y)]
class Index:
 def __init__(self,rows=()):
  self.d=collections.defaultdict(list)
  for a,b,o in rows:self.add(a,b,o)
 def add(self,a,b,o):
  if norm(a) and b.strip(): self.d[norm(a)].append((b,o))
 def get(self,a):
  vals=self.d.get(norm(a),[])
  if len({v for v,_ in vals})==1:return vals[0]
  return None
 def extend(self,other):
  for k,v in other.d.items():self.d[k].extend(v)
# Prefer the es-ES game strings in PKHeX (same name alignment), then PokéAPI.
class Priority:
 def __init__(self,*indexes): self.indexes=indexes
 def get(self,a):
  for idx in self.indexes:
   v=idx.get(a)
   if v:return v
  return None
pk=lambda kind:Index(paired(f'other/{{lang}}/text_{kind}_{{lang}}.txt'))
pa=lambda name,idcol:Index(bilingual(name,idcol))
moves=Priority(pk('Moves'),pa('move_names','move_id')); abilities=Priority(pk('Abilities'),pa('ability_names','ability_id'))
items=Priority(Index(paired('items/text_Items_{lang}.txt')),pa('item_names','item_id'))
# Historical BB2 item aliases are matched to named reference entries, not IDs.
for a,b in {'Darkness Scroll':'Scroll of Darkness','Unremarkable Cup':'Unremarkable Teacup'}.items():
 v=items.get(b);assert v;items.indexes[0].add(a,v[0],v[1]+'; explicit BB2 English alias')
custom_items=Index()
for row in read(W/'dex.json'):
 e=row['english']
 if row['kind']=='evolutions' and e.startswith('Holding ') and (e.endswith('ite G') or e.endswith('nite G') or e=='Holding Terapagosite') and not items.get(e[8:]):
  custom_items.add(e[8:],e[8:],'BB2-exclusive item name retained pending community terminology review')
items=Priority(*items.indexes,custom_items)
natures=Priority(pk('Natures'),pa('nature_names','nature_id')); types=Priority(pk('Types'),pa('type_names','type_id'))
species=pa('pokemon_species_names','pokemon_species_id'); speciespk=pk('Species')
locbw=Index(paired('locations/gen5/text_bw2_00000_{lang}.txt')); lochg=Index(paired('locations/gen4/text_hgss_00000_{lang}.txt'))
locations=Priority(locbw,lochg,pa('location_names','location_id'),pa('region_names','region_id'))
# Historical English spelling changes, explicitly identified by the public move IDs.
for a,b in {'ViceGrip':'Vise Grip','Hi Jump Kick':'High Jump Kick','Faint Attack':'Feint Attack','SmellingSalt':'Smelling Salts','Elec. Terrain':'Electric Terrain'}.items():
 v=moves.get(b);assert v;moves.indexes[0].add(a,v[0],v[1]+'; historical English alias '+b)
for a,b in {'Nidoran F':'Nidoran♀','Nidoran M':'Nidoran♂'}.items():
 v=species.get(b) or speciespk.get(b);assert v;species.add(a,v[0],v[1]+'; explicit sex alias')
# Join form rows to species through the reference tables, never through BB2 ROM IDs.
sp={r['pokemon_species_id']:r['name'] for r in csvrows('pokemon_species_names') if r['local_language_id']=='7'}
po={r['id']:r['species_id'] for r in csvrows('pokemon')}; fo={r['id']:po[r['pokemon_id']] for r in csvrows('pokemon_forms') if r['pokemon_id'] in po}
forms=Index(); groups=collections.defaultdict(dict)
for r in csvrows('pokemon_form_names'):
 if r['local_language_id'] in ('7','9'):groups[r['pokemon_form_id']][r['local_language_id']]=r
for id,v in groups.items():
 if '7' not in v or '9' not in v or id not in fo or fo[id] not in sp:continue
 en,es=v['9'],v['7']; name=en['pokemon_name']; label=es['form_name']; base=sp[fo[id]]
 if not name or not (label or es['pokemon_name']):continue
 if es['pokemon_name']:target=es['pokemon_name']
 elif norm(base) in norm(label):target=label
 else:target=f'{base} ({label})'
 forms.add(name,target,f'PokéAPI pokemon_form_names #{id}; Spanish form label + species')
# Use verified form labels from reference for exact name; compositional standard prefixes
# are candidates, not claimed official full display strings.
formaliases=Index()
for row in read(W/'dex.json'):
 if row['kind']!='pokemon':continue
 en=row['english']
 if species.get(en) or forms.get(en):continue
 m=re.fullmatch(r'(Mega|Gigantamax|Alolan|Galarian|Hisuian|Paldean|Primal|Female) (.+?)(?: ([XYZ]))?',en)
 if m:
  pre,base,suffix=m.groups(); v=species.get(base)
  if v:
   es=v[0]; target={'Mega':f'Mega-{es}','Gigantamax':f'{es} Gigamax','Alolan':f'{es} de Alola','Galarian':f'{es} de Galar','Hisuian':f'{es} de Hisui','Paldean':f'{es} de Paldea','Primal':f'{es} Primigenio','Female':f'{es} (hembra)'}[pre]
   if suffix:target+=' '+suffix
   formaliases.add(en,target,v[1]+'; composed Spanish form label, review')
drafts=read(ROOT/'tools/spanish-context-drafts.json')
for a,b in drafts['forms'].items():formaliases.add(a,b,'PKHeX form labels / Spanish compositional form draft; review')
for row in read(W/'dex.json'):
 m=re.fullmatch(r'Silvally \(Type: (.+)\)',row['english'])
 if m and (v:=types.get(m[1])):formaliases.add(row['english'],'Silvally (tipo '+v[0]+')',v[1]+'; form type')
pokemon=Priority(species,forms,formaliases)
# Descriptions: use an official counterpart only if the English description matches
# the BB2 wording, for the same ability and version. Do not substitute modern mechanics.
abilitynames=collections.defaultdict(dict)
for r in csvrows('ability_names'):
 if r['local_language_id']=='9':abilitynames[norm(r['name'])]=r['ability_id']
fl=collections.defaultdict(dict)
for r in csvrows('ability_flavor_text'):
 if r['language_id'] in ('7','9'):fl[(r['ability_id'],r['version_group_id'])][r['language_id']]=r['flavor_text']
flindex=collections.defaultdict(list)
for (aid,vg),v in fl.items():
 if '7'in v and '9'in v:flindex[(aid,norm(v['9']))].append((vg,' '.join(v['7'].split())))
# Source-preserving Spanish translations of BB2-specific ability descriptions. Names
# are deliberately kept in English until the community agrees on custom terminology.
custom_desc={
 'Canopy':'Anula el clima y crea un campo de hierba.',
 'Deadeye':'Aumenta la probabilidad y el daño de los golpes críticos.',
 'Boiler':'Los ataques de tipo Agua y Fuego aumentan mucho su Velocidad.',
 'Quicksand':'Desata una tormenta de arena y atrapa a los rivales que están en el suelo.',
 'Stun Shock':'Potencia los movimientos de sonido. Sus movimientos de contacto pueden envenenar.',
 'One Blow':'Los movimientos de contacto potenciados atraviesan la protección.',
 'Rapid Flow':'Los movimientos de contacto atraviesan la protección. Es más rápido bajo la lluvia.',
 'Soul Engine':'Aumenta el Ataque Especial cuando un Pokémon se debilita. Impide las bajadas de características que se provoca a sí mismo.',
 'Underdog':'Golpea con más fuerza a rivales con estadísticas base superiores.',
 'Molten Core':'Los movimientos de tipo Fuego y Tierra potencian sus movimientos de tipo Fuego.',
 'Thunder Fist':'Absorbe los movimientos de tipo Eléctrico. Potencia los movimientos de puño.',
 'Storm Commander':'Atrae los movimientos de tipo Agua. La lluvia potencia los de tipo Agua y Dragón.',
 'Nihil Core':'Sus movimientos de tipo Dragón ignoran los aumentos de características y golpean a los Pokémon de tipo Hada.',
 'Endless Nightmare':'Atormenta a todos los rivales cada turno, especialmente a los dormidos.'}
custom_names=Index((x,x,'BB2-exclusive ability name retained pending community terminology review') for x in custom_desc)
abilities=Priority(*abilities.indexes,custom_names)
manual=Index((a,b,'Spanish UI/BB2 terminology draft') for a,b in {
 'Status':'Estado','Physical':'Físico','Special':'Especial','TM':'MT','HM':'MO','Unova':'Teselia','Johto':'Johto',
 'Pokémon Trainer':'Entrenador Pokémon','Rival':'Rival','Gym Leader':'Líder de Gimnasio','Elite Four':'Alto Mando','Champion':'Campeón',
 'HP':'PS','Atk':'At.','Def':'Def.','Sp. Atk':'At. Esp.','Sp. Def':'Def. Esp.','Spe':'Vel.',
 'High friendship':'Amistad alta','High friendship, day':'Amistad alta, de día','High friendship, night':'Amistad alta, de noche',
 'High friendship, knowing a Fairy-type move':'Amistad alta, con un movimiento de tipo Hada aprendido',
 'Level up after 1,000 steps':'Subir de nivel tras dar 1000 pasos','Level up with Remoraid in the party':'Subir de nivel con Remoraid en el equipo',
 'Trade or Linking Cord':'Intercambio o Cordón Unión','Trade for Karrablast, or Linking Cord':'Intercambio por Karrablast o Cordón Unión','Trade for Shelmet, or Linking Cord':'Intercambio por Shelmet o Cordón Unión',
 'None':'Ninguno','No item':'Sin objeto','No Ability':'Sin habilidad','Male':'Macho','Female':'Hembra','Day':'Día','Night':'Noche',
 'Spring':'Primavera','Summer':'Verano','Autumn':'Otoño','Winter':'Invierno','Grass':'Hierba','Dark grass':'Hierba oscura',
 'Surf':'Surf','Fishing':'Pesca','Walking':'Caminando','Shaking grass':'Hierba que se mueve','Dust cloud':'Nube de polvo',
 'Mon':'Lun','Tue':'Mar','Wed':'Mié','Thu':'Jue','Fri':'Vie','Sat':'Sáb','Sun':'Dom',
 'Normal Mode':'Modo Normal','Challenge Mode':'Modo Reto','Easy Mode':'Modo Fácil',
 'Linking Cord':'Cordón Unión'}.items())
# The explicit field context avoids e.g. Grass (type) vs grass (encounter method),
# or Sun (weekday) vs sun (weather). Cross-domain matches must agree.
def unanimous(text,indexes):
 vals=[v for idx in indexes if (v:=idx.get(text))]
 if vals and len({v[0] for v in vals})==1:return vals[0]
 return None

def evolution(s):
 v=manual.get(s)
 if v:return v
 v=items.get(s)
 if v:return v
 m=re.fullmatch(r'Lv (\d+)(.*)',s)
 if m:
  level,tail=m.groups(); tails={'':'',', day':', de día',', night':', de noche',', evening':', al atardecer',', female':', hembra',', male':', macho',', by personality':', según la personalidad',', with a free party slot and a Poké Ball':', con un hueco libre en el equipo y una Poké Ball',', Amped natures':', con una naturaleza de la Forma Aguda',', Low Key natures':', con una naturaleza de la Forma Grave',' with a Dark-type in the party':' con un Pokémon de tipo Siniestro en el equipo',' in rain':' bajo la lluvia',', Atk = Def':', Ataque = Defensa',', Atk < Def':', Ataque menor que Defensa',', Atk > Def':', Ataque mayor que Defensa'}
  if tail in tails:return 'Nv. '+level+tails[tail],'Spanish draft; preserves BB2 level and conditions'
 for pattern,idx,fmt in [(r'Holding (.+)',items,'Con {} equipado'),(r'Knowing (.+)',moves,'Con {} aprendido'),(r'Level up knowing (.+)',moves,'Subir de nivel con {} aprendido'),(r'Trade or Linking Cord, holding (.+)',items,'Intercambio o Cordón Unión, con {} equipado')]:
  m=re.fullmatch(pattern,s)
  if m and (v:=idx.get(m[1])):return fmt.format(v[0]),v[1]+'; BB2 condition preserved'
 m=re.fullmatch(r'Level up holding (.+), (day|night)',s)
 if m and (v:=items.get(m[1])):return 'Subir de nivel con '+v[0]+' equipado, '+('de día' if m[2]=='day' else 'de noche'),v[1]+'; BB2 condition preserved'
 m=re.fullmatch(r'(.+), (female|male|night)',s)
 if m and (v:=items.get(m[1])):return v[0]+', '+{'female':'hembra','male':'macho','night':'de noche'}[m[2]],v[1]+'; BB2 condition preserved'
 return None

def safe(s,src):return bool(s.strip()) and not re.search(r'[<>\x00-\x08\x0b\x0c\x0e-\x1f]',s) and sorted(re.findall(r'\{[A-Za-z][A-Za-z0-9_]*\}',s))==sorted(re.findall(r'\{[A-Za-z][A-Za-z0-9_]*\}',src))
description_drafts=dict(line.split('\t',1) for line in (ROOT/'tools/spanish-ability-descriptions.tsv').read_text(encoding='utf-8').splitlines() if line)
dex=read(W/'dex.json'); an={r['targets'][0][1]:r['english'] for r in dex if r['kind']=='ability'}
# Keep a strict separate dictionary of reference-resolved names for section matching.
resolved=collections.defaultdict(Index)
for r in dex:
 k=r['kind']; e=r['english']; v=None
 if k in ('pokemon','moves','ability','types','cats','tmPrefix'):
  idx={'pokemon':pokemon,'moves':moves,'ability':abilities,'types':types,'cats':manual,'tmPrefix':manual}[k];v=idx.get(e)
  if v:resolved[k].add(e,*v)
 elif k=='evolutions':v=evolution(e)
 elif k=='ability-description':
  name=an[r['targets'][0][1]]
  if name in custom_desc:v=(custom_desc[name],'BB2 description translated directly; community review')
  else:
   vals=flindex.get((abilitynames.get(norm(name)),norm(e)),[])
   if vals:
    # Prefer B2W2 then BW, otherwise the earliest exact matching English version.
    vg,txt=min(vals,key=lambda x: (0 if x[0]=='14' else 1 if x[0]=='11' else 2,int(x[0])))
    v=(txt,f'PokéAPI ability_flavor_text, same English description, version group {vg}')
   elif r['targets'][0][1] in description_drafts:v=(description_drafts[r['targets'][0][1]],'Spanish translation of BB2 description; no replacement of mechanics; review')
 if v and safe(v[0],e):r.update(translation=v[0],status='candidate',origin=v[1])
write(W/'dex.json',dex)
# Location and nature dictionaries are authoritative over draft candidates for exact context.
for file in read(W/'workspace.json')['files']:
 if file=='dex.json':continue
 rows=read(W/file)
 for r in rows:
  e=r['english']; k=r['kind']; target=r['targets'][0]; v=None
  if file=='domains.json' and k=='location':v=locations.get(e)
  elif file=='ui.json':
   if target[0]=='map':v=locations.get(e)
   elif target[0]=='messages' and target[1].startswith('trainers.nat_'):v=natures.get(e)
   elif target[0]=='messages' and target[1].startswith('tutors.location.'):v=locations.get(e)
   elif target[0]=='messages' and target[1] in ('items.oval_charm_name','items.shiny_charm_name'):v=items.get(e)
   elif target[0]=='ui':v=natures.get(e)
  elif file=='review-evolution-links.json':v=items.get(e) if k=='item' else evolution(e)
  elif file=='review-zones.json' and k in ('name','place'):v=locations.get(e)
  if v is None and file.startswith('section-') or v is None and file=='review-zones.json':
   if r['status']=='missing':
    # Resolve exact, unambiguous labels across reference domains. Do not translate
    # arbitrary sentences or replace substrings with guessed terms.
    v=unanimous(e,[resolved['pokemon'],resolved['moves'],resolved['ability'],resolved['types'],items,natures,locations])
    if not v and re.fullmatch(r'Lv \d+',e):v=('Nv. '+e[3:],'Spanish level label; numeric value preserved')
    if not v and re.fullmatch(r'\d+ Trainers?',e):v=(e.split()[0]+(' entrenador' if e.startswith('1 ') else ' entrenadores'),'Spanish trainer count')
    if not v and re.fullmatch(r'[\d\s.,%+−×/–—-]+',e):v=(e,'Language-neutral numeric label')
    if not v and file=='section-venues.json' and e in ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']:v=manual.get(e)
    if not v and e in ['Pokémon Trainer','Gym Leader','Elite Four','Champion','Rival','Male','Female','None','No item','No Ability']:v=manual.get(e)
    if not v and file=='review-zones.json' and k=='title':
     # Only translate a known trainer class + literal rival, never tracking IDs.
     if e=='Pokémon Trainer · Rival':v=('Entrenador Pokémon · Rival','Spanish trainer class draft')
  # Context-specific overrides for recurring labels and structured team summaries.
  if file=='section-core.json' and e in drafts['core']:
   v=(drafts['core'][e],'Spanish context draft — wild/core label')
  if file in ('section-trainers.json','section-venues.json','section-key-items.json','review-zones.json'):
   if e in drafts['sections'] and (e not in ('Sun','Mon','Tue','Wed','Thu','Fri','Sat') or file=='section-venues.json'):
    v=(drafts['sections'][e],'Spanish context draft — section label')
   if e in drafts['characters']:v=(drafts['characters'][e],'Spanish character name draft; verify ROM context')
   if e in drafts['trainerClasses'] and (e!='Psychic' or k=='alt'):
    v=(drafts['trainerClasses'][e],'Spanish trainer class draft; verify gender/context')
   m=re.fullmatch(r'Pre-(.+)',e)
   if m and m[1] in drafts['characters']:v=('Antes de '+drafts['characters'][m[1]],'Spanish progression label; named milestone preserved')
   m=re.fullmatch(r'(\d+) (badges?|Badges?|locations?|grottos?|trainers?)',e,re.I)
   if m:
    n,unit=m.groups(); singular=unit.lower().rstrip('s'); word={'badge':('medalla','medallas'),'location':('ubicación','ubicaciones'),'grotto':('claro oculto','claros ocultos'),'trainer':('entrenador','entrenadores')}[singular]
    v=(n+' '+word[n!='1'],'Spanish count; number preserved')
   m=re.fullmatch(r'(IVs|EVs) (\d+)',e)
   if m:v=(m[1]+' '+m[2],'Language-neutral stat value')
   m=re.fullmatch(r'Cars? (\d+(?:-\d+)?)',e)
   if m:v=(('Vagones ' if e.startswith('Cars') else 'Vagón ')+m[1],'Spanish car label; number preserved')
   if ' / ' in e:
    parts=e.split(' / '); vals=[resolved['ability'].get(x) for x in parts]
    if all(vals):v=(' / '.join(x[0] for x in vals),'Ability alternatives; reference names, order preserved')
   if file=='review-zones.json' and k=='title' and ' · ' in e:
    cls,name=e.split(' · ',1)
    if cls in drafts['trainerClasses']:
     v=(drafts['trainerClasses'][cls]+' · '+drafts['characters'].get(name,name),'Trainer class draft; retain unverified personal name')
   # Strict grammar: species: item · nature · EVs stat/stat · move / move ...
   m=re.fullmatch(r'(.+?): (.+?) · (.+?) · EVs ([A-Za-z/]+) · (.+)',e)
   if m:
    mon,item,nat,ev,ms=m.groups(); a=pokemon.get(mon);b=items.get(item);c=natures.get(nat);mm=[moves.get(x) for x in ms.split(' / ')]; stats={'HP':'PS','Atk':'At.','Def':'Def.','SpA':'At. Esp.','SpD':'Def. Esp.','Spe':'Vel.'}; evs=ev.split('/')
    if a and b and c and all(mm) and all(x in stats for x in evs):
     v=(a[0]+': '+b[0]+' · '+c[0]+' · EVs '+ '/'.join(stats[x] for x in evs)+' · '+' / '.join(x[0] for x in mm),'Structured team summary; reference names, EVs and move order preserved')
  if file=='section-core.json' and e=='Champion':v=('Después de la Liga','French source context: after League')
  if file in ('section-trainers.json','section-venues.json') and k=='title' and (t:=types.get(e)):v=t
  if file=='section-core.json' and e=='Grass' or file in ('section-trainers.json','section-venues.json') and e=='Psychic' and k=='text':
   r.update(translation=None,status='missing');r.pop('origin',None);continue
  if v and safe(v[0],e):
   # Preserve original surrounding whitespace where the HTML slot contains it.
   t=re.match(r'^\s*',e)[0]+v[0].strip()+re.search(r'\s*$',e)[0]
   if safe(t,e):r.update(translation=t,status='candidate',origin=v[1])
 write(W/file,rows)
# Exact coverage, unresolved review inventory, source revisions (no raw source files in repo).
coverage={}; missing={}
for f in read(W/'workspace.json')['files']:
 rows=read(W/f); c={'entries':len(rows),'targets':sum(len(r['targets']) for r in rows)}
 for st in ('candidate','approved','missing'):
  a=[r for r in rows if r['status']==st];c[st]=len(a);c[st+'Targets']=sum(len(r['targets']) for r in a)
 coverage[f[:-5]]=c
 missing[f[:-5]]=[{'id':r['id'],'kind':r['kind'],'english':r['english'],'targets':len(r['targets'])} for r in rows if r['status']=='missing']
write(W/'coverage.json',coverage)
write(ROOT/'tools/spanish-dictionary-review.json',{'repositories':manifest['repositories'],'verifiedFiles':len(manifest['files']),'language':'es-ES','status':'review only; no language enabled','coverage':coverage,'missing':missing})
print(json.dumps(coverage,ensure_ascii=False,indent=2))
