#!/usr/bin/env python3
"""Build the wild held-item catalogue from a verified V5.2+ extractor output.
Usage: python tools/build-wild-held-items.py PATH_TO_EXTRACTED_ROM_EXPORT
No ROM or save is written. Existing gameplay catalogues are not regenerated.
"""
import argparse, hashlib, json, re, struct
from pathlib import Path
from html import unescape
from collections import defaultdict
from wild_held_dexnav import build_nav_farm
ROOT=Path(__file__).resolve().parents[1]
DOC=ROOT/'docs'
def read(p): return json.loads(p.read_text(encoding='utf-8-sig'))
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def text_digest(p): return hashlib.sha256(p.read_bytes().replace(b'\r\n',b'\n')).hexdigest()
def write(p,d): p.write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8',newline='\n')
def require(ok,msg):
    if not ok: raise ValueError(msg)
# ROM item IDs, not National Dex or official item IDs from a different game.
IT_ADDITIONS={33:'Latte Mumu',44:'Ceneremagica',86:'Minifungo',94:'Miele',151:'Baccapesca',152:'Baccafrago',153:'Baccapera',199:'Baccababiri',224:'Velopuro',229:'Pietrastante',230:'Bandana',257:'Metalpolvere',274:'Velopolvere',277:'Metronomo',279:'Rallentocoda',545:'Bulbo',546:'Ricaripila',571:'Piumabella',580:'Fungusvalore',806:'Nettare rosso',807:'Nettare giallo',808:'Nettare rosa',809:'Nettare viola'}
FR_FULL={90:'Poussière Étoile',91:'Morceau Étoile',93:'Écaille Cœur',222:'Poudre Argentée',224:'Rune Purifiante',227:'Écaille Océan',235:'Écaille Draco',236:'Balle Lumière',239:'Grain Miracle',240:'Lunettes Noires',241:'Ceinture Noire',246:'Glace Éternelle',248:'Cuillère Tordue',251:'Mouchoir Soie',269:'Lumargile',271:'Herbe Pouvoir',296:'Grosse Racine',326:'Griffe Rasoir',583:'Morceau Comète'}
def build(export):
    manifest=read(export/'manifest.json'); require(manifest['schema']==2,'Unsupported extractor manifest')
    for f,meta in manifest['files'].items():
        p=export/f; require(p.is_file() and p.stat().st_size==meta['bytes'] and digest(p)==meta['sha256'],f'Invalid export file {f}')
    source=export/'pokedex_and_moves.json'; raw=read(source)
    game=read(DOC/'data/dex-game.json'); wild=read(DOC/'data/wild-game.json')
    rom=manifest['rom']['sha256']; require(rom==game['source']['rom']['sha256']==wild['source']['rom']['sha256'],'ROM revision mismatch')
    species={s['id']:s for s in raw['species']}; mapping=read(ROOT/'tools/rom-data/pokedex-mapping.json')
    old={s['id']:s for s in read(ROOT/'tools/rom-data/species.json')}
    require({m['key'] for m in mapping}=={m['k'] for m in game['mons']},'Incomplete Pokédex mapping')
    held={}; by_pair={}; personal={}
    for m in mapping:
        k=m['key']; pid=m['personalId']; s=species[pid]; o=old[pid]
        require(s['personalRecordStatus']=='decoded' and all(s[f]==o[f] for f in ['baseStats','types','abilities','formStatsIdx','formCount']),f'Personal mismatch {k}')
        b=bytes.fromhex(s['rawPersonalHex']); slots=list(struct.unpack_from('<HHH',b,12))
        require(slots==[s['wildHeldItemIds'][f] for f in ['common','rare','veryRare']],f'Invalid held items {k}')
        by_pair[m['speciesId'],m['form']]=k
        if any(slots): held[k]=slots; personal[k]=pid
    ids=sorted({i for slots in held.values() for i in slots if i})
    # Keep raw personal slots above for provenance. Apply the engine's early return
    # to the reverse index: matching first slots suppress the third, even if both are zero.
    # Normal encounter methods only. Hidden Grotto encounters are not assumed to carry items.
    farm=defaultdict(lambda:defaultdict(set))
    for z in wild['routes']:
        for method in z['methods']:
            for row in method['rows']:
                for _,sid,form,*_ in row['variants']:
                    k=by_pair.get((sid,form))
                    if k is None:
                        # Seasonal forms share the base personal record; verify explicitly.
                        s=species[sid]; require(s['formStatsIdx']==0 and 0<=form<s['formCount'] and row['key']==by_pair[sid,0],f'Unmapped wild form {sid}-{form}')
                        k=row['key']
                    require(k==row['key'],f'Encounter key mismatch {k}')
                    slots=held.get(k,[])
                    if slots and slots[0]==slots[1]:
                        slots=slots[:2]
                    for idx,i in enumerate(slots):
                        if i and (idx<2 or method['kind']=='darkGrass'):
                            farm[i][k].add(z['index'])
    # Existing localized names and existing sprites only. No guessed sprite paths.
    names=read(DOC/'data/team-names.json'); packs={l:read(DOC/f'i18n/{l}/ui.json') for l in ['it','es']}
    cards=read(DOC/'data/items-game.json')['items']; html=(DOC/'fragments/key-items.html').read_text(encoding='utf-8')
    heads=re.findall(r'<article\b[^>]*class="[^"]*\bitem-card\b[^"]*"[^>]*>(.*?)</article>',html,re.S)
    require(len(heads)==len(cards),'Item card mapping mismatch')
    icons={}; fr_names={}
    for c,h in zip(cards,heads):
        i=c['itemId']; img=re.search(r'<span class="kicon">\s*<img[^>]*\bsrc="([^"]+)"',h); title=re.search(r'<div class="kiwhere">\s*<b[^>]*>(.*?)</b>',h,re.S)
        if i and img and (DOC/img[1]).is_file(): icons[i]=img[1]
        if i and title: fr_names[i]=unescape(re.sub('<[^>]+>','',title[1]))
    items={}
    for i in ids:
        en=raw['texts']['items'][i]; require(en==names['en']['items'][i],f'Item name mismatch {i}')
        it=packs['it']['domains']['items'].get(en,IT_ADDITIONS.get(i)); es=packs['es']['domains']['items'].get(en)
        require(it and es,f'Missing translation {i}')
        icon=f'img/items-rom/item-{i:04d}.png'; icon=icon if (DOC/icon).is_file() else icons.get(i)
        items[str(i)]={'names':{'fr':fr_names.get(i,FR_FULL.get(i,names['fr']['items'][i])),'en':en,'it':it,'es':es},'icon':icon}
    result={'schema':1,'source':{'rom':rom,'extractorVersion':manifest['extractorVersion'],'pokedexSha256':digest(source),'mappingSha256':text_digest(ROOT/'tools/rom-data/pokedex-mapping.json'),'wildSha256':text_digest(DOC/'data/wild-game.json')},'byKey':held,'personalIds':personal,'items':items,'farm':{str(i):{k:sorted(v) for k,v in sorted(farm[i].items())} for i in sorted(farm)},'navFarm':build_nav_farm(held,wild)}
    out=DOC/'data/wild-held-items.json'; write(out,result)
    mp=DOC/'data/manifest.json'; dm=read(mp); dm['data']['wildHeldItems']={'path':'data/wild-held-items.json','sha256':digest(out),'bytes':out.stat().st_size}; mp.write_text(json.dumps(dm,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
    print(f"OK: {len(mapping)} mapped forms, {len(held)} with held items, {len(items)} item IDs, {len(farm)} classic item IDs, {len(result['navFarm'])} DexNav item IDs, {len(set(result['farm']) | set(result['navFarm']))} total source item IDs.")
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('export',type=Path);build(p.parse_args().export)
