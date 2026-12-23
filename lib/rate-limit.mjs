import {logger} from './log.mjs';
// Fixed-window limiter keyed by client IP with periodic cleanup.
export function createRateLimiter({windowMs=60000,max=120,cleanupMs=300000,clock=Date.now}={}){
 const hits=new Map();
 let lastCleanup=clock();
 return function allow(key){
  const now=clock();
  if(now-lastCleanup>cleanupMs){
   lastCleanup=now;
   for(const [k,v] of hits)if(v.reset<=now)hits.delete(k);
  }
  const entry=hits.get(key);
  if(!entry||entry.reset<=now){hits.set(key,{count:1,reset:now+windowMs});return true;}
  entry.count++;
  if(entry.count>max){
   if(entry.count===max+1)logger.warn('Rate limit exceeded',{key});
   return false;
  }
  return true;
 };
}
