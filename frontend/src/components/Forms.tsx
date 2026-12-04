import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Shipment, Item, ShipmentInput, ItemInput, Errors } from '../types';
import { SHIPPING_STATUSES, ITEM_STATUSES, validateItem, validateShipment, dateLabel } from '../lib/logic.js';
import { Field, SummaryRow } from './Fields';

const shipmentDefaults:ShipmentInput={description:'',reason:'',origin:'',destination:'',pickupDate:'',eta:'',items:'',pickupBy:'',attachments:[],status:'Pending'};
const itemDefaults:ItemInput={description:'',owner:'',quantity:'',status:'Available',weight:'',length:'',width:'',height:'',location:'',notes:''};
const reasons=['Restocking','Replacement','Return','Stock transfer','Business transfer','Warehouse supply','Equipment relocation','Regular shipment','Other'];
function inputValue(value:unknown):string{return value==null?'':String(value);}
function fromItem(item?:Item):ItemInput {return item?{
  description:item.description,owner:item.owner,quantity:inputValue(item.quantity),status:item.status,
  weight:inputValue(item.weight),length:inputValue(item.length),width:inputValue(item.width),height:inputValue(item.height),location:item.location,notes:item.notes
}: {...itemDefaults};}

interface ShipmentProps {
  initial?:Shipment;
  onSave:(raw:ShipmentInput,status:'Draft'|'Pending')=>Promise<void>;
  onDelete?:()=>Promise<void>;
  onCancel?:()=>void;
  onNotice:(message:string,isError?:boolean)=>void;
}
export function ShipmentEditor({initial,onSave,onDelete,onCancel,onNotice}:ShipmentProps){
  const editable=Boolean(initial);
  const [data,setData]=useState<ShipmentInput>(initial?{
    description:initial.description,reason:initial.reason,origin:initial.origin,destination:initial.destination,
    pickupDate:initial.pickupDate||'',eta:initial.eta||'',items:initial.items,pickupBy:initial.pickupBy,
    attachments:initial.attachments||[],status:initial.status
  }:{...shipmentDefaults});
  const [errors,setErrors]=useState<Errors>({});
  const [pending,setPending]=useState(false);
  const update=(name:string,value:string)=>{setData(d=>({...d,[name]:value}));setErrors(e=>({...e,[name]:''}));};
  async function submit(draft:boolean){
    const next={...data,status:editable?data.status:draft?'Draft':'Pending'};
    const messages:Errors={...validateShipment(next,{draft:next.status==='Draft'})};
    if(Object.keys(messages).length){setErrors(messages);onNotice('Please review the highlighted fields.',true);return;}
    setErrors({});setPending(true);
    try{await onSave(next, next.status==='Draft'?'Draft':'Pending');}
    catch(e){onNotice(e instanceof Error?e.message:'Unable to save shipper.',true);}
    finally{setPending(false);}
  }
  const fields=<div className={`grid ${editable?'edit-grid':'form-grid'}`}>
    <Field name="description" label="Description" value={data.description} onChange={update} required errors={errors} placeholder="e.g. Office equipment"/>
    <Field name="reason" label="Reason for shipment" value={data.reason} onChange={update} errors={errors} options={ [['','Select a reason'], ...reasons.map(v=>[v,v] as [string,string])] }/>
    <Field name="origin" label="Origin" value={data.origin} onChange={update} required errors={errors} placeholder="e.g. Albuquerque, NM"/>
    <Field name="destination" label="Destination" value={data.destination} onChange={update} required errors={errors} placeholder="Recipient or delivery address"/>
    <Field name="pickupDate" label="Pickup date" value={data.pickupDate} onChange={update} type="date" errors={errors}/>
    <Field name="eta" label="Estimated delivery" value={data.eta} onChange={update} type="date" errors={errors}/>
    <Field name="items" label="Items in shipment" value={data.items} onChange={update} errors={errors} placeholder="e.g. ITM-2044, ITM-2040" help="Enter item IDs or descriptions, separated by commas."/>
    <Field name="pickupBy" label="Pickup instructions" value={data.pickupBy} onChange={update} errors={errors} placeholder="Optional pickup details"/>
    {editable?<Field name="status" label="Current status" value={data.status||'Pending'} onChange={update} errors={errors} options={[...SHIPPING_STATUSES]}/>:
      <div className="field"><label htmlFor="attachments">Attachments (optional)</label>
        <input id="attachments" name="attachments" type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.txt" onChange={e=>setData(d=>({...d,attachments:(Array.from(e.currentTarget.files||[]) as File[]).slice(0,5).map((f:File)=>f.name)}))} aria-describedby="files-help"/>
        <span className="helper" id="files-help">File names are recorded only; files are not uploaded in this demo.</span>
      </div>}
  </div>;
  const form=<form noValidate onSubmit={(e:FormEvent)=>{e.preventDefault();void submit(false);}}>
    {fields}
    <div className={editable?'dialog-footer':'form-footer'}>
      {editable?<>
        {onDelete&&<button type="button" className="btn btn-danger" disabled={pending} onClick={()=>void onDelete()}>Delete</button>}
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending?'Saving…':'Save changes'}</button>
      </>:<>
        <button type="button" className="btn btn-secondary" disabled={pending} onClick={()=>void submit(true)}>Save draft</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending?'Saving…':'Create shipper'}</button>
      </>}
    </div>
  </form>;
  if(editable)return form;
  return <div className="form-layout">
    <section className="panel form-panel"><h2 className="form-title">Shipment details</h2><p className="form-subtitle">Fields marked * are required to create a shipper.</p>{form}</section>
    <aside className="form-side">
      <section className="panel"><h2 className="panel-title">Shipper summary</h2><dl className="summary-list">
        <SummaryRow label="Description" value={data.description||'Not entered'}/>
        <SummaryRow label="Pickup" value={data.pickupDate?dateLabel(data.pickupDate):'Not scheduled'}/>
        <SummaryRow label="Items" value={data.items||'None added'}/>
      </dl></section>
      <section className="panel info-card"><h3>Shipping checklist</h3><p>Add a clear description, origin, and destination. Attachments and pickup dates are optional. Your changes are saved to the shared database.</p></section>
    </aside>
  </div>;
}

