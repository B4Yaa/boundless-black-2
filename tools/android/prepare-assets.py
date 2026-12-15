"""Prepare the Android edition from the current public documentation, never private files."""
import argparse, re, shutil, subprocess, tempfile
from pathlib import Path
P=Path(__file__).resolve().parent
parser=argparse.ArgumentParser();parser.add_argument('--repo',type=Path,default=P.parent.parent);parser.add_argument('--output',type=Path,default=P/'assets');args=parser.parse_args()
repo=args.repo.resolve();output=args.output.resolve()
if output.name!='assets' or output == repo or output in repo.parents: raise SystemExit('Refusing unsafe output location')
with tempfile.TemporaryDirectory(prefix='bb2-android-') as tmp:
 site=Path(tmp)/'site';site.mkdir()
 for name in ['docs','credits','screenshots']:
  shutil.copytree(repo/name,site/name,ignore=shutil.ignore_patterns('*.sav','*.dsv','*.srm','*.nds','*.apk','__pycache__','.git'))
 for name in ['index.html','preview.png']:shutil.copy2(repo/name,site/name)
 # If the shared game code changed incompatibly, fail explicitly instead of overwriting it.
 # The mobile core patch may already be integrated into the public web build.
 patch=str(P/'mobile-core.patch')
 if subprocess.run(['git','apply','--reverse','--check',patch],cwd=site,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode != 0:
  subprocess.run(['git','apply','--check',patch],cwd=site,check=True)
  subprocess.run(['git','apply',patch],cwd=site,check=True)
 for src in (P/'overlay').rglob('*'):
  if src.is_file():
   dest=site/src.relative_to(P/'overlay');dest.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(src,dest)
 for f in site.rglob('*.html'):
  s=f.read_text(encoding='utf-8');rel=f.relative_to(site).as_posix()
  # Remove the web-only Android promotion and any Windows download CTA.
  s=re.sub(r'<a\b[^>]*\bclass="bb2-android-release"[^>]*>.*?</a>','',s,flags=re.S)
  s=re.sub(r'<script\b[^>]*\bsrc="[^"]*android-release\.js(?:\?[^\"]*)?"[^>]*></script>\s*','',s)
  s=re.sub(r'<a\b[^>]*href="https://github\.com/B4Yaa/boundless-black-2/releases/[^\"]*BB2-Documentation\.exe"[^>]*>.*?</a>','',s)
  if rel in ['index.html','credits/index.html','docs/overlay.html']:
   s=s.replace('</head>','<script src="/__android-download.js"></script></head>',1)
  elif rel.startswith('docs/') and f.name=='index.html':
   # Match the validated APK insertion points: before head/body close.
   s=s.replace('</head>','<script src="/__android-download.js"></script><link rel="stylesheet" href="/docs/css/mobile-app.css?v=8">\n</head>',1)
   s=s.replace('</body>','<script src="/docs/js/mobile-app.js?v=8"></script>\n</body>',1)
   s=re.sub(r'(js/pokedex\.js)\?v=[^\"]+',r'\1?v=mobile12',s)
  if rel=='credits/index.html':
   s=re.sub(r'<p class="note">Statistiques de visite anonymes avec .*?</p>','<p class="note">Offline edition: analytics disabled. / Version hors ligne : statistiques desactivees.</p>',s,count=1)
  f.write_text(s,encoding='utf-8',newline='')
 (site/'docs/js/android-release.js').unlink(missing_ok=True)
 (site/'docs/js/stats.js').write_text('/* Offline edition: no analytics or network requests. */\nwindow.bb2Stat = function(){};\n',encoding='utf-8')
 # The site is built in a temporary directory; replace only the generated assets after success.
 if output.exists():
  if not (output/'site').is_dir():raise SystemExit('Output exists and is not an Android asset directory')
  shutil.rmtree(output/'site')
 shutil.copytree(site,output/'site')
 print('Prepared',sum(x.is_file() for x in (output/'site').rglob('*')),'public files.')
