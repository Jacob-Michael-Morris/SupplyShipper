import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
const root=resolve(import.meta.dirname,'..');
const pages=['index.html','create-shipper.html','my-shippers.html','find-shipper.html','create-item.html','my-items.html','find-item.html'];
test('all 7 pages retain valid semantic HTML and the Figma-inspired top navigation',()=>{
 for(const page of pages){const html=readFileSync(join(root,page),'utf8');
  for(const tag of ['<!doctype html>','<header','<nav','<main','<footer','js/theme.js','js/config.js','js/main.js']) assert.ok(html.toLowerCase().includes(tag.toLowerCase()),`${page}: missing ${tag}`);
  assert.ok(html.includes('primary-nav'),`${page}: top navigation missing`);
 }
});
test('all referenced relative assets exist and configure API without exposing secrets',()=>{
 for(const page of pages){const html=readFileSync(join(root,page),'utf8');
  for(const r of html.matchAll(/(?:src|href)="([^"#]+)"/g)){
   const ref=r[1];if(/^(https?:|mailto:)/.test(ref))continue;
   assert.ok(existsSync(join(root,ref)),`${page}: missing ${ref}`);
  }
 }
 const config=readFileSync(join(root,'js/config.js'),'utf8');
 assert.ok(!/DATABASE_URL|ADMIN_PASSWORD|JWT_SECRET|postgresql:\/\//.test(config));
});
