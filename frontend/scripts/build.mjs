/** A reproducible static build, using only Node.js. Render publishes the dist folder. */
import { cpSync, mkdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..',import.meta.url)));
const dist = join(root, 'dist');
const externalApi=(process.env.PUBLIC_API_URL||'').trim().replace(/\/$/,'');
if(externalApi && !(/^https:\/\/[a-z0-9.-]+(?::\d+)?$/.test(externalApi)||/^http:\/\/localhost:\d+$/.test(externalApi))){throw Error('PUBLIC_API_URL must be an HTTPS origin (or localhost for development).');}
rmSync(dist,{recursive:true,force:true});mkdirSync(dist,{recursive:true});
for(const name of ['index.html','create-shipper.html','my-shippers.html','find-shipper.html','create-item.html','my-items.html','find-item.html']){
  let text=readFileSync(join(root,name),'utf8');
  text=text.replaceAll('CSC670 Module 3','CSC670 · Full Stack');
  writeFileSync(join(dist,name),text);
}
for(const name of ['css','assets','js']) cpSync(join(root,name),join(dist,name),{recursive:true});
writeFileSync(join(dist,'js/config.js'),`window.SupplyShipperConfig = Object.freeze({ apiBaseUrl: ${JSON.stringify(externalApi)} });\n`);
writeFileSync(join(dist,'robots.txt'),'User-agent: *\nAllow: /\n');
writeFileSync(join(dist,'404.html'),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Not found | SupplyShipper</title><link rel="stylesheet" href="css/styles.css"></head><body><main class="app-main"><h1>Page not found</h1><p>Sorry, this address does not exist.</p><a class="btn btn-primary" href="index.html">Back to Dashboard</a></main></body></html>');
writeFileSync(join(dist,'_headers'),'/js/config.js\n  Cache-Control: no-store\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n');
console.log('Built SupplyShipper frontend into',dist,'API origin:',externalApi||'(same-origin)');
