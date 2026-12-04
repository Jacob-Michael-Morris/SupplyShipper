import { readFile } from 'node:fs/promises';
import pg from 'pg';
import sampleData from './sample-data.json' with { type: 'json' };

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 20000, connectionTimeoutMillis: 12000 });
export const database = pool;
const asDate = (s) => s || null;
const numberOrNull = (n) => n === '' || n == null ? null : Number(n);
const str = (v) => String(v ?? '').trim();
const shipmentCols = `id, description, reason, origin, destination, COALESCE(to_char(pickup_date, 'YYYY-MM-DD'),'') AS "pickupDate", COALESCE(to_char(eta, 'YYYY-MM-DD'),'') AS eta, items, pickup_by AS "pickupBy", attachments, status, created_at AS "createdAt", updated_at AS "updatedAt"`;
const itemCols = `id, description, owner, quantity, status, weight, length, width, height, location, notes, created_at AS "createdAt", updated_at AS "updatedAt"`;
function normalizeItem(row) {
  for (const key of ['weight','length','width','height']) row[key] = row[key] == null ? '' : Number(row[key]);
  return row;
}
async function insertShipment(client, input, status = 'Pending', id = null, dates = null) {
  const values = [id, str(input.description), str(input.reason), str(input.origin), str(input.destination), asDate(input.pickupDate), asDate(input.eta), str(input.items), str(input.pickupBy), Array.isArray(input.attachments) ? input.attachments.slice(0,5).map(v=>str(v).slice(0,200)) : [],status, dates?.createdAt || new Date(), dates?.updatedAt || new Date()];
  const q = `INSERT INTO shipments (id, description, reason, origin, destination, pickup_date, eta, items, pickup_by, attachments, status, created_at, updated_at)
   VALUES (COALESCE($1, 'SHP-'||nextval('shipper_number_seq')::text),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING ${shipmentCols}`;
  return (await client.query(q, values)).rows[0];
}
async function insertItem(client, input, id = null, dates = null) {
  const values = [id,str(input.description),str(input.owner),Number(input.quantity),str(input.status||'Available'),numberOrNull(input.weight),numberOrNull(input.length),numberOrNull(input.width),numberOrNull(input.height),str(input.location),str(input.notes),dates?.createdAt||new Date(),dates?.updatedAt||new Date()];
  const q = `INSERT INTO inventory_items (id, description, owner, quantity, status, weight, length, width, height, location, notes, created_at, updated_at)
    VALUES (COALESCE($1,'ITM-'||nextval('item_number_seq')::text),$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING ${itemCols}`;
  return normalizeItem((await client.query(q,values)).rows[0]);
}
export async function getData() {
  const [s,i] = await Promise.all([
    pool.query(`SELECT ${shipmentCols} FROM shipments ORDER BY updated_at DESC, id DESC`),
    pool.query(`SELECT ${itemCols} FROM inventory_items ORDER BY updated_at DESC, id DESC`)
  ]);
  return { version: 2, shipments: s.rows, items: i.rows.map(normalizeItem), allowReset: process.env.ALLOW_RESET === 'true' };
}
export async function createShipment(input,status) { return insertShipment(pool,input,status); }
export async function createItem(input) { return insertItem(pool,input); }
export async function editShipment(id,input,status) {
  const values=[str(input.description),str(input.reason),str(input.origin),str(input.destination),asDate(input.pickupDate),asDate(input.eta),str(input.items),str(input.pickupBy),status,id];
  const q=`UPDATE shipments SET description=$1,reason=$2,origin=$3,destination=$4,pickup_date=$5,eta=$6,items=$7,pickup_by=$8,status=$9,updated_at=now() WHERE id=$10 RETURNING ${shipmentCols}`;
  return (await pool.query(q,values)).rows[0] || null;
}
export async function editItem(id,input) {
  const values=[str(input.description),str(input.owner),Number(input.quantity),str(input.status||'Available'),numberOrNull(input.weight),numberOrNull(input.length),numberOrNull(input.width),numberOrNull(input.height),str(input.location),str(input.notes),id];
  const q=`UPDATE inventory_items SET description=$1,owner=$2,quantity=$3,status=$4,weight=$5,length=$6,width=$7,height=$8,location=$9,notes=$10,updated_at=now() WHERE id=$11 RETURNING ${itemCols}`;
  const row=(await pool.query(q,values)).rows[0];
  return row ? normalizeItem(row) : null;
}
export async function deleteRecord(kind,id) {
  const table = kind === 'shipments' ? 'shipments' : kind === 'items' ? 'inventory_items' : null;
  if (!table) throw new Error('Invalid record type');
  const result=await pool.query(`DELETE FROM ${table} WHERE id=$1`,[id]);
  return result.rowCount > 0;
}
export async function seedData(client = pool, { replace = false } = {}) {
  if(replace) {
    await client.query('DELETE FROM shipments');
    await client.query('DELETE FROM inventory_items');
    await client.query('ALTER SEQUENCE shipper_number_seq RESTART WITH 1046');
    await client.query('ALTER SEQUENCE item_number_seq RESTART WITH 2188');
  }
  for(const shipment of sampleData.shipments) await insertShipment(client,shipment,shipment.status,shipment.id,{createdAt:shipment.createdAt,updatedAt:shipment.updatedAt});
  for(const item of sampleData.items) await insertItem(client,item,item.id,{createdAt:item.createdAt,updatedAt:item.updatedAt});
}
export async function resetSampleData() {
  if(process.env.ALLOW_RESET !== 'true') throw new Error('Sample-data reset is disabled on this deployment.');
  const client=await pool.connect();
  try {await client.query('BEGIN');await seedData(client,{replace:true});await client.query('COMMIT');}
  catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  return getData();
}
export async function initializeDatabase() {
  const client=await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(await readFile(new URL('../sql/001_init.sql', import.meta.url), 'utf8'));
    // Take a transaction advisory lock so concurrent app starts cannot seed twice.
    await client.query('SELECT pg_advisory_xact_lock(670404)');
    const old=await client.query("SELECT value FROM app_metadata WHERE key='initial_seed'");
    if(old.rowCount===0){
      if(process.env.AUTO_SEED !== 'false') await seedData(client);
      await client.query("INSERT INTO app_metadata(key,value) VALUES ('initial_seed','completed')");
    }
    await client.query('COMMIT');
  } catch (error) {await client.query('ROLLBACK');throw error;} finally {client.release();}
}
