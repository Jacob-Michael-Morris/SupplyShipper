/** Browser-only QA mock. NO database or production auth; never deploy as a real API. */
import {createServer} from 'node:http';
import seed from '../backend/src/sample-data.json' with {type:'json'};
let shipments=structuredClone(seed.shipments),items=structuredClone(seed.items);
let ns=1046,ni=2188;
const respond=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Access-Control-Allow-Origin':'http://localhost:4173','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(req.method==='OPTIONS')return respond(res,204,{});
  let raw='';for await(const chunk of req){raw+=chunk;}let body={};try{body=JSON.parse(raw||'{}')}catch{}
  const path=url.pathname;
  if(path==='/api/auth/login')return body.password==='demopassword12!'?respond(res,200,{token:'mock-session',expiresIn:28800}):respond(res,401,{error:'Incorrect workspace access password.'});
  if(req.headers.authorization!=='Bearer mock-session')return respond(res,401,{error:'Not signed in.'});
  if(path==='/api/data'&&req.method==='GET')return respond(res,200,{version:2,shipments,items,allowReset:true});
  if(path==='/api/shipments'&&req.method==='POST'){
    const r={...body,id:'SHP-'+ns++,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};shipments.unshift(r);return respond(res,201,r);
  }
  if(path==='/api/items'&&req.method==='POST'){
    const r={...body,id:'ITM-'+ni++,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};items.unshift(r);return respond(res,201,r);
  }
  const m=/^\/api\/(shipments|items)\/([A-Z]+-\d+)$/.exec(path);
  if(m){const arr=m[1]==='shipments'?shipments:items,idx=arr.findIndex(x=>x.id===m[2]);if(idx<0)return respond(res,404,{error:'Not found'});
    if(req.method==='PATCH'){arr[idx]={...arr[idx],...body,updatedAt:new Date().toISOString()};return respond(res,200,arr[idx]);}
    if(req.method==='DELETE'){arr.splice(idx,1);return respond(res,200,{deleted:true});}
  }
  if(path==='/api/admin/reset'&&req.method==='POST'){shipments=structuredClone(seed.shipments);items=structuredClone(seed.items);return respond(res,200,{version:2,shipments,items,allowReset:true});}
  respond(res,404,{error:'Not found'});
}).listen(4180,'127.0.0.1',()=>console.log('QA-only mock API on http://localhost:4180'));
