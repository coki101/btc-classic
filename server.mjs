import {createServer} from 'node:http';
import {publicConfig} from './genesis.mjs';
import {makeRouter} from './lib/api.mjs';
import {serveStatic} from './lib/static.mjs';
import {securityHeaders,VERSION} from './lib/config.mjs';
import {createRateLimiter} from './lib/rate-limit.mjs';
import {logger} from './lib/log.mjs';

const PROXY_PREFIXES=['/api/bitcoin/','/api/solana/'];
const RATE_LIMIT={windowMs:60000,max:Number(process.env.RATE_LIMIT_MAX||120)};

export function makeServer(){
 const router=makeRouter();
 const limit=createRateLimiter(RATE_LIMIT);
 return createServer(async(req,res)=>{
  const started=Date.now();
  for(const [k,v] of Object.entries(securityHeaders))res.setHeader(k,v);
  const send=(code,obj)=>{
   res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});
   res.end(JSON.stringify(obj));
  };
  try{
   const u=new URL(req.url,'http://localhost');
   if(PROXY_PREFIXES.some(p=>u.pathname.startsWith(p))){
    const ip=req.socket.remoteAddress||'unknown';
    if(!limit(ip)){
     res.writeHead(429,{'Content-Type':'application/json','Cache-Control':'no-store','Retry-After':'60'});
     res.end(JSON.stringify({error:'Rate limit exceeded'}));
     logger.warn('Request rejected (429)',{path:u.pathname,ip});
     return;
    }
   }
   if(u.pathname==='/config.js'){
    res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8','Cache-Control':'no-store'});
    logAccess(req,u,res,started);
    return res.end('window.BTCC_CONFIG='+JSON.stringify(publicConfig())+';');
   }
   if(u.pathname==='/api/config'){send(200,publicConfig());return logAccess(req,u,res,started);}
   if(u.pathname==='/api/health'){send(200,{status:'ok',version:VERSION,mode:'stateless'});return logAccess(req,u,res,started);}
   if(await router(req,res,u,send))return logAccess(req,u,res,started);
   if(await serveStatic(u.pathname,res))return logAccess(req,u,res,started);
   send(404,{error:'Not found'});
   logAccess(req,u,res,started);
  }catch(error){
   logger.error('Unhandled request error',{message:error.message});
   if(!res.headersSent)send(500,{error:'Internal error'});else res.end();
   logAccess(req,{url:req.url},res,started);
  }
 });
}

function logAccess(req,u,res,started){
 let path='?';try{path=new URL(u.url,'http://localhost').pathname;}catch{}
 logger.info('request',{method:req.method,path,status:res.statusCode,ms:Date.now()-started});
}

if(process.argv[1]&&new URL('file://'+process.argv[1]).href===import.meta.url){
 const port=Number(process.env.PORT||8080);
 const server=makeServer();
 server.listen(port,'0.0.0.0',()=>logger.info('Server listening',{port,version:VERSION}));
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{
  logger.info('Shutting down',{signal});
  server.close(()=>process.exit(0));
  setTimeout(()=>process.exit(0),5000).unref();
 });
}
