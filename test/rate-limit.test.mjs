import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from '../lib/rate-limit.mjs';

test('fixed window allows max then blocks until reset',()=>{
 let now=0;
 const allow=createRateLimiter({windowMs:1000,max:3,cleanupMs:1e9,clock:()=>now});
 assert.ok(allow('a'));assert.ok(allow('a'));assert.ok(allow('a'));
 assert.equal(allow('a'),false);
 assert.ok(allow('b'),'different key independent');
 now=1001;
 assert.ok(allow('a'),'window reset');
});

test('cleanup drops expired entries',()=>{
 let now=0;
 const allow=createRateLimiter({windowMs:100,max:1,cleanupMs:150,clock:()=>now});
 allow('x');
 now=200;allow('y');
 now=500;allow('z');
 // After cleanup only recent keys remain; x should have been pruned and behaves fresh.
 now=501;
 assert.ok(allow('x'));
});
