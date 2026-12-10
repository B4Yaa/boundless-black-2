#!/usr/bin/env python3
"""Install local PC form sprites. No ROM/save access. Python 3 standard library only."""
import argparse, concurrent.futures, json, pathlib, struct, urllib.request, zlib, sys
ROOT=pathlib.Path(__file__).resolve().parent.parent
MANIFEST=json.loads((ROOT/'tools/storage-sprite-sources.json').read_text(encoding='utf-8'))

def valid_png(data):
    if not data.startswith(b'\x89PNG\r\n\x1a\n'): return False
    pos=8; first=True; image=False
    while pos+12<=len(data):
        n=struct.unpack_from('>I',data,pos)[0]; end=pos+12+n
        if end>len(data): return False
        kind=data[pos+4:pos+8]; body=data[pos+8:pos+8+n]
        if zlib.crc32(kind+body)&0xffffffff!=struct.unpack_from('>I',data,pos+8+n)[0]:return False
        if first:
            if kind!=b'IHDR' or n!=13:return False
            w,h=struct.unpack_from('>II',body)
            if not (0<w<=1024 and 0<h<=1024):return False
            first=False
        if kind==b'IDAT':image=True
        if kind==b'IEND':return image and n==0 and end==len(data)
        pos=end
    return False

def jobs(include_catalogue):
    for key,slug in MANIFEST['cosmetic'].items():
        for shiny in (False,True):
            folder='unown' if key.startswith('201-') else 'storage-forms'
            yield (key,shiny,[slug],ROOT/'docs/img'/folder/('shiny' if shiny else '')/(key+'.png'))
    if include_catalogue:
        for key,slugs in MANIFEST['catalogueShiny'].items():
            yield (key,True,slugs,ROOT/'docs/img/shiny'/(key+'.png'))

def install(job,verify):
    key,shiny,slugs,dest=job
    if dest.is_file() and valid_png(dest.read_bytes()):return True,'existing',str(dest.relative_to(ROOT))
    if verify:return False,'missing',str(dest.relative_to(ROOT))
    errors=[]
    for slug in slugs:
        # Showdown uses different names for the two normal punctuation forms.
        source_slug = {'unown-exclamation': 'unown-em', 'unown-question': 'unown-qm'}.get(slug, slug) if not shiny else slug
        url=MANIFEST['source']+'/gen5'+('-shiny' if shiny else '')+'/'+source_slug+'.png'
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'BB2 documentation sprite installer'}),timeout=15) as response:
                data=response.read(2*1024*1024+1)
            if len(data)>2*1024*1024 or not valid_png(data):raise ValueError('invalid PNG')
            dest.parent.mkdir(parents=True,exist_ok=True)
            tmp=dest.with_suffix('.png.tmp');tmp.write_bytes(data);tmp.replace(dest)
            return True,'downloaded',str(dest.relative_to(ROOT))
        except Exception as exc:errors.append(f'{slug}: {exc}')
    return False,'failed',str(dest.relative_to(ROOT))+' | '+'; '.join(errors)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--include-catalogue-shiny',action='store_true',help='Also attempt 46 missing catalogue shiny sprites.')
    parser.add_argument('--verify-only',action='store_true',help='Check local PNGs, no downloads.')
    parser.add_argument('--dry-run',action='store_true',help='Print planned paths, no writes.')
    args=parser.parse_args(); work=list(jobs(args.include_catalogue_shiny))
    print(MANIFEST['mappingNote'])
    if args.dry_run:
        for k,sh,slugs,dest in work: print(k,'shiny' if sh else 'normal',','.join(slugs),dest.relative_to(ROOT))
        print(f'{len(work)} planned files');return 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        results=list(pool.map(lambda job:install(job,args.verify_only),work))
    for ok,status,detail in results:print(('OK' if ok else 'WARNING'),status,detail)
    count=sum(x[0] for x in results);print(f'{count}/{len(work)} valid local PNGs. {len(work)-count} missing or failed.')
    return int(count!=len(work))

if __name__=='__main__':sys.exit(main())
