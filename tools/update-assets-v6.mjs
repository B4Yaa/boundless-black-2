// Rebuild the static asset fingerprints and startup script preload list.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const docs=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../docs');
const file=path.join(docs,'index.html');
const current=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
const hash=p=>createHash('sha256').update(fs.readFileSync(path.join(docs,p),'utf8').replace(/\r\n/g,'\n')).digest('hex').slice(0,16);
// Update lazy dependencies before hashing their parent script in the HTML.
function versionScript(file,transform){
 const target=path.join(docs,file);
 const source=fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n');
 const next=transform(source);
 if(source===next)return;
 if(process.argv[2]!=='--write')throw Error('Stale dependencies in '+file+'. Run node tools/update-assets-v6.mjs --write');
 fs.writeFileSync(target,next);
}
versionScript('js/missing.js',s=>s.replace(/dex-plan(?:-data|-view)?\.js\?v=[a-f0-9]+/g,
 ref=>ref.split('?')[0]+'?v='+hash('js/'+ref.split('?')[0])));
versionScript('js/living-dex-worker.js',s=>s
 .replace(/profile-save-reader\.js\?v=[a-f0-9]+/g,'profile-save-reader.js?v='+hash('profile-save-reader.js'))
 .replace(/living-dex\.js\?v=[a-f0-9]+/g,'living-dex.js?v='+hash('js/living-dex.js')));
versionScript('js/companion-plus.js',s=>s.replace(/living-dex-worker\.js\?v=[a-f0-9]+/g,'living-dex-worker.js?v='+hash('js/living-dex-worker.js')));
versionScript('story-guide-loader.js',s=>s.replace(/name==='story-guide-view.js'\?'[^']+':'[^']+'/,
 `name==='story-guide-view.js'?'${hash('story-guide-view.js')}':'${hash('story-guide-browser.js')}'`));
