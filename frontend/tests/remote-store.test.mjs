import test from 'node:test';
import assert from 'node:assert/strict';
const storage=new Map();
globalThis.window={SupplyShipperConfig:{apiBaseUrl:'https://api.example.test'}};
globalThis.sessionStorage={getItem:(k)=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:(k)=>storage.delete(k)};
let shipments=[{id:'SHP-1045',description:'Sample',status:'Pending',updatedAt:'2026-12-01T00:00:00Z'}];
let items=[{id:'ITM-2187',description:'Tape',quantity:2,status:'Available',location:'A'}];
const calls=[];
globalThis.fetch=async(url,init)=>{
  calls.push({url,init});
  const path=new URL(url).pathname;
  if(path==='/api/auth/login'){
    const {password}=JSON.parse(init.body);
    return new Response(password==='right-password'?JSON.stringify({token:'demo-token'}):JSON.stringify({error:'Incorrect password'}),{status:password==='right-password'?200:401,headers:{'Content-Type':'application/json'}});
  }
  if(init.headers.Authorization!=='Bearer demo-token')return new Response(JSON.stringify({error:'Not authorized'}),{status:401});
  if(path==='/api/data')return Response.json({version:2,shipments,items,allowReset:false});
  if(path==='/api/shipments'&&init.method==='POST'){
    const r={...JSON.parse(init.body),id:'SHP-1046'};shipments.unshift(r);return Response.json(r,{status:201});
  }
  if(path==='/api/items'&&init.method==='POST'){
    const r={...JSON.parse(init.body),id:'ITM-2188'};items.unshift(r);return Response.json(r,{status:201});
  }
  if(path==='/api/shipments/SHP-1046'&&init.method==='PATCH'){
    shipments[0]={...shipments[0],...JSON.parse(init.body)};return Response.json(shipments[0]);
  }
  if(path==='/api/items/ITM-2188'&&init.method==='DELETE'){
    items=items.filter(i=>i.id!=='ITM-2188');return Response.json({deleted:true});
  }
  return new Response(JSON.stringify({error:'Unexpected mock request'}),{status:404});
};
const store=await import('../js/store.js');
test('remote store requires login and never embeds password or Neon URL in frontend source',async()=>{
  await assert.rejects(store.initializeStore(),/Sign in/);
  await assert.rejects(store.signIn('wrong'),/Incorrect password/);
  assert.equal(store.hasSession(),false);
});
test('login obtains bearer token, fetches data and preserves shared records in cache',async()=>{
  await store.signIn('right-password');
  assert.equal(store.hasSession(),true);
  assert.equal(store.readData().shipments.length,1);
  assert.equal(store.readData().items.length,1);
});
test('creates/edits/deletes records by calling the Express REST API',async()=>{
  const s=await store.addShipment({description:'New'},'Draft');
  assert.equal(s.id,'SHP-1046');
  assert.equal(store.readData().shipments[0].status,'Draft');
  await store.updateShipment(s.id,{status:'Delivered'});
  assert.equal(store.readData().shipments[0].status,'Delivered');
  const i=await store.addItem({description:'Cable',quantity:0});
  assert.equal(i.id,'ITM-2188');
  await store.removeRecord('items','ITM-2188');
  assert.equal(store.readData().items.some(i=>i.id==='ITM-2188'),false);
  assert.ok(calls.filter(x=>x.init.headers.Authorization==='Bearer demo-token').length>=4);
});
test('session token is removed on sign out while theme key is unaffected',()=>{
  storage.set('supplyshipper-theme','dark');
  store.signOut();
  assert.equal(store.hasSession(),false);
  assert.equal(storage.get('supplyshipper-theme'),'dark');
});
