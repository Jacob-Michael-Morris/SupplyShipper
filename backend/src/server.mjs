import express from 'express';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import { existsSync } from 'node:fs';
import { database, initializeDatabase, getData, createShipment, createItem, editShipment, editItem, deleteRecord, resetSampleData } from './db.mjs';
import { checkToken, makeToken, passwordMatches, TOKEN_TTL_SECONDS } from './auth.mjs';
import { validateShipment, validateItem } from './logic.mjs';

const PORT = Number(process.env.PORT || 4180);
const originAllow = (process.env.FRONTEND_ORIGIN || 'http://localhost:4173').split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean);
const secret = process.env.JWT_SECRET;
const password = process.env.ADMIN_PASSWORD;
if(!process.env.DATABASE_URL) throw Error('DATABASE_URL is required. Set it to your Neon PostgreSQL connection URL.');
if(!password || password.length < 12) throw Error('ADMIN_PASSWORD must be set to at least 12 characters.');
if(!secret || secret.length < 32) throw Error('JWT_SECRET must be set to at least 32 characters.');
const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use((req,res,next) => {
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cache-Control',req.path.startsWith('/api/')?'no-store':'no-cache');
  const origin=req.headers.origin;
  if(origin) {
    if(!originAllow.includes(origin)) return res.status(403).json({error:'Origin not allowed'});
    res.setHeader('Access-Control-Allow-Origin',origin);
    res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods','GET, POST, PATCH, DELETE, OPTIONS');
    res.setHeader('Vary','Origin');
  }
  if(req.method==='OPTIONS') return res.sendStatus(204);
  next();
});
app.use(express.json({limit:'64kb'}));
// Rate-limit shared demo password guesses in a running process; no account credentials are stored in browser source.
const attempts=new Map();
app.post('/api/auth/login', (req,res) => {
  const key=req.ip||'unknown', now=Date.now();
  const current=(attempts.get(key)||[]).filter(time=>time>now-15*60*1000);
  if(current.length>=8) return res.status(429).json({error:'Too many login attempts. Try again later.'});
  if(!passwordMatches(req.body?.password,password)) {
    current.push(now);attempts.set(key,current);
    return res.status(401).json({error:'Incorrect workspace access password.'});
  }
  attempts.delete(key);
  return res.json({token:makeToken(secret),expiresIn:TOKEN_TTL_SECONDS});
});
function requireAuth(req,res,next) {
  const match=/^Bearer (.+)$/.exec(req.headers.authorization||'');
  if(!match||!checkToken(match[1],secret)) return res.status(401).json({error:'Session expired or invalid. Please sign in again.'});
  next();
}
app.get('/api/health', async(_req,res) => {
  try {await database.query('SELECT 1');res.json({status:'ok'});}
  catch {res.status(503).json({status:'unavailable'});}
});
app.get('/api/auth/me',requireAuth,(_req,res)=>res.json({authenticated:true}));
app.use('/api',requireAuth);
app.get('/api/data',async(req,res)=>res.json(await getData()));
app.post('/api/shipments',async(req,res)=>{
  const raw=req.body||{};const status=raw.status==='Draft'?'Draft':'Pending';
  const errors=validateShipment(raw,{draft:status==='Draft'});
  if(Object.keys(errors).length) return res.status(422).json({error:'Shipment validation failed',fields:errors});
  res.status(201).json(await createShipment(raw,status));
});
app.patch('/api/shipments/:id',async(req,res)=>{
  const raw=req.body||{};const status=raw.status;
  const errors=validateShipment(raw,{draft:status==='Draft'});
  if(Object.keys(errors).length) return res.status(422).json({error:'Shipment validation failed',fields:errors});
  if(!status) return res.status(422).json({error:'Status is required.'});
  const record=await editShipment(req.params.id,raw,status);
  if(!record) return res.status(404).json({error:'Shipper not found.'});
  res.json(record);
});
app.post('/api/items',async(req,res)=>{
  const raw=req.body||{};const errors=validateItem(raw);
  if(Object.keys(errors).length) return res.status(422).json({error:'Item validation failed',fields:errors});
  res.status(201).json(await createItem(raw));
});
app.patch('/api/items/:id',async(req,res)=>{
  const raw=req.body||{};const errors=validateItem(raw);
  if(Object.keys(errors).length) return res.status(422).json({error:'Item validation failed',fields:errors});
  const record=await editItem(req.params.id,raw);
  if(!record) return res.status(404).json({error:'Item not found.'});
  res.json(record);
});
app.delete('/api/:kind/:id',async(req,res)=>{
  const {kind,id}=req.params;
  if(!['shipments','items'].includes(kind)) return res.sendStatus(404);
  if(!(await deleteRecord(kind,id)))return res.status(404).json({error:'Record not found.'});
  res.json({deleted:true});
});
app.post('/api/admin/reset',async(req,res)=>{
  if(process.env.ALLOW_RESET!=='true')return res.status(403).json({error:'Reset is disabled on the deployed website.'});
  if(req.body?.confirmation!=='RESET SAMPLE DATA')return res.status(422).json({error:'Confirmation required.'});
  res.json(await resetSampleData());
});
app.use('/api',(_req,res)=>res.status(404).json({error:'API route not found.'}));
// Optional single-service mode: when frontend/dist exists, serve it at the same Render URL as the API.
const staticDir=join(dirname(fileURLToPath(import.meta.url)),'../../frontend/dist');
if(existsSync(staticDir)){
  app.use(express.static(staticDir,{index:'index.html',fallthrough:true}));
  app.get('/',(_req,res)=>res.sendFile(join(staticDir,'index.html')));
}
app.use((error,_req,res,_next)=>{
  console.error('SupplyShipper server error:',error.message);
  if(error.type==='entity.too.large')return res.status(413).json({error:'Request too large.'});
  if(error instanceof SyntaxError&&'body' in error)return res.status(400).json({error:'Malformed JSON.'});
  if(error.code==='23505')return res.status(409).json({error:'A record with this identifier already exists.'});
  if(error.code==='23514'||error.code==='22001'||error.code==='22007'||error.code==='22P02')return res.status(422).json({error:'Record does not satisfy database validation rules.'});
  res.status(500).json({error:'Unable to complete the request. Try again.'});
});

await initializeDatabase();
app.listen(PORT,'0.0.0.0',()=>console.log(`SupplyShipper API listening on port ${PORT}`));
