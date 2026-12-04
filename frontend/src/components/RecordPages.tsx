import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import type { Shipment, Item, DataSet, RecordModal, ShipmentInput, ItemInput } from '../types';
import { dateLabel, mostRecent, shipmentMatches, itemMatches, itemStatus, SHIPPING_STATUSES } from '../lib/logic.js';
import { Badge, DataTable, Field } from './Fields';
import { ShipmentEditor, ItemEditor } from './Forms';

const PER_PAGE=7;
function ShipmentRows({records,onOpen,action='edit',includeLastUpdated=false}:{records:Shipment[];onOpen:(id:string,mode:'view'|'edit')=>void;action?:'view'|'edit';includeLastUpdated?:boolean}) {
  return <>{records.map(s=><tr key={s.id}>
    <td><span className="id-cell">{s.id}</span></td><td>{s.description||'Untitled draft'}</td>
    <td className="secondary">{s.origin||'—'} → {s.destination||'—'}</td>
    <td><Badge status={s.status}/></td><td className="secondary">{dateLabel(s.eta)}</td>
    {includeLastUpdated&&<td className="secondary">{dateLabel(s.updatedAt)}</td>}
    <td><button type="button" className="action-link" onClick={()=>onOpen(s.id,action)}>{action==='edit'?'Edit':'View'}</button></td>
  </tr>)}</>;
}
function ItemRows({records,onOpen,action='edit'}:{records:Item[];onOpen:(id:string,mode:'view'|'edit')=>void;action?:'view'|'edit'}) {
  return <>{records.map(i=><tr key={i.id}>
    <td><span className="id-cell">{i.id}</span></td><td>{i.description}</td><td className="secondary">{i.location}</td>
    <td>{Number(i.quantity).toLocaleString('en-US')}</td><td><Badge status={itemStatus(i)}/></td>
    <td><button className="action-link" type="button" onClick={()=>onOpen(i.id,action)}>{action==='edit'?'Edit':'View'}</button></td>
  </tr>)}</>;
}
function Pagination({page,pages,total,onChange}:{page:number;pages:number;total:number;onChange:(p:number)=>void}) {
  if(pages<=1)return null;
  return <div className="pagination"><span>Page {page} of {pages} · {total} records</span><div className="pagination-buttons">
    <button type="button" className="btn btn-secondary btn-sm" disabled={page===1} onClick={()=>onChange(page-1)}>Previous</button>
    <button type="button" className="btn btn-secondary btn-sm" disabled={page===pages} onClick={()=>onChange(page+1)}>Next</button>
  </div></div>;
}
export function MyRecords({data,kind,onOpen}:{data:DataSet,kind:'shipment'|'item',onOpen:(modal:RecordModal)=>void}) {
  const [page,setPage]=useState(1);
  const isShip=kind==='shipment';
  const records=mostRecent(isShip?data.shipments:data.items);
  const pages=Math.max(1,Math.ceil(records.length/PER_PAGE));
  const current=Math.min(page,pages);
  const slice=records.slice((current-1)*PER_PAGE,current*PER_PAGE);
  return <>
    <section className="panel toolbar" aria-label={isShip?'Shipper actions':'Inventory actions'}>
      <h2 className="toolbar-title">{isShip?'All shippers':'Stored inventory'} <span className="toolbar-count">{records.length} {isShip?'records':'items'}</span></h2>
      <Link className="btn btn-primary" to={isShip?'/shippers/new':'/items/new'}>+ Create {isShip?'shipper':'item'}</Link>
    </section>
    <section className="panel"><div className="panel-heading"><div>
      <h2 className="panel-title">{isShip?'Shipment records':'Inventory records'}</h2>
      <p className="panel-description">{isShip?'Review and edit shipment details, status, and delivery estimates.':'Update quantities, statuses, and storage locations.'}</p>
    </div></div>
    {isShip?<DataTable headings={['Shipper #','Description','Origin → Destination','Status','Est. delivery','Last updated','Actions']} empty={slice.length===0} emptyMessage="You have no shipment records yet.">
      <ShipmentRows records={slice as Shipment[]} includeLastUpdated onOpen={(id,mode)=>onOpen({kind:'shipment',id,mode})}/>
    </DataTable>:<DataTable headings={['Item #','Description','Storage location','Quantity','Status','Actions']} empty={slice.length===0} emptyMessage="You have no stored items yet.">
      <ItemRows records={slice as Item[]} onOpen={(id,mode)=>onOpen({kind:'item',id,mode})}/>
    </DataTable>}
    <Pagination page={current} pages={pages} total={records.length} onChange={setPage}/>
    </section>
  </>;
}

