import test from 'node:test';
import assert from 'node:assert/strict';
import { makeToken, checkToken, passwordMatches, TOKEN_TTL_SECONDS } from '../src/auth.mjs';
const key='this-is-a-sufficiently-long-jwt-demo-secret-key';
test('password comparisons are strict and do not match malformed values',()=>{
 assert.equal(passwordMatches('valid pass phrase 42','valid pass phrase 42'),true);
 assert.equal(passwordMatches('wrong','valid pass phrase 42'),false);
 assert.equal(passwordMatches('',''),false);
 assert.equal(passwordMatches(null,'valid pass phrase 42'),false);
 assert.equal(passwordMatches('a'.repeat(513),'a'.repeat(513)),false);
});
test('signed token verifies with the correct secret and has finite expiry',()=>{
 const token=makeToken(key,1000000000);
 assert.equal(checkToken(token,key,1000000001),true);
 assert.equal(checkToken(token,key,1000000000+(TOKEN_TTL_SECONDS+1)*1000),false);
 assert.equal(checkToken(token,'other-secret',1000000001),false);
 assert.equal(checkToken(token+'x',key,1000000001),false);
 assert.equal(checkToken('',key,1000000001),false);
});
test('token cannot be modified without breaking the signature',()=>{
 const token=makeToken(key,1000000000);
 const [head,payload,signature]=token.split('.');
 const parsed=JSON.parse(Buffer.from(payload,'base64url').toString());
 parsed.sub='unauthorized-admin';
 const forged=`${head}.${Buffer.from(JSON.stringify(parsed)).toString('base64url')}.${signature}`;
 assert.equal(checkToken(forged,key,1000000001),false);
});
