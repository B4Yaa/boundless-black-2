// Read-only release check. Run after staging, before committing.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8'}).trim();
const publicFiles=['docs','credits','screenshots','android','index.html','preview.png','pwa.webmanifest','sw.js','pwa-assets.json','sitemap.xml','tools'];
const pending=git('diff','--name-only','--',...publicFiles);
assert(!pending,'Unstaged changes would not be published:\n'+pending);
const untracked=git('ls-files','--others','--exclude-standard','--','docs','tools/*.mjs');
assert(!untracked,'Review untracked files before release:\n'+untracked);
function run(name,...args){
 console.log('\n'+name);
 execFileSync(process.execPath,['tools/'+name+'.mjs',...args],{cwd,stdio:'inherit'});
}
run('build-pwa-assets','--check');
run('validate-architecture');
run('validate-seo-release','--full');
const included=new Set(['test-v110-integration','test-native-trainers','test-calc-integration',
 'test-machine-sync-parity','test-trainer-sync-parity','test-wild-held-items','test-seo-pokedex-routing']);
for(const file of readdirSync(new URL('./',import.meta.url)).sort()){
 if(!/^test-.*\.mjs$/.test(file))continue;
 const name=file.slice(0,-4);
 if(!included.has(name)&&!/^test-performance-v[1-6]$/.test(name))run(name);
}
console.log('PASS: offline inventory, catalogues, pages and regression tests. Private saves and emulator sessions are separate checks.');
