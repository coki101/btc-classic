import {createCache} from '../network-cache.mjs';
import {UPSTREAM,btcPaths,limits} from './config.mjs';
import {logger} from './log.mjs';

async function upstream(urls,options={}){
 for(const url of urls){
  try{
   const r=await fetch(url,{...options,signal:AbortSignal.timeout(limits.timeoutMs)});
   if(!r?.ok){logger.warn('Upstream HTTP status',{host:new URL(url).hostname,status:r?.status||'no response'});continue;}
   const raw=await r.text();
   let data;
   try{data=JSON.parse(raw);}
   catch{if(/^[a-f0-9]{64}$/.test(raw.trim()))data=raw.trim();else continue;}
   if(data?.error)continue;
   if(options.method==='POST'&&(!data||!Object.hasOwn(data,'result')))continue;
   return data;
  }catch(e){logger.warn('Upstream failure',{host:new URL(url).hostname,name:e.name,code:e.cause?.code||''});}
 }
 throw Error('Upstream providers unavailable');
}

const read=createCache({ttl:limits.cacheTtl,maxStale:900000,maxEntries:limits.cacheMaxEntries});

export {upstream};

export async function bitcoin(path){
 if(!btcPaths.test(path))throw Error('Invalid Bitcoin query');
 return (await read(path,()=>fetchBitcoin(path))).value;
}

async function fetchBitcoin(path){
 if(path==='/v1/mining/hashrate/3d'){
  return Promise.any([
   upstream([UPSTREAM.hashrate.mempool]).then(d=>d.currentHashrate),
   upstream([UPSTREAM.hashrate.blockchain]).then(d=>d.values?.at(-1)?.y*1e12),
   upstream([UPSTREAM.hashrate.blockchair]).then(d=>Number(d.data?.hashrate_24h)),
  ].map(p=>p.then(n=>{if(!Number.isFinite(n)||n<=0)throw Error('Invalid hashrate');return {currentHashrate:n};})));
 }
 if(path==='/blocks/tip/height'){
  return Promise.any([
   upstream([UPSTREAM.height.mempool]),
   upstream([UPSTREAM.height.blockstream]),
   upstream([UPSTREAM.height.blockchain]),
   upstream([UPSTREAM.height.blockcypher]).then(d=>d.height),
   upstream([UPSTREAM.height.blockchair]).then(d=>d.data?.blocks),
  ].map(p=>p.then(n=>{if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid height');return n;})));
 }
 const urls=[UPSTREAM.bitcoin[0]+path];
 if(!path.startsWith('/v1/'))urls.push(UPSTREAM.bitcoin[1]+path);
 return upstream(urls);
}

const readTelemetry=createCache({ttl:limits.cacheTtl,maxStale:900000});

export async function telemetry(){
 const unavailable={value:null,timestamp:null,state:'unavailable'};
 const [height,hashrate]=await Promise.all([
  readTelemetry('height',()=>bitcoin('/blocks/tip/height')).catch(()=>unavailable),
  readTelemetry('hashrate',()=>bitcoin('/v1/mining/hashrate/3d')).catch(()=>unavailable),
 ]);
 return {height:height.value,hashrate:hashrate.value?.currentHashrate??null,metadata:{height:{timestamp:height.timestamp,state:height.state},hashrate:{timestamp:hashrate.timestamp,state:hashrate.state}}};
}
