import {manifest,manifestHash,validateChain,recordId,merkleProof,verifyProof} from '../protocol.mjs';
import {genesisState} from '../genesis.mjs';
import {verifyHeader} from '../pow.mjs';
import {bitcoin,telemetry} from './bitcoin.mjs';
import {solana} from './solana.mjs';
import {btcPaths,limits} from './config.mjs';

// No official chain has been published. Never synthesize blocks.
const blocks=async()=>[],chain=async()=>[],findBlock=async()=>null;

const status=async()=>({status:'ok',mode:'stateless',state:genesisState().status});

function parsePagination(searchParams){
 const rawLimit=searchParams.get('limit')??'20',rawOffset=searchParams.get('offset')??'0';
 if(!/^-?\d+$/.test(rawLimit)||!/^-?\d+$/.test(rawOffset))return null;
 const limit=Number(rawLimit),offset=Number(rawOffset);
 if(limit<limits.pagination.limit.min||limit>limits.pagination.limit.max)return null;
 if(offset<limits.pagination.offset.min||offset>limits.pagination.offset.max)return null;
 return {limit,offset};
}

export function verifyHeaderParam(raw){
 if(typeof raw!=='string'||!/^[a-fA-F0-9]{160}$/.test(raw.trim()))throw Error('Expected 80-byte hexadecimal header');
 return verifyHeader(raw.trim());
}

// Returns true when the request targeted an API route (handled or 4xx/5xx answer sent).
export function makeRouter(){
 return async function handleApi(req,res,u,send){
 if(req.method!=='GET'){send(405,{error:'Method not allowed'});return true;}
 if(u.pathname==='/api/v1/genesis/manifest'){send(200,{manifest,manifestHash,sealed:false});return true;}
 if(u.pathname==='/api/v1/protocol/status'){send(200,{network:manifest.network,version:'1.0.0-dev',armed:false,persistence:await status(),genesisBlock:null});return true;}
 if(u.pathname==='/api/v1/genesis/status'||u.pathname==='/api/v1/network/status'||u.pathname==='/api/v1/health'){send(200,await status());return true;}
 if(u.pathname==='/api/v1/genesis/countdown'){send(200,{...genesisState(),persistence:await status()});return true;}
 if(u.pathname==='/api/v1/protocol/config'){send(200,manifest);return true;}
 if(u.pathname==='/api/v1/blocks'){const p=parsePagination(u.searchParams);if(!p){send(400,{error:'Invalid pagination'});return true;}send(200,await blocks(p.limit,p.offset));return true;}
 if(u.pathname==='/api/v1/blocks/latest'){const a=await blocks(1);send(a.length?200:404,a[0]||{error:'No blocks'});return true;}
 const bm=u.pathname.match(/^\/api\/v1\/blocks\/(?:height\/(\d+)|([a-f0-9]{64}))$/);
 if(bm){const v=await findBlock(bm[1]||bm[2],!!bm[1]);send(v?200:404,v||{error:'Block not found'});return true;}
 if(u.pathname==='/api/v1/chain/validation'){const a=await chain();send(200,{count:a.length,valid:a.length?validateChain(a):null,status:a.length?'CHECKED':'EMPTY'});return true;}
 const tm=u.pathname.match(/^\/api\/v1\/transactions\/([a-f0-9]{64})(\/proof)?$/);
 if(tm){
  const a=await chain();
  for(const block of a){
   const i=block.records.findIndex(x=>recordId(x)===tm[1]);
   if(i>=0){
    const p=merkleProof(block.records,i);
    send(200,tm[2]?{...p,verified:verifyProof(p.id,p.root,p.proof),blockHash:block.hash}:{id:p.id,record:block.records[i],blockHash:block.hash});
    return true;
   }
  }
  send(404,{error:'Record not found'});return true;
 }
 if(u.pathname==='/api/v1/genesis/block'){send(404,{error:'No official genesis block generated'});return true;}
 if(u.pathname==='/api/genesis'){send(200,{...genesisState(),mode:'stateless',protocolReady:false,armed:false,network:manifest.network});return true;}
 if(u.pathname==='/api/bitcoin/query'){
  const path=u.searchParams.get('path')||'';
  if(!btcPaths.test(path)){send(400,{error:'Invalid Bitcoin query'});return true;}
  try{send(200,await bitcoin(path));}catch{send(503,{error:'Bitcoin providers unavailable'});}
  return true;
 }
 if(u.pathname==='/api/solana/query'){
  const raw=u.searchParams.get('params')||'[]';
  if(raw.length>limits.maxQueryBytes){send(400,{error:'Invalid Solana parameters'});return true;}
  let params;
  try{params=JSON.parse(raw);}
  catch{send(400,{error:'Invalid Solana parameters'});return true;}
  // Reject unknown query keys so a mistyped request fails loudly instead of silently.
  for(const key of u.searchParams.keys())if(key!=='method'&&key!=='params'){send(400,{error:'Unknown query parameter: '+key});return true;}
  try{send(200,{result:await solana(u.searchParams.get('method'),params)});}
  catch(e){
   // Distinguish client mistakes from provider failures.
   if(/Invalid RPC/.test(e.message))send(400,{error:e.message});
   else send(503,{error:'Solana providers unavailable'});
  }
  return true;
 }
 if(u.pathname==='/api/bitcoin/metrics'){try{send(200,await telemetry());}catch{send(503,{error:'Telemetry unavailable'});}return true;}
 if(u.pathname==='/api/time'){send(200,{now:new Date().toISOString(),epoch:Date.now()});return true;}
 if(u.pathname==='/api/pow/verify'){
  try{send(200,verifyHeaderParam(u.searchParams.get('header')));}
  catch(e){send(400,{error:e.message});}
  return true;
 }
 return false;
 };
}

export {bitcoin,telemetry,solana,verifyHeader};