export function FindRecords({data,kind,onOpen}:{data:DataSet,kind:'shipment'|'item',onOpen:(modal:RecordModal)=>void}) {
  const isShip=kind==='shipment';
  const location=useLocation();
  const navigate=useNavigate();
  const initialStatus=new URLSearchParams(location.search).get('status')||'all';
  const [draft,setDraft]=useState<Record<string,string>>({query:'',status:isShip&&SHIPPING_STATUSES.includes(initialStatus)?initialStatus:'all',origin:'',destination:'',pickupDate:'',location:'',owner:''});
  const [filters,setFilters]=useState<Record<string,string>>({...draft});
  const update=(name:string,value:string)=>setDraft(f=>({...f,[name]:value}));
  const clear=()=>{
    const empty={query:'',status:'all',origin:'',destination:'',pickupDate:'',location:'',owner:''};
    setDraft(empty);setFilters(empty);
    if(location.search)navigate(location.pathname,{replace:true});
  };
  const shipmentRecords=isShip?mostRecent(data.shipments.filter(s=>shipmentMatches(s,filters))):[];
  const itemRecords=!isShip?mostRecent(data.items.filter(i=>itemMatches(i,filters))):[];
  const count=isShip?shipmentRecords.length:itemRecords.length;
  return <>
    <section className="panel">
      <h2 className="panel-title">{isShip?'Search shippers':'Search stored items'}</h2>
      <p className="panel-description">{isShip?'Use one or more filters to narrow the results.':'Find a specific item by description, owner, storage location, or status.'}</p>
      <form className="search-form" noValidate onSubmit={e=>{e.preventDefault();setFilters({...draft});}}>
        <div className="filters" style={{marginTop:18}}>
          <Field name="query" label={isShip?'Shipper ID or description':'Item ID or description'} placeholder={isShip?'e.g. SHP-1045 or laptop':'e.g. ITM-2044 or monitor'} value={draft.query} onChange={update}/>
          {isShip?<>
            <Field name="status" label="Shipment status" value={draft.status} onChange={update} options={['all',...SHIPPING_STATUSES].map(s=>[s,s==='all'?'All statuses':s] as [string,string])}/>
            <Field name="origin" label="Origin" value={draft.origin} onChange={update} placeholder="Any origin"/>
            <Field name="destination" label="Destination" value={draft.destination} onChange={update} placeholder="Any destination"/>
            <Field name="pickupDate" label="Pickup date" type="date" value={draft.pickupDate} onChange={update}/>
          </>:<>
            <Field name="location" label="Storage location" value={draft.location} onChange={update} placeholder="Any location"/>
            <Field name="status" label="Item status" value={draft.status} onChange={update} options={['all','Available','Low stock','Out of stock','Review','Reserved'].map(s=>[s,s==='all'?'All statuses':s] as [string,string])}/>
            <Field name="owner" label="Owner / department" value={draft.owner} onChange={update} placeholder="Any owner"/>
          </>}
        </div>
        <div className="filter-actions"><button type="submit" className="btn btn-primary">Search</button><button type="button" className="btn btn-secondary" onClick={clear}>Clear filters</button></div>
      </form>
    </section>
    <section className="panel" style={{marginTop:22}}>
      <div className="panel-heading"><h2 className="panel-title">Results</h2><span className="panel-description">{count} matching {count===1?'record':'records'}</span></div>
      {isShip?<DataTable headings={['Shipper #','Description','Origin → Destination','Status','Est. delivery','Actions']} empty={shipmentRecords.length===0} emptyMessage="Try clearing or adjusting your search filters.">
        <ShipmentRows records={shipmentRecords} action="view" onOpen={(id,mode)=>onOpen({kind:'shipment',id,mode})}/>
      </DataTable>:<DataTable headings={['Item #','Description','Storage location','Quantity','Status','Actions']} empty={itemRecords.length===0} emptyMessage="Try clearing or adjusting your search filters.">
        <ItemRows records={itemRecords} action="view" onOpen={(id,mode)=>onOpen({kind:'item',id,mode})}/>
      </DataTable>}
    </section>
  </>;
}

