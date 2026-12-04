import test from 'node:test';
import assert from 'node:assert/strict';
import {validateShipment,validateItem,itemStatus,summary,shipmentMatches,itemMatches} from '../src/logic.mjs';
test('shipment draft allows partial details while completed shipment requires origin/destination',()=>{
 assert.ok(validateShipment({description:'Test'}).origin);
 assert.equal(Object.keys(validateShipment({description:'Partial'}, {draft:true})).length,0);
 assert.ok(validateShipment({}, {draft:true}).description);
 assert.ok(validateShipment({description:'Test',origin:'Albuquerque',destination:'Denver',pickupDate:'2026-12-10',eta:'2026-12-01'}).eta);
});
test('item quantity and dimensions are validated and stock is derived consistently',()=>{
 const item={description:'Box',owner:'Warehouse',quantity:0,location:'A',status:'Available',length:'',width:'',height:''};
 assert.deepEqual(validateItem(item),{});
 assert.equal(itemStatus(item),'Out of stock');
 assert.ok(validateItem({...item,quantity:'-1'}).quantity);
 assert.ok(validateItem({...item,length:'2'}).length);
});
test('filters and Dashboard calculations operate with backend-shaped records',()=>{
 const s={id:'SHP-1046',status:'Delivered',description:'Box',origin:'ABQ',destination:'DEN'};
 const i={id:'ITM-2188',description:'Packing tape',location:'A',owner:'Shipping',status:'Available',quantity:0};
 assert.equal(shipmentMatches(s,{status:'Delivered',query:'SHP-1046'}),true);
 assert.equal(itemMatches(i,{status:'Out of stock',location:'A'}),true);
 const stats=summary({shipments:[s],items:[i]});
 assert.equal(stats.delivered,1);
 assert.equal(stats.outOfStock,1);
});
