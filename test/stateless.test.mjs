import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from '../server.mjs';
test('stateless HTTP contract without database', async()=>{
 const server=makeServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 try {
 const base='http://127.0.0.1:'+server.address().port;
 const get=async path=>{const r=await fetch(base+path);return [r.status,await r.json()];};
 for(const path of ['/api/health','/api/v1/health','/api/v1/network/status']){
 const [code,body]=await get(path);assert.equal(code,200);assert.equal(body.mode,'stateless');assert.equal(body.status,'ok');assert.equal('database' in body,false);
 }
 const [code,protocol]=await get('/api/v1/protocol/status');assert.equal(code,200);assert.equal(protocol.persistence.mode,'stateless');assert.equal(protocol.armed,false);
 const [gc,g]=await get('/api/genesis');assert.equal(gc,200);assert.equal(g.mode,'stateless');assert.equal(g.genesisBlock,null);
 assert.deepEqual(await get('/api/v1/blocks'),[200,[]]);
 assert.equal((await get('/api/v1/blocks?limit=0'))[0],400);
 assert.equal((await get('/api/v1/genesis/block'))[0],404);
 }finally{await new Promise(resolve=>server.close(resolve));}
});