function DetailList({fields}:{fields:Array<[string,ReactNode]>}) {
  return <dl className="details-list">{fields.map(([k,v])=><div key={k} style={{display:'contents'}}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>;
}
interface ModalProps {
  modal:RecordModal;
  data:DataSet;
  onClose:()=>void;
  onEdit:(modal:RecordModal)=>void;
  onSaveShipment:(id:string,raw:ShipmentInput)=>Promise<void>;
  onSaveItem:(id:string,raw:ItemInput)=>Promise<void>;
  onDelete:(kind:'shipments'|'items',id:string)=>Promise<void>;
  onNotice:(message:string,isError?:boolean)=>void;
}
export function RecordDialog({modal,data,onClose,onEdit,onSaveShipment,onSaveItem,onDelete,onNotice}:ModalProps) {
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const node=ref.current;
    if(node&&!node.open)node.showModal();
    return()=>{if(node?.open)node.close();};
  },[modal.id,modal.mode]);
  const isShip=modal.kind==='shipment';
  const record=isShip?data.shipments.find(x=>x.id===modal.id):data.items.find(x=>x.id===modal.id);
  const shipment=isShip?record as Shipment|undefined:undefined;
  const item=!isShip?record as Item|undefined:undefined;
  const fields:Array<[string,ReactNode]>=shipment?[
    ['Description',shipment.description||'Untitled draft'],['Status',shipment.status],['Origin',shipment.origin||'Not entered'],['Destination',shipment.destination||'Not entered'],
    ['Reason',shipment.reason||'Not specified'],['Pickup',dateLabel(shipment.pickupDate)],['Est. delivery',dateLabel(shipment.eta)],
    ['Items',shipment.items||'Not specified'],['Pickup instructions',shipment.pickupBy||'None'],
    ['Attachments (filenames only)',(shipment.attachments||[]).join(', ')||'None'],['Last modified',new Date(shipment.updatedAt).toLocaleString('en-US')]
  ]:item?[
    ['Description',item.description],['Owner',item.owner],['Quantity',String(item.quantity)],['Status',itemStatus(item)],['Storage location',item.location],
    ['Weight (lb)',item.weight===''?'Not provided':String(item.weight)],
    ['Dimensions (in)',item.length!==''&&item.width!==''&&item.height!==''?`${item.length} × ${item.width} × ${item.height}`:'Not provided'],
    ['Handling requirements',item.notes||'None'],['Last modified',new Date(item.updatedAt).toLocaleString('en-US')]
  ]:[];
  async function remove(){
    if(!window.confirm(`Permanently delete ${modal.id} from the shared database?`))return;
    try{await onDelete(isShip?'shipments':'items',modal.id);onClose();onNotice(`${modal.id} deleted.`);}
    catch(e){onNotice(e instanceof Error?e.message:'Delete failed.',true);}
  }
  return <dialog ref={ref} className="record-dialog" aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===ref.current)onClose();}}>
    <div className="dialog-top"><div>
      <h2 id="dialog-title">{modal.mode==='edit'?`Edit ${modal.id}`:modal.id}</h2>
      <p>{modal.mode==='edit'?isShip?'Update shipment information and status.':'Update item details, quantity, and location.':isShip?'Shipper details':'Stored item details'}</p>
    </div><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}>×</button></div>
    {!record?<p>This record no longer exists.</p>:modal.mode==='view'?<>
      <DetailList fields={fields}/>
      <div className="dialog-footer"><button type="button" className="btn btn-secondary" onClick={onClose}>Close</button>
        <button type="button" className="btn btn-primary" onClick={()=>onEdit({...modal,mode:'edit'})}>Edit {isShip?'shipper':'item'}</button>
      </div>
    </>:shipment?<ShipmentEditor initial={shipment} onNotice={onNotice} onCancel={onClose} onDelete={remove} onSave={async raw=>{
      await onSaveShipment(shipment.id,raw);onClose();onNotice(`${shipment.id} updated successfully.`);
    }}/>:item?<ItemEditor initial={item} onNotice={onNotice} onCancel={onClose} onDelete={remove} onSave={async raw=>{
      await onSaveItem(item.id,raw);onClose();onNotice(`${item.id} updated successfully.`);
    }}/>:null}
  </dialog>;
}
