import {createCache} from '../network-cache.mjs';
import {UPSTREAM} from './config.mjs';
import {upstream} from './bitcoin.mjs';

const METHODS=['getSlot','getBalance','getTransaction','getTokenSupply'];
const base58=/^[1-9A-HJ-NP-Za-km-z]{32,88}$/;

const MAX_JSON_BYTES=64*1024;
const jsonSize=v=>{try{return JSON.stringify(v).length;}catch{return Infinity;}};

function validate(method,params){
 if(!METHODS.includes(method)||!Array.isArray(params)||params.length>2)throw Error('Invalid RPC query');
 if(jsonSize(params)>MAX_JSON_BYTES)throw Error('Invalid RPC parameters');
 if(method==='getSlot'){if(params.length!==0)throw Error('Invalid RPC parameters');return;}
 if(typeof params[0]!=='string'||!base58.test(params[0]))throw Error('Invalid RPC parameters');
 for(const extra of params.slice(1))if(extra!==null&&typeof extra!=='object')throw Error('Invalid RPC parameters');
}

const readSlot=createCache({ttl:10000,maxStale:0});

export async function solanaProvider(method,params){
 validate(method,params);
 const data=await upstream(UPSTREAM.solana(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
 return data.result;
}

export async function solana(method,params){
 if(method==='getSlot'&&Array.isArray(params)&&params.length===0){
  return (await readSlot('slot',async()=>{
   const v=await solanaProvider(method,params);
   if(!Number.isSafeInteger(v)||v<0)throw Error('Invalid slot');
   return v;
  })).value;
 }
 return solanaProvider(method,params);
}
