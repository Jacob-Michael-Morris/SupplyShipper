/** Remote data store: records live in Neon PostgreSQL through the Express API.
 * Theme preference(light or dark) is separately stored by theme.js in browser localStorage.
 */
const SESSION_KEY='supplyshipper-demo-session';
const endpoint=(window.SupplyShipperConfig?.apiBaseUrl ?? 'http://localhost:4180').replace(/\/$/,'');
let cache={version:2,shipments:[],items:[],allowReset:false};
export function hasSession(){try{return Boolean(sessionStorage.getItem(SESSION_KEY));}catch{return false;}}
export function signOut(){try{sessionStorage.removeItem(SESSION_KEY);}catch{}cache={version:2,shipments:[],items:[],allowReset:false};}
function token(){try{return sessionStorage.getItem(SESSION_KEY);}catch{return null;}}
async function request(path,{method='GET',body,authenticate=true}={}) {
  const headers={Accept:'application/json'};
  if(body!==undefined)headers['Content-Type']='application/json';
  if(authenticate){const t=token();if(!t){const error=new Error('Sign in with your workspace password to access shared records.');error.status=401;throw error;}headers.Authorization=`Bearer ${t}`;}
  let response;
  try{response=await fetch(`${endpoint}${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});}
  catch{throw new Error('Cannot reach the SupplyShipper API. Check that the backend is running and the API URL is configured.');}
  let data={};
  try{data=await response.json();}catch{}
  if(!response.ok){
    const error=new Error(data.error||`Request failed (${response.status})`);
    error.status=response.status;error.fields=data.fields;
    if(response.status===401&&authenticate)signOut();
    throw error;
  }
  return data;
}
export function readData(){return cache;}
export async function initializeStore(){cache=await request('/api/data');return cache;}
export async function signIn(password){
  const {token:issued}=await request('/api/auth/login',{method:'POST',body:{password},authenticate:false});
  try{sessionStorage.setItem(SESSION_KEY,issued);}catch{throw new Error('Session storage must be enabled to sign in.');}
  try{return await initializeStore();}catch(error){signOut();throw error;}
}
export async function resetData(){
  cache=await request('/api/admin/reset',{method:'POST',body:{confirmation:'RESET SAMPLE DATA'}});
  return cache;
}
export async function addShipment(raw,status='Pending'){
  const record=await request('/api/shipments',{method:'POST',body:{...raw,status}});
  cache.shipments.unshift(record);return record;
}
export async function updateShipment(id,fields){
  const record=await request(`/api/shipments/${encodeURIComponent(id)}`,{method:'PATCH',body:fields});
  const i=cache.shipments.findIndex(x=>x.id===id);if(i>=0)cache.shipments[i]=record;return record;
}
export async function addItem(raw){
  const record=await request('/api/items',{method:'POST',body:raw});
  cache.items.unshift(record);return record;
}
export async function updateItem(id,fields){
  const record=await request(`/api/items/${encodeURIComponent(id)}`,{method:'PATCH',body:fields});
  const i=cache.items.findIndex(x=>x.id===id);if(i>=0)cache.items[i]=record;return record;
}
export async function removeRecord(kind,id){
  if(!['shipments','items'].includes(kind))throw new Error('Invalid record type.');
  await request(`/api/${kind}/${encodeURIComponent(id)}`,{method:'DELETE'});
  cache[kind]=cache[kind].filter(x=>x.id!==id);
}
