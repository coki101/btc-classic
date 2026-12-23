import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
import {logger} from './log.mjs';

// Single source of truth for served files: URL path -> filesystem path.
export const files=new Map(Object.entries({
 '/':'index.html',
 '/index.html':'index.html',
 '/style.css':'style.css',
 '/app.js':'app.js',
 '/labs.js':'labs.js',
 '/config.js':'config.js',
 '/logo.svg':'logo.svg',
 '/genesis-emblem.svg':'genesis-emblem.svg',
 '/nexus.js':'nexus.js',
 '/genesis.js':'genesis.js',
 '/genesis.css':'genesis.css',
 '/core3d.js':'core3d.js',
 '/vendor/three.module.js':'node_modules/three/build/three.module.js',
}));

const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};

// Long-lived cache for fingerprint-free static assets is acceptable because
// deployments replace files atomically; HTML/config stay no-store in server.
const TTL={'/vendor/three.module.js':86400000};

export async function serveStatic(pathname,res){
 const file=files.get(pathname);
 if(!file)return false;
 try{
  const data=await readFile(new URL('../'+file,import.meta.url));
  res.writeHead(200,{
   'Content-Type':mime[extname(file)]||'application/octet-stream',
   'Cache-Control':pathname in TTL?`public, max-age=${TTL[pathname]/1000}`:'no-cache',
   'ETag':'W/"'+data.length+'-'+data.subarray(0,64).toString('hex').slice(0,16)+'"',
  });
  res.end(data);
  return true;
 }catch(error){
  logger.warn('Static file missing',{path:pathname,file,error:error.code});
  res.writeHead(404,{'Content-Type':'application/json','Cache-Control':'no-store'});
  res.end(JSON.stringify({error:'Not found'}));
  return true;
 }
}
