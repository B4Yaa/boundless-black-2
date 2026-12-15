// Refresh generated routes and fingerprints using the existing release pipeline.
// Run only on a clean feature branch. No commit, push or deployment is performed.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const tools=path.dirname(fileURLToPath(import.meta.url));
const root=path.dirname(tools);
const commands=['update-assets-v6.mjs','build-seo-sections.mjs','build-seo-guide.mjs','build-seo-pokedex.mjs','build-seo-map.mjs','build-seo-tms.mjs','build-seo-adventure.mjs'];
for(const name of commands)execFileSync(process.execPath,[path.join(tools,name),'--write'],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,[path.join(tools,'validate-seo-release.mjs')],{cwd:root,stdio:'inherit'});
console.log('Preview prepared. Run node tools/serve-local.mjs 8000 and test mobile and desktop. No GitHub publication performed.');