interface ItemProps {
  initial?:Item;
  onSave:(raw:ItemInput)=>Promise<void>;
  onDelete?:()=>Promise<void>;
  onCancel?:()=>void;
  onNotice:(message:string,isError?:boolean)=>void;
}
export function ItemEditor({initial,onSave,onDelete,onCancel,onNotice}:ItemProps){
  const editable=Boolean(initial);
  const [data,setData]=useState<ItemInput>(()=>fromItem(initial));
  const [errors,setErrors]=useState<Errors>({});
  const [pending,setPending]=useState(false);
  const update=(name:string,value:string)=>{setData(d=>({...d,[name]:value}));setErrors(e=>({...e,[name]:''}));};
  async function submit(){
    const messages:Errors={...validateItem(data)};
    if(Object.keys(messages).length){setErrors(messages);onNotice('Please review the highlighted fields.',true);return;}
    setErrors({});setPending(true);
    try{await onSave(data);}catch(e){onNotice(e instanceof Error?e.message:'Unable to save item.',true);}finally{setPending(false);}
  }
  const form=<form noValidate onSubmit={e=>{e.preventDefault();void submit();}}>
    <div className={`grid ${editable?'edit-grid':'form-grid'}`}>
      <Field name="description" label="Item description" required value={data.description} onChange={update} errors={errors} placeholder="e.g. Monitor stand"/>
      <Field name="owner" label="Owner or department" required value={data.owner} onChange={update} errors={errors} placeholder="Person or department"/>
      <Field name="quantity" label="Quantity" type="number" required value={data.quantity} onChange={update} errors={errors} min="0" step="1" placeholder="0"/>
      <Field name="status" label="Item status" value={data.status} onChange={update} errors={errors} options={[...ITEM_STATUSES]}/>
      <Field name="weight" label="Weight (lb)" type="number" value={data.weight} onChange={update} errors={errors} min="0" step="0.01" placeholder="Optional"/>
      <Field name="location" label="Storage location" required value={data.location} onChange={update} errors={errors} placeholder="Warehouse A / A-04"/>
      <Field name="length" label="Length (in)" type="number" value={data.length} onChange={update} errors={errors} min="0.01" step="0.01" placeholder="Optional"/>
      <Field name="width" label="Width (in)" type="number" value={data.width} onChange={update} errors={errors} min="0.01" step="0.01" placeholder="Optional"/>
      <Field name="height" label="Height (in)" type="number" value={data.height} onChange={update} errors={errors} min="0.01" step="0.01" placeholder="Optional"/>
      <Field name="notes" label="Handling and storage requirements" value={data.notes} onChange={update} errors={errors} area placeholder="Fragile, stacking limit, temperature, etc."/>
    </div>
    <div className={editable?'dialog-footer':'form-footer'}>
      {editable?<>
        {onDelete&&<button type="button" className="btn btn-danger" disabled={pending} onClick={()=>void onDelete()}>Delete</button>}
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending?'Saving…':'Save changes'}</button>
      </>:<>
        <button className="btn btn-secondary" type="button" disabled={pending} onClick={()=>{setData({...itemDefaults});setErrors({});}}>Clear form</button>
        <button className="btn btn-primary" type="submit" disabled={pending}>{pending?'Saving…':'Create item'}</button>
      </>}
    </div>
  </form>;
  if(editable)return form;
  return <div className="form-layout">
    <section className="panel form-panel"><h2 className="form-title">Item details</h2><p className="form-subtitle">Register an item and its storage requirements. Fields marked * are required.</p>{form}</section>
    <aside className="form-side">
      <section className="panel"><h2 className="panel-title">Storage summary</h2><dl className="summary-list">
        <SummaryRow label="Item status" value={data.status}/>
        <SummaryRow label="Quantity" value={data.quantity||'Not entered'}/>
        <SummaryRow label="Location" value={data.location||'Not selected'}/>
      </dl></section>
      <section className="panel info-card"><h3>Storage checklist</h3><p>Check the item quantity, storage location, and any handling precautions before adding an item to active inventory. Low stock is flagged automatically when quantity is six or less.</p></section>
    </aside>
  </div>;
}

// Small wrappers keep route navigation inside React Router rather than full document reloads.
export function CreateShipper({onSave,onNotice}:{onSave:(raw:ShipmentInput,status:'Draft'|'Pending')=>Promise<string>;onNotice:(m:string,e?:boolean)=>void}) {
  const navigate=useNavigate();
  return <ShipmentEditor onNotice={onNotice} onSave={async(raw,status)=>{
    const id=await onSave(raw,status);navigate('/shippers');onNotice(`${id} ${status==='Draft'?'saved as a draft':'created successfully'}.`);
  }}/>;
}
export function CreateItem({onSave,onNotice}:{onSave:(raw:ItemInput)=>Promise<string>;onNotice:(m:string,e?:boolean)=>void}) {
  const navigate=useNavigate();
  return <ItemEditor onNotice={onNotice} onSave={async(raw)=>{
    const id=await onSave(raw);navigate('/items');onNotice(`${id} created successfully.`);
  }}/>;
}
