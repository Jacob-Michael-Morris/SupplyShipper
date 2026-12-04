import type { DataSet, Shipment, Item, ShipmentInput, ItemInput } from '../types';

const SESSION_KEY = 'supplyshipper-demo-session';
const configured = import.meta.env.VITE_API_BASE_URL as string | undefined;
const baseUrl = (configured || (import.meta.env.DEV ? 'http://localhost:4180' : '')).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message: string, public status: number, public fields?: Record<string,string>) {
    super(message);
    this.name = 'ApiError';
  }
}
export function hasSession():boolean {
  try { return Boolean(sessionStorage.getItem(SESSION_KEY)); } catch { return false; }
}
export function signOut():void { try { sessionStorage.removeItem(SESSION_KEY); } catch { /* cookies/storage disabled */ } }
function getToken():string|null { try { return sessionStorage.getItem(SESSION_KEY); } catch { return null; } }
async function request<T>(path:string, {method='GET',body,auth=true}: {method?:string,body?:unknown,auth?:boolean}={}) : Promise<T> {
  if (!baseUrl) throw new ApiError('VITE_API_BASE_URL is missing from the frontend deployment configuration.', 503);
  const headers: Record<string,string> = {Accept:'application/json'};
  if(body !== undefined) headers['Content-Type'] = 'application/json';
  if(auth){
    const token=getToken();
    if(!token)throw new ApiError('Sign in to access shared records.',401);
    headers.Authorization = `Bearer ${token}`;
  }
  let response:Response;
  try { response=await fetch(`${baseUrl}${path}`,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'}); }
  catch { throw new ApiError('Unable to connect to the SupplyShipper API. Check the service URL and status.',503); }
  let data: {error?:string,fields?:Record<string,string>} & T;
  try { data=await response.json(); } catch { data={} as typeof data; }
  if(!response.ok){
    if(response.status===401 && auth) signOut();
    throw new ApiError(data.error || `Request failed (${response.status}).`,response.status,data.fields);
  }
  return data;
}
export async function signIn(password:string):Promise<DataSet> {
  const response = await request<{token:string}>('/api/auth/login',{method:'POST',body:{password},auth:false});
  try {sessionStorage.setItem(SESSION_KEY,response.token);}catch{throw new ApiError('Session storage is required to sign in.',400);}
  try { return await getData(); } catch(e){signOut();throw e;}
}
export const getData=()=>request<DataSet>('/api/data');
export const createShipment=(raw:ShipmentInput,status:'Draft'|'Pending')=>request<Shipment>('/api/shipments',{method:'POST',body:{...raw,status}});
export const editShipment=(id:string,raw:ShipmentInput)=>request<Shipment>(`/api/shipments/${encodeURIComponent(id)}`,{method:'PATCH',body:raw});
export const createItem=(raw:ItemInput)=>request<Item>('/api/items',{method:'POST',body:toItemRequest(raw)});
export const editItem=(id:string,raw:ItemInput)=>request<Item>(`/api/items/${encodeURIComponent(id)}`,{method:'PATCH',body:toItemRequest(raw)});
export const deleteRecord=(kind:'shipments'|'items',id:string)=>request<{deleted:boolean}>(`/api/${kind}/${encodeURIComponent(id)}`,{method:'DELETE'});
export const resetData=()=>request<DataSet>('/api/admin/reset',{method:'POST',body:{confirmation:'RESET SAMPLE DATA'}});
function toItemRequest(raw:ItemInput) {
  const numberOrBlank = (x:string) => x===''?'':Number(x);
  return {...raw,quantity:Number(raw.quantity),weight:numberOrBlank(raw.weight),length:numberOrBlank(raw.length),width:numberOrBlank(raw.width),height:numberOrBlank(raw.height)};
}