const fingerprint=(text,dir=docs)=>text.replace(/((?:src|href)=")([^"?]+\.(?:js|css))(?:\?[^"]*)?(")/g,(all,pre,ref,post)=>{
  if(/^(?:https?:|\/\/|data:)/i.test(ref))return all;
  const target=path.resolve(dir,ref);
  assert(target.startsWith(docs+path.sep)&&fs.existsSync(target),'Missing or unsafe asset '+ref);
  return pre+ref+'?v='+hash(path.relative(docs,target))+post;
});
let html=fingerprint(current.replace(/<link rel="preload" as="script" href="[^"]+">\n?/g,''));
// The OBS overlay page (docs/overlay.html) has no preload list, only fingerprints.
const overlayFile=path.join(docs,'overlay.html'),overlay=fs.readFileSync(overlayFile,'utf8').replace(/\r\n/g,'\n'),overlayNext=fingerprint(overlay);
const calcFile=path.join(docs,'calc','index.html'),calc=fs.readFileSync(calcFile,'utf8').replace(/\r\n/g,'\n'),calcNext=fingerprint(calc,path.dirname(calcFile));
const template=html.match(/<template id="bb2-boot-scripts">([\s\S]*?)<\/template>/);
assert(template,'Missing startup template');
const urls=[...template[1].matchAll(/<script\b[^>]*src="([^"]+)"/g)].map(m=>m[1]);
assert.equal(urls.length,new Set(urls).size,'Duplicate startup script');
html=html.replace('</head>',urls.map(url=>`<link rel="preload" as="script" href="${url}">`).join('\n')+'\n</head>');
// The indexable Profile route is a generated entry point, not a second app.
// Regenerate it with the same command whenever the guide shell or assets change.
const profileFile=path.join(docs,'profile','index.html');
const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
const attr=s=>s.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
function required(pattern,label){const m=html.match(pattern);assert(m,'Missing '+label);return m[1];}
const guideTitle=decode(required(/<title>([^<]+)<\/title>/,'guide title'));
const guideDescription=decode(required(/<meta name="description" content="([^"]+)"\s*\/?>/,'guide description'));
const guideCanonical=required(/<link href="([^"]+)" rel="canonical"\s*\/?>/,'guide canonical');
const profileTitle=decode(required(/data-bb2-profile-title="([^"]+)"/,'profile title'));
const profileDescription=decode(required(/data-bb2-profile-description="([^"]+)"/,'profile description'));
const profileCanonical=new URL('profile/',guideCanonical).href;
let profile=html
 .replace('<html lang="fr">','<html lang="fr" data-bb2-guide-title="'+attr(guideTitle)+'" data-bb2-guide-description="'+attr(guideDescription)+'">')
 .replace('<meta charset="utf-8">','<meta charset="utf-8">\n<base href="../" data-bb2-profile-base>')
 .replace(/<title>[^<]+<\/title>/,'<title>'+attr(profileTitle)+'</title>')
 .replace(/(<meta name="description" content=")[^"]+("[^>]*>)/,'$1'+attr(profileDescription)+'$2')
 .replace(/(<meta property="og:title" content=")[^"]+("[^>]*>)/,(_,a,b)=>a+attr('Boundless Black 2 — Trainer Profile & Progress Tracker')+b)
 .replace(/(<meta property="og:description" content=")[^"]+("[^>]*>)/,(_,a,b)=>a+attr('Import your Pokémon Boundless Black 2 save (.sav or .dsv) and automatically track your Pokédex, defeated trainers, collected items, shiny Pokémon, badges and overall completion.')+b)
 .replace(/(<meta property="og:url" content=")[^"]+("[^>]*>)/,'$1'+profileCanonical+'$2')
 .replace(/(<link href=")[^"]+(" rel="canonical"[^>]*>)/,'$1'+profileCanonical+'$2')
 .replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/,(_,a,data,b)=>a+JSON.stringify({...JSON.parse(data),name:profileTitle,description:profileDescription,url:profileCanonical})+b)
 .replace('<main id="profile" role="tabpanel" hidden ','<main id="profile" role="tabpanel" ')
 .replace('<main id="wild" role="tabpanel">','<main id="wild" role="tabpanel" hidden>')
 .replace('aria-current="page" href="../docs/index.html"','href="../docs/index.html"')
 .replace('href="profile/" data-page="profile"','aria-current="page" href="profile/" data-page="profile"')
 .replace('aria-controls="wild" aria-selected="true"','aria-controls="wild" aria-selected="false"')
 .replace('aria-controls="profile" aria-selected="false"','aria-controls="profile" aria-selected="true"');
assert(profile.includes('<base href="../" data-bb2-profile-base>')&&profile.includes('href="'+profileCanonical+'" rel="canonical"'),'Profile entry generation failed');
if(process.argv[2]==='--write'){
  if(current!==html)fs.writeFileSync(file,html);
  if(overlay!==overlayNext)fs.writeFileSync(overlayFile,overlayNext);
  if(calc!==calcNext)fs.writeFileSync(calcFile,calcNext);
  fs.mkdirSync(path.dirname(profileFile),{recursive:true});
  if(!fs.existsSync(profileFile)||fs.readFileSync(profileFile,'utf8').replace(/\r\n/g,'\n')!==profile)fs.writeFileSync(profileFile,profile);
  console.log('OK: asset versions/preloads refreshed.');
}else if(process.argv.length===2||process.argv[2]==='--check'){
  assert.equal(current,html,'Stale asset version or preload list. Run node tools/update-assets-v6.mjs --write');
  assert.equal(overlay,overlayNext,'Stale overlay asset version. Run node tools/update-assets-v6.mjs --write');
  assert.equal(calc,calcNext,'Stale calculator asset version. Run node tools/update-assets-v6.mjs --write');
  assert.equal(fs.readFileSync(profileFile,'utf8').replace(/\r\n/g,'\n'),profile,'Stale Profile entry. Run node tools/update-assets-v6.mjs --write');
  console.log(`OK: static asset fingerprints and ${urls.length} ordered startup preloads.`);
}else throw Error('Usage: node tools/update-assets-v6.mjs [--check|--write]');
