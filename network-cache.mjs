export function createCache({ttl=60000,maxStale=900000,maxEntries=256,retryDelay=15000,clock=Date.now}={}){
 const entries=new Map(),pending=new Map(),failures=new Map();
 return async function read(key,load){
  const now=clock(),old=entries.get(key);
  if(old&&now-old.timestamp<ttl)return {...old,state:'fresh'};
  if(pending.has(key))return pending.get(key);
  if((failures.get(key)||0)>now){
   if(old&&now-old.timestamp<=maxStale)return {...old,state:'stale'};
   throw Error('Provider temporarily unavailable');
  }
  if(pending.size>=maxEntries)throw Error('Network request capacity exceeded');
  const task=Promise.resolve().then(load).then(value=>{
   if(value===undefined)throw Error('Invalid provider response');
   const entry={value,timestamp:clock()};
   if(entries.size>=maxEntries)entries.delete(entries.keys().next().value);
   entries.set(key,entry);failures.delete(key);return {...entry,state:'fresh'};
  }).catch(error=>{
   if(failures.size>=maxEntries)failures.delete(failures.keys().next().value);
   failures.set(key,clock()+retryDelay);
   if(old&&clock()-old.timestamp<=maxStale)return {...old,state:'stale'};
   throw error;
  }).finally(()=>pending.delete(key));
  pending.set(key,task);return task;
 };
}
