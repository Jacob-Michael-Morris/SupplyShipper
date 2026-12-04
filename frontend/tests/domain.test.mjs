import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import {
  validateShipment, validateItem, itemMatches, shipmentMatches, summary,
  itemStatus, nextId, dateLabel
} from '../src/lib/logic.js';
const base=resolve(new URL('..',import.meta.url).pathname);
test('React application has seven routes and shared UI components',()=>{
  const app=readFileSync(join(base,'src/App.tsx'),'utf8');
  for(const route of ['/', '/shippers/new', '/shippers', '/shippers/find','/items/new','/items','/items/find']){
    assert.ok(app.includes(`path="${route}"`),route);
  }
  for(const file of ['src/components/Layout.tsx','src/components/Dashboard.tsx','src/components/Forms.tsx','src/components/RecordPages.tsx'])
    assert.ok(existsSync(join(base,file)),file);
});
test('validated shipment and draft constraints retained',()=>{
  assert.deepEqual(Object.keys(validateShipment({description:'',origin:'',destination:''})).sort(),['description','destination','origin']);
  assert.equal(validateShipment({description:'A',origin:'X',destination:'Y',pickupDate:'2026-12-05',eta:'2026-12-04'}).eta.length>0,true);
  assert.equal(Object.keys(validateShipment({description:'Partial'},{draft:true})).length,0);
});
test('item validation and quantities retained',()=>{
  assert.ok(validateItem({description:'A',owner:'X',location:'Y',quantity:'-1'}).quantity);
  assert.ok(validateItem({description:'A',owner:'X',location:'Y',quantity:'1',length:'4',width:'',height:''}).length);
  assert.equal(itemStatus({status:'Available',quantity:0}),'Out of stock');
});
test('search, reporting and record identifiers remain correct',()=>{
  const ship={id:'SHP-42',status:'Delivered',description:'Widgets',origin:'Albuquerque',destination:'Denver',pickupDate:'2026-12-04'};
  const item={id:'ITM-7',status:'Available',quantity:3,description:'Tape',owner:'Sales',location:'Warehouse A'};
  assert.ok(shipmentMatches(ship,{query:'SHP-42',status:'Delivered',origin:'albu',destination:'denv'}));
  assert.ok(itemMatches(item,{query:'tape',location:'warehouse',status:'Low stock',owner:'sales'}));
  assert.equal(summary({shipments:[ship],items:[item]}).delivered,1);
  assert.equal(nextId([{id:'SHP-1046'}],'SHP-',1045),'SHP-1047');
  assert.match(dateLabel('2026-12-04'),/Dec 4/);
});
test('Render uses Vite build and SPA rewrite',()=>{
  const config=readFileSync(join(base,'../render.yaml'),'utf8');
  assert.match(config,/npm install && npm run build/);
  assert.match(config,/VITE_API_BASE_URL/);
  assert.match(config,/destination: \/index.html/);
  assert.ok(!config.includes('PUBLIC_API_URL'));
});
test('React app protects shared records and saves theme separately',()=>{
  const client=readFileSync(join(base,'src/api/client.ts'),'utf8');
  const theme=readFileSync(join(base,'src/components/Layout.tsx'),'utf8');
  assert.match(client,/Bearer \$\{token\}/);
  assert.match(client,/sessionStorage\.setItem/);
  assert.match(theme,/localStorage\.setItem\('supplyshipper-theme'/);
  assert.ok(!client.includes('DATABASE_URL'));
});
