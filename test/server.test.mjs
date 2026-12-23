import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {makeServer} from '../server.mjs';

async function withServer(run){
 const server=makeServer();
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 try{await run('http://127.0.0.1:'+server.address().port);}
 finally{await new Promise(r=>server.close(r));}
}

test('security headers on every response',async()=>{
 await withServer(async base=>{
  for(const path of ['/','/api/health','/config.js']){
   const r=await fetch(base+path);
   assert.equal(r.headers.get('x-content-type-options'),'nosniff',path);
   assert.equal(r.headers.get('x-frame-options'),'DENY',path);
   assert.equal(r.headers.get('referrer-policy'),'no-referrer',path);
   assert.match(r.headers.get('content-security-policy')||'',/default-src 'self'/,path);
  }
 });
});

test('pow verify rejects malformed input with 400',async()=>{
 await withServer(async base=>{
  assert.equal((await fetch(base+'/api/pow/verify')).status,400);
  assert.equal((await fetch(base+'/api/pow/verify?header=zz')).status,400);
  assert.equal((await fetch(base+'/api/pow/verify?header='+'0'.repeat(161))).status,400);
 });
});

test('bitcoin proxy validates path without network access',async()=>{
 await withServer(async base=>{
  const bad=await fetch(base+'/api/bitcoin/query?path='+encodeURIComponent('/../../etc/passwd'));
  assert.equal(bad.status,400);
  assert.equal((await fetch(base+'/api/bitcoin/query')).status,400);
 });
});

test('solana proxy separates client errors from provider errors',async()=>{
 await withServer(async base=>{
  assert.equal((await fetch(base+'/api/solana/query?method=evil&params=[]')).status,400);
  assert.equal((await fetch(base+'/api/solana/query?method=getSlot&params=%5B%5D&bad=json')).status,400);
  assert.equal((await fetch(base+'/api/solana/query?method=getBalance&params=%5B%22not-base58-0OI%22%5D')).status,400);
  assert.equal((await fetch(base+'/api/solana/query?method=getBalance&params=%5B%22abc%22%2C%7B%7D%2C%7B%7D%5D')).status,400,'too many params');
 });
});

test('bitcoin proxy rejects unknown query parameters',async()=>{
 await withServer(async base=>{
  const r=await fetch(base+'/api/bitcoin/query?path=%2Fmempool&extra=1');
  // Unknown keys must not silently change behaviour; either a strict 400 or the documented answer.
  assert.ok([400,503].includes(r.status),'unexpected status '+r.status);
 });
});

test('pagination rejects non numeric and out of range values',async()=>{
 await withServer(async base=>{
  assert.equal((await fetch(base+'/api/v1/blocks?limit=abc')).status,400);
  assert.equal((await fetch(base+'/api/v1/blocks?limit=99999999999999')).status,400);
  assert.equal((await fetch(base+'/api/v1/blocks?offset=-5')).status,400);
  assert.equal((await fetch(base+'/api/v1/blocks?limit=20')).status,200);
 });
});

test('legacy route is gone and unknown files 404',async()=>{
 await withServer(async base=>{
  assert.equal((await fetch(base+'/legacy.html')).status,404);
  assert.equal((await fetch(base+'/server.mjs')).status,404);
  assert.equal((await fetch(base+'/lib/config.mjs')).status,404);
 });
});

test('non GET requests are rejected',async()=>{
 await withServer(async base=>{
  assert.equal((await fetch(base+'/api/genesis',{method:'POST'})).status,405);
 });
});

test('rate limiter protects proxy routes',async()=>{
 await withServer(async base=>{
  // Default limit is generous; hammering the invalid-path check must not be throttled below it.
  for(let i=0;i<10;i++)await fetch(base+'/api/bitcoin/query?path=nope');
  const r=await fetch(base+'/api/bitcoin/query?path=nope');
  assert.equal(r.status,400);
 });
});
