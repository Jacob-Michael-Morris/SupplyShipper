import { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import type { DataSet, ItemInput, RecordModal, ShipmentInput } from './types';
import * as api from './api/client';
import { Layout, Login, Toast } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { CreateItem, CreateShipper } from './components/Forms';
import { FindRecords, MyRecords, RecordDialog } from './components/RecordPages';

export function App() {
  const [data,setData]=useState<DataSet|null>(null);
  const [status,setStatus]=useState<'loading'|'login'|'ready'>('loading');
  const [authError,setAuthError]=useState('');
  const [busy,setBusy]=useState(false);
  const [modal,setModal]=useState<RecordModal|null>(null);
  const [notice,setNotice]=useState({message:'',isError:false});
  const notify=useCallback((message:string,isError=false)=>setNotice({message,isError}),[]);
  const clearNotice=useCallback(()=>setNotice({message:'',isError:false}),[]);
  useEffect(()=>{
    let active=true;
    if(!api.hasSession()) {setStatus('login');return;}
    api.getData().then(next=>{if(active){setData(next);setStatus('ready');}}).catch(e=>{
      if(active){setAuthError(e instanceof Error?e.message:'Unable to load records.');setStatus('login');}
    });
    return()=>{active=false;};
  },[]);
  async function signIn(password:string){
    setBusy(true);setAuthError('');
    try{const loaded=await api.signIn(password);setData(loaded);setStatus('ready');notify('Welcome to SupplyShipper.');}
    catch(e){setAuthError(e instanceof Error?e.message:'Unable to sign in.');}
    finally{setBusy(false);}
  }
  function signOut(){api.signOut();setData(null);setModal(null);setStatus('login');notify('Signed out.');}
  async function reload(){
    try{const latest=await api.getData();setData(latest);}
    catch(e){if(e instanceof api.ApiError&&e.status===401)signOut();throw e;}
  }
  async function createShipment(raw:ShipmentInput,shipStatus:'Draft'|'Pending'){
    const result=await api.createShipment(raw,shipStatus);
    await reload();return result.id;
  }
  async function saveShipment(id:string,raw:ShipmentInput){await api.editShipment(id,raw);await reload();}
  async function createItem(raw:ItemInput){const result=await api.createItem(raw);await reload();return result.id;}
  async function saveItem(id:string,raw:ItemInput){await api.editItem(id,raw);await reload();}
  async function removeRecord(kind:'shipments'|'items',id:string){await api.deleteRecord(kind,id);await reload();}
  async function reset(){
    if(!window.confirm('Reset shared database records to original sample shipments and items? This affects all users.'))return;
    try{const updated=await api.resetData();setData(updated);notify('Shared sample records restored.');}
    catch(e){notify(e instanceof Error?e.message:'Unable to reset records.',true);}
  }
  return <>
    <Layout loggedIn={status==='ready'} allowReset={Boolean(data?.allowReset)} onSignOut={signOut} onReset={()=>void reset()}>
      {status==='loading'?<section className="panel login-panel" role="status"><h2 className="panel-title">Loading SupplyShipper…</h2><p className="panel-description">Connecting to the shared workspace.</p></section>:
      status==='login'||!data?<Login onLogin={signIn} error={authError} busy={busy}/>:
      <Routes>
        <Route path="/" element={<Dashboard data={data}/>}/>
        <Route path="/index.html" element={<Navigate to="/" replace/>}/>
        <Route path="/shippers/new" element={<CreateShipper onSave={createShipment} onNotice={notify}/>}/>
        <Route path="/shippers" element={<MyRecords data={data} kind="shipment" onOpen={setModal}/>}/>
        <Route path="/shippers/find" element={<FindRecords data={data} kind="shipment" onOpen={setModal}/>}/>
        <Route path="/items/new" element={<CreateItem onSave={createItem} onNotice={notify}/>}/>
        <Route path="/items" element={<MyRecords data={data} kind="item" onOpen={setModal}/>}/>
        <Route path="/items/find" element={<FindRecords data={data} kind="item" onOpen={setModal}/>}/>
        <Route path="/create-shipper.html" element={<Navigate to="/shippers/new" replace/>}/>
        <Route path="/my-shippers.html" element={<Navigate to="/shippers" replace/>}/>
        <Route path="/find-shipper.html" element={<Navigate to="/shippers/find" replace/>}/>
        <Route path="/create-item.html" element={<Navigate to="/items/new" replace/>}/>
        <Route path="/my-items.html" element={<Navigate to="/items" replace/>}/>
        <Route path="/find-item.html" element={<Navigate to="/items/find" replace/>}/>
        <Route path="*" element={<section className="panel"><h2 className="panel-title">Page not found</h2><p className="panel-description">Choose Dashboard, Shippers, or Items to continue.</p></section>}/>
      </Routes>}
    </Layout>
    {status==='ready'&&data&&modal&&<RecordDialog key={`${modal.kind}-${modal.id}-${modal.mode}`} modal={modal} data={data} onClose={()=>setModal(null)} onEdit={setModal} onSaveShipment={saveShipment} onSaveItem={saveItem} onDelete={removeRecord} onNotice={notify}/>}
    <Toast message={notice.message} isError={notice.isError} onDismiss={clearNotice}/>
  </>;
}
