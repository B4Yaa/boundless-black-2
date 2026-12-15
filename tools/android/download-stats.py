"""Public release-asset download counts. No API key, personal data or install telemetry."""
import argparse,json,urllib.request,urllib.error
from datetime import datetime,timezone
URL='https://api.github.com/repos/B4Yaa/boundless-black-2/releases?per_page=100'
def stats(releases):
 return [(r['tag_name'],a['name'],a['download_count']) for r in releases if not r.get('draft') and r.get('tag_name','').startswith('android-v') for a in r.get('assets',[]) if a.get('name','').endswith('.apk') and isinstance(a.get('download_count'),int)]
def fetch():
 url=URL;rows=[]
 while url:
  req=urllib.request.Request(url,headers={'Accept':'application/vnd.github+json','User-Agent':'BB2-Android-Download-Stats','X-GitHub-Api-Version':'2022-11-28'})
  with urllib.request.urlopen(req,timeout=20) as r:
   rows.extend(stats(json.load(r)));links=r.headers.get('Link','');url=next((x.split(';')[0].strip()[1:-1] for x in links.split(',') if 'rel="next"' in x),None)
 return rows
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--json',action='store_true');p.add_argument('--fixture');a=p.parse_args()
 try:
  rows=stats(json.load(open(a.fixture,encoding='utf-8'))) if a.fixture else fetch()
 except (urllib.error.URLError,ValueError,OSError) as e:raise SystemExit('Unable to fetch GitHub release statistics: '+str(e))
 if a.json:print(json.dumps({'checkedAt':datetime.now(timezone.utc).isoformat(),'downloads':sum(x[2] for x in rows),'assets':[dict(tag=t,asset=n,downloads=c) for t,n,c in rows]},indent=2))
 else:
  print('BB2 Android - GitHub Release downloads (not installations)');print('As of',datetime.now(timezone.utc).isoformat())
  for tag,name,count in rows:print(f'{tag:20} {count:8,d}  {name}')
  print(f'Total downloads: {sum(x[2] for x in rows):,}')
  if not rows:print('No published android-v* release containing an APK found.')
