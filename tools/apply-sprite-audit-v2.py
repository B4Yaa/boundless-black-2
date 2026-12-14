#!/usr/bin/env python3
"""BB2: install the reviewed sprite pairs in place, without changing catalogue IDs.
Only Python standard library is needed. The existing Node asset updater is used
for the two changed frontend assets. No Git operation is performed.
"""
from __future__ import annotations
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import subprocess
import sys
import tempfile
import time
import urllib.request
import zlib

HERE = Path(__file__).resolve().parent
SIG = b'\x89PNG\r\n\x1a\n'
MANIFEST = 'sprite-audit-v2-sources.json'
CSS_MARK = '/* BB2 sprite audit v2: aspect-ratio-safe detailed sprites. */'
PROFILE_MARK = '// BB2 sprite audit v2: exact shiny assets.'


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def blob_sha(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode('ascii') + data).hexdigest()


def paeth(a, b, c):
    p = a + b - c
    pa, pb, pc = abs(p-a), abs(p-b), abs(p-c)
    return a if pa <= pb and pa <= pc else b if pb <= pc else c


def decode_png(data):
    """Decode the indexed/RGBA/true-colour PNGs used by the source sprite pack.
    No resampling, colour quantization, or palette changes are performed.
    """
    require(data.startswith(SIG), 'Invalid PNG signature')
    require(len(data) <= 500000, 'Unexpectedly large sprite')
    pos = 8; head = palette = trns = None; idat = []; end = False
    while pos + 12 <= len(data):
        n = struct.unpack_from('>I', data, pos)[0]; kind = data[pos+4:pos+8]
        require(pos + 12 + n <= len(data), 'Truncated PNG chunk')
        payload = data[pos+8:pos+8+n]
        crc = struct.unpack_from('>I', data, pos+8+n)[0]
        require(zlib.crc32(kind+payload)&0xffffffff == crc, 'PNG CRC mismatch')
        pos += n + 12
        if kind == b'IHDR': head = struct.unpack('>IIBBBBB', payload)
        elif kind == b'PLTE': palette = payload
        elif kind == b'tRNS': trns = payload
        elif kind == b'IDAT': idat.append(payload)
        elif kind == b'IEND': end = True; break
    require(head is not None and end and idat, 'Incomplete PNG')
    w,h,depth,ct,compression,filter_method,interlace = head
    require(0 < w <= 512 and 0 < h <= 512, 'Unexpected PNG size')
    require(compression == filter_method == interlace == 0, 'Unsupported PNG encoding')
    channels = {0:1,2:3,3:1,4:2,6:4}.get(ct)
    require(channels is not None and depth in (1,2,4,8,16), 'Unsupported PNG colour type')
    require(ct in (0,3) or depth in (8,16), 'Unsupported PNG bit depth')
    require(ct != 3 or (palette and depth <= 8 and len(palette)%3 == 0), 'Invalid palette')
    stride = (w*channels*depth+7)//8; bpp = max(1,(channels*depth+7)//8)
    raw = zlib.decompress(b''.join(idat))
    require(len(raw)==(stride+1)*h, 'PNG data length mismatch')
    prev=bytearray(stride); rgba=bytearray(w*h*4); out=0
    maxval=(1<<depth)-1
    trans_gray = struct.unpack('>H',trns)[0] if ct==0 and trns and len(trns)==2 else None
    trans_rgb = struct.unpack('>HHH',trns) if ct==2 and trns and len(trns)==6 else None
    for y in range(h):
        ft=raw[y*(stride+1)]; row=bytearray(raw[y*(stride+1)+1:(y+1)*(stride+1)])
        require(ft in range(5),'Invalid PNG row filter')
        for i in range(stride):
            a = row[i-bpp] if i>=bpp else 0; b=prev[i]; c=prev[i-bpp] if i>=bpp else 0
            delta = 0 if ft==0 else a if ft==1 else b if ft==2 else (a+b)//2 if ft==3 else paeth(a,b,c)
            row[i]=(row[i]+delta)&255
        prev=row
        if depth==8: samples=row
        elif depth==16: samples=struct.unpack('>'+'H'*(len(row)//2),row)
        else: samples=[(row[(i*depth)//8]>>(8-depth-(i*depth)%8))&maxval for i in range(w*channels)]
        for x in range(w):
            s=tuple(samples[x*channels:(x+1)*channels]); scale=lambda v:(v*255+maxval//2)//maxval
            if ct==3:
                i=s[0]; require(i*3+2<len(palette),'Palette index out of range')
                r,g,b=palette[i*3:i*3+3]; a=trns[i] if trns and i<len(trns) else 255
            elif ct==0: r=g=b=scale(s[0]); a=0 if s[0]==trans_gray else 255
            elif ct==2: r,g,b=map(scale,s); a=0 if s==trans_rgb else 255
            elif ct==4: r=g=b=scale(s[0]); a=scale(s[1])
            else: r,g,b,a=map(scale,s)
            # Ignore invisible RGB so comparison is based on rendered pixels.
            rgba[out:out+4]=bytes((r,g,b,a)) if a else b'\0\0\0\0'; out+=4
    return w,h,bytes(rgba)


def png_chunk(kind,data):
    return struct.pack('>I',len(data))+kind+data+struct.pack('>I',zlib.crc32(kind+data)&0xffffffff)


def encode_png(w,h,rgba):
    scan=b''.join(b'\0'+rgba[y*w*4:(y+1)*w*4] for y in range(h))
    return SIG+png_chunk(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+png_chunk(b'IDAT',zlib.compress(scan,9))+png_chunk(b'IEND',b'')


def trim_png(data):
    w,h,rgba=decode_png(data)
    require(any(a==0 for a in rgba[3::4]), 'Source has no transparent background')
    visible=[i for i,a in enumerate(rgba[3::4]) if a]
    require(bool(visible),'Empty source sprite')
    x0=min(i%w for i in visible); x1=max(i%w for i in visible)+1
    y0=min(i//w for i in visible); y1=max(i//w for i in visible)+1
    nw,nh=x1-x0,y1-y0
    require(nw>=8 and nh>=8,'Unexpectedly small visible sprite')
    crop=b''.join(rgba[(y*w+x0)*4:(y*w+x1)*4] for y in range(y0,y1))
    return encode_png(nw,nh,crop),(nw,nh,crop)


def load_plan(root, manifest):
    require(manifest['schema']==1 and manifest['repository']=='PokeAPI/sprites','Unexpected source manifest')
    require(re.fullmatch(r'[0-9a-f]{40}',manifest['commit']), 'Invalid source commit')
    html=(root/'docs/fragments/dex.html').read_text(encoding='utf-8-sig')
    rows={}
    for key,body in re.findall(r'<tr\b[^>]*\bdata-k="(\d+-\d+)"[^>]*>(.*?)</tr>',html,re.S):
        m=re.search(r'<td\b[^>]*class="dic"[^>]*>\s*<img\b[^>]*\bsrc="([^"]+)"',body,re.S)
        if m: rows[key]='docs/'+m.group(1).split('?')[0]
    by_key={}; jobs={}; paths={}
    for e in manifest['entries']:
        k=e['key']; require(k not in by_key, 'Duplicate key: '+k); by_key[k]=e
        require(rows.get(k)==e['normal']['path'], 'Local Pokédex path differs: '+k)
        require(e['shiny']['path']=='docs/img/shiny/'+k+'.png','Unexpected shiny path: '+k)
        for typ in ('normal','shiny'):
            x=e[typ]; p=x['path']; target=(root/p).resolve()
            require((root/'docs/img').resolve() in target.parents,'Unsafe sprite path')
            require(re.fullmatch(r'[0-9a-f]{40}',x['sourceBlob']),'Invalid blob SHA')
            job=(int(e['sourceId']),typ,x['sourceBlob'])
            if p in paths:
                require(paths[p]['sourceBlob']==x['sourceBlob'] and paths[p]['previousSha256']==x['previousSha256'],'Conflicting shared sprite: '+p)
            else: paths[p]={**x,'job':job}
            jobs[job]=None
    for key,p in rows.items():
        require(p not in paths or key in by_key,'Would change unrelated shared sprite: '+key)
    return by_key,paths,jobs


def fetch_source(job,commit):
    source_id,typ,wanted=job
    url=f'https://raw.githubusercontent.com/PokeAPI/sprites/{commit}/sprites/pokemon/'+('shiny/' if typ=='shiny' else '')+str(source_id)+'.png'
    error=None
    for attempt in range(3):
        try:
            req=urllib.request.Request(url,headers={'User-Agent':'BB2-Sprite-Audit-v2'})
            with urllib.request.urlopen(req,timeout=25) as response:
                data=response.read(500001)
            require(blob_sha(data)==wanted,'Git blob SHA mismatch')
            result,pixels=trim_png(data)
            return result,pixels
        except Exception as exc:
            error=exc; time.sleep(0.5*(attempt+1))
    raise RuntimeError(f'{source_id} {typ}: {error}')


def modify_profile(data,keys):
    s=data.decode('utf-8'); newline='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
    match=re.search(r'const shinyAssetKeys=new Set\((\[[^\n]*\])\);',s)
    require(match is not None,'Cannot locate shiny asset registry in docs/profile.js')
    original=json.loads(match.group(1)); require(isinstance(original,list) and all(isinstance(k,str) for k in original),'Invalid shiny asset registry')
    # Add only the newly installed exact catalogue keys. Preserve existing source code and Rotom logic.
    new=sorted(set(original)|set(keys))
    s=s[:match.start(1)]+json.dumps(new,separators=(',',':'))+s[match.end(1):]
    return s.replace('\n',newline).encode('utf-8')


def modify_css(data,paths):
    s=data.decode('utf-8'); newline='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
    start=s.find(CSS_MARK)
    if start>=0:
        end=s.find('/* End BB2 sprite audit v2. */',start)
        require(end>=0,'Incomplete previous sprite audit CSS block')
        s=s[:start]+s[end+len('/* End BB2 sprite audit v2. */'):].lstrip('\n')
    selectors=',\n '.join('[src$="/'+p.split('docs/img/',1)[1]+'"]' for p in sorted(paths))
    block=(CSS_MARK+'\nimg:is('+selectors+'){object-fit:contain;image-rendering:pixelated}\n'
           ':is(.dic,.legend .licon) img:is('+selectors+'){width:60px;height:60px;max-width:100%;object-fit:contain}\n'
           '.poke .pic img:is('+selectors+'){width:64px;height:64px;object-fit:contain}\n'
           '/* End BB2 sprite audit v2. */\n')
    return (s.rstrip()+'\n\n'+block).replace('\n',newline).encode('utf-8')


def atomic_write(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    fd,tmp=tempfile.mkstemp(prefix='.bb2-sprite-',dir=path.parent)
    try:
        with os.fdopen(fd,'wb') as f: f.write(data)
        os.replace(tmp,path)
    finally:
        if os.path.exists(tmp): os.unlink(tmp)


def install(root,manifest,fetcher=fetch_source,run_assets=True,verbose=True):
    root=root.resolve(); by_key,paths,jobs=load_plan(root,manifest)
    if verbose: print(f'PLAN: {len(by_key)} forms, {len(paths)} PNG files, {len(jobs)} source requests.')
    # First fetch and decode everything. The user's working tree is not touched yet.
    def load(job): return job,fetcher(job,manifest['commit'])
    with ThreadPoolExecutor(max_workers=8) as pool:
        for i,(job,value) in enumerate(pool.map(load,jobs),1):
            jobs[job]=value
            if verbose and (i%10==0 or i==len(jobs)): print(f'Verified source PNGs: {i}/{len(jobs)}',flush=True)
    # Compare rendered pixels, not just file metadata. If an upstream "shiny" is
    # indistinguishable from normal, retain that old pair. Never fabricate a palette.
    rejected=[]
    for k,e in by_key.items():
        normal=jobs[(e['sourceId'],'normal',e['normal']['sourceBlob'])][1]
        shiny=jobs[(e['sourceId'],'shiny',e['shiny']['sourceBlob'])][1]
        if normal==shiny:
            require(e['shiny']['previousSha256'] is not None,'Missing shiny has identical source pixels: '+k)
            rejected.append(k)
    chosen={k:e for k,e in by_key.items() if k not in rejected}
    kept_paths={e[t]['path'] for e in chosen.values() for t in ('normal','shiny')}
    for k in rejected:
        require(not any(by_key[k][t]['path'] in kept_paths for t in ('normal','shiny')),'Inconsistent shared-source rejection')
    updates={}; originals={}
    for p,x in paths.items():
        if p not in kept_paths: continue
        target=root/p; old=target.read_bytes() if target.exists() else None
        next_png=jobs[x['job']][0]
        require((sha256(old) if old is not None else None)==x['previousSha256'] or old==next_png,
                'Local sprite changed since your audit, refusing overwrite: '+p)
        if old!=next_png: updates[p]=next_png
        originals[p]=old
    # Keep a complete provenance record for the artist/source pack; do not overwrite existing credits.
    lines=['# Sprite audit v2','', 'Source: [PokeAPI/sprites](https://github.com/PokeAPI/sprites) — '+manifest['commit']+'.',
           '', 'Pixel art uses the original Pokémon designs (Nintendo, Game Freak and The Pokémon Company) and the community artists credited in the [upstream README](https://github.com/PokeAPI/sprites/blob/'+manifest['commit']+'/README.md).',
           'Only transparent margins are trimmed; no AI generation, interpolation or recolouring. All source Git blob hashes are recorded in `tools/sprite-audit-v2-sources.json`.','',
           '| ROM form | Pokémon | PokéAPI ID | Status |','|---|---|---:|---|']
    for k,e in by_key.items(): lines.append(f"| {k} | {e['name']} | {e['sourceId']} | {'Kept existing pair (upstream pixels identical)' if k in rejected else 'Installed'} |")
    notes='docs/img/SPRITE-AUDIT-V2-SOURCES.md'
    keys=[k for k,e in chosen.items() if e['shiny']['previousSha256'] is None]
    p='docs/profile.js'; c='docs/css/main.css'
    extra={p:modify_profile((root/p).read_bytes(),keys),c:modify_css((root/c).read_bytes(),kept_paths),notes:('\n'.join(lines)+'\n').encode('utf-8')}
    for path,b in extra.items():
        f=root/path; old=f.read_bytes() if f.exists() else None; originals[path]=old
        if old!=b: updates[path]=b
    # The existing asset updater may regenerate these HTML entry points.
    for p in ('docs/index.html','docs/profile/index.html','docs/overlay.html','docs/calc/index.html'):
        f=root/p; originals[p]=f.read_bytes() if f.exists() else None
    require((root/'tools/update-assets-v6.mjs').is_file() or not run_assets,'Missing asset updater')
    try:
        for p,b in updates.items(): atomic_write(root/p,b)
        if run_assets:
            subprocess.run(['node',str(root/'tools/update-assets-v6.mjs'),'--write'],cwd=root,check=True)
            subprocess.run(['node',str(root/'tools/update-assets-v6.mjs'),'--check'],cwd=root,check=True)
            subprocess.run(['node','--check',str(root/'docs/profile.js')],cwd=root,check=True)
        for p in kept_paths:
            require((root/p).read_bytes()==jobs[paths[p]['job']][0],'Written PNG mismatch: '+p)
        registry=(root/'docs/profile.js').read_text(encoding='utf-8')
        require(all('"'+k+'"' in registry for k in keys),'New shiny registry incomplete')
    except BaseException:
        for p,old in originals.items():
            target=root/p
            if old is None:
                if target.exists(): target.unlink()
            elif not target.exists() or target.read_bytes()!=old: atomic_write(target,old)
        raise
    report={'forms':len(chosen),'pngFiles':len(kept_paths),'newShiny':len(keys),'skippedIdenticalPairs':rejected,'changedFiles':len(updates)}
    if verbose: print('PASS: '+json.dumps(report,ensure_ascii=False)+'\nNo Git commit or push. Refresh the browser and validate before committing.')
    return report


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo',type=Path,default=HERE.parent)
    p.add_argument('--plan',action='store_true',help='Validate catalogue mapping only; no downloads or writes.')
    a=p.parse_args(); manifest=json.loads((HERE/MANIFEST).read_text(encoding='utf-8'))
    if a.plan:
        keys,paths,jobs=load_plan(a.repo.resolve(),manifest)
        print(f'PLAN OK: {len(keys)} forms, {len(paths)} PNG destinations, {len(jobs)} verified source references. No files written.')
    else: install(a.repo,manifest)


if __name__=='__main__':
    try: main()
    except Exception as e:
        print('ERROR: '+str(e),file=sys.stderr);sys.exit(1)
