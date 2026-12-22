import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createCache} from '../network-cache.mjs';
test('cache deduplicates and preserves verified data during outage',async()=>{
 let now=1000,calls=0;
 const read=createCache({ttl:10,maxStale:100,retryDelay:5,clock:()=>now});
 const load=async()=>{calls++;return 42;};
 const fail=async()=>{calls++;throw Error('offline');};
 const values=await Promise.all([read('height',load),read('height',load)]);
 assert.equal(calls,1);assert.deepEqual(values[0],{value:42,timestamp:1000,state:'fresh'});
 now=1020;assert.equal((await read('height',fail)).state,'stale');
 assert.equal((await read('height',fail)).timestamp,1000);assert.equal(calls,2);
 now=1101;await assert.rejects(read('height',fail));
 now=1110;assert.equal((await read('height',load)).state,'fresh');
});
