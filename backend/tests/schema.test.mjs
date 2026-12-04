import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import sampleData from '../src/sample-data.json' with {type:'json'};
const ddl=readFileSync(new URL('../sql/001_init.sql',import.meta.url),'utf8');
test('schema contains key tables, server constraints, and concurrency-safe ID sequences',()=>{
 for(const s of ['CREATE TABLE IF NOT EXISTS shipments','CREATE TABLE IF NOT EXISTS inventory_items','CREATE TABLE IF NOT EXISTS app_metadata','CREATE SEQUENCE IF NOT EXISTS shipper_number_seq','CREATE SEQUENCE IF NOT EXISTS item_number_seq','CHECK (quantity >= 0)','shipment_date_order','dimensions_all_or_none']) assert.ok(ddl.includes(s),`missing ${s}`);
});
test('source project sample records have unique IDs for Neon initial seed',()=>{
 assert.equal(new Set(sampleData.shipments.map(x=>x.id)).size,sampleData.shipments.length);
 assert.equal(new Set(sampleData.items.map(x=>x.id)).size,sampleData.items.length);
 assert.ok(sampleData.shipments.length>0 && sampleData.items.length>0);
});
