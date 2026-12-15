import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.argv[2] || 8000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port');
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
const server = http.createServer((req,res)=>{
  try {
    if (req.method !== 'GET' && req.method !== 'HEAD') {res.writeHead(405).end();return;}
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (pathname.split('/').some(s=>s.startsWith('.')) || pathname.includes('\\')) {res.writeHead(403).end();return;}
    let file = path.resolve(root,'.'+pathname);
    if(file!==root && !file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    const real=fs.realpathSync(file);
    if(!real.startsWith(root+path.sep) || !fs.statSync(real).isFile()){res.writeHead(403).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(real).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
    if(req.method==='HEAD'){res.end();return;}
    fs.createReadStream(real).on('error',()=>res.destroy()).pipe(res);
  }catch{res.writeHead(404).end('Not found');}
});
server.on('error', error=>{
  if(error.code==='EADDRINUSE')console.error(`Port ${port} is already in use. Stop the previous server (Ctrl+C), or open http://127.0.0.1:${port}/docs/ if it is the BB2 server. To use another port: node tools/serve-local.mjs ${port===8000?8001:8000}`);
  else console.error('Local server:',error.message);
  process.exitCode=1;
});
server.listen(port,'127.0.0.1',()=>console.log(`BB2 local: http://127.0.0.1:${port}/docs/ (Ctrl+C to stop)`));
