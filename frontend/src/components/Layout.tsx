import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';

const titles:Record<string,[string,string]> = {
  '/': ['Dashboard','Overview of shipments and inventory activity.'],
  '/index.html': ['Dashboard','Overview of shipments and inventory activity.'],
  '/shippers/new': ['Create a Shipper','Prepare shipping details and register a new shipper.'],
  '/shippers': ['My Shippers','Review and update the shipments assigned to you.'],
  '/shippers/find': ['Find a Shipper','Search shipments using tracking information and filters.'],
  '/items/new': ['Create an Item','Register an item and document its storage requirements.'],
  '/items': ['My Items','Review stored items, quantities, and locations.'],
  '/items/find': ['Find an Item','Find inventory items by name, status, or location.'],
  '/create-shipper.html': ['Create a Shipper','Prepare shipping details and register a new shipper.'],
  '/my-shippers.html': ['My Shippers','Review and update the shipments assigned to you.'],
  '/find-shipper.html': ['Find a Shipper','Search shipments using tracking information and filters.'],
  '/create-item.html': ['Create an Item','Register an item and document its storage requirements.'],
  '/my-items.html': ['My Items','Review stored items, quantities, and locations.'],
  '/find-item.html': ['Find an Item','Find inventory items by name, status, or location.']
};
const shipPages = [['Create a Shipper','/shippers/new'],['My Shippers','/shippers'],['Find a Shipper','/shippers/find']];
const itemPages = [['Create an Item','/items/new'],['My Items','/items'],['Find an Item','/items/find']];

function BoxIcon({size=31}:{size?:number}) {
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"><path d="M16 2 29 9v14L16 30 3 23V9zM3 9l13 7 13-7M16 16v14M10 5l13 8"/></svg>;
}
function NavIcon({name}:{name:'home'|'ship'|'box'}) {
  if (name==='home') return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="m3 11 9-8 9 8v10h-6v-7H9v7H3z"/></svg>;
  if (name==='ship') return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="5" width="13" height="12" rx="1"/><path d="M15 9h4l3 4v4h-7"/><circle cx="6" cy="19" r="2"/><circle cx="19" cy="19" r="2"/></svg>;
  return <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m12 2 10 5.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9"/></svg>;
}
function getInitialTheme(): 'dark'|'light' {
  try {return localStorage.getItem('supplyshipper-theme')==='dark'?'dark':'light';}catch{return 'light';}
}
function useTheme():['dark'|'light',(next:'dark'|'light')=>void] {
  const [theme,setTheme]=useState<'dark'|'light'>(getInitialTheme);
  useEffect(()=>{
    document.documentElement.dataset.theme=theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',theme==='dark'?'#081724':'#173354');
    try {localStorage.setItem('supplyshipper-theme',theme);}catch{/* storage optional */}
  },[theme]);
  useEffect(()=>{
    const listener=(event:StorageEvent)=>{if(event.key==='supplyshipper-theme')setTheme(event.newValue==='dark'?'dark':'light');};
    window.addEventListener('storage',listener);
    return()=>window.removeEventListener('storage',listener);
  },[]);
  return [theme,setTheme];
}

interface Props {
  children:ReactNode;
  loggedIn:boolean;
  allowReset:boolean;
  onSignOut:()=>void;
  onReset:()=>void;
}
export function Layout({children,loggedIn,allowReset,onSignOut,onReset}:Props) {
  const location=useLocation();
  const [theme,setTheme]=useTheme();
  const [heading,description]=titles[location.pathname]||['Page not found','Return to the dashboard to continue.'];
  const isShip=location.pathname.includes('shipper') && location.pathname!='/index.html';
  const isItem=location.pathname.includes('item');
  const group=isShip?'shippers':isItem?'items':'dashboard';
  const pages=isShip?shipPages:isItem?itemPages:[];
  useEffect(()=>{
    document.title=`${heading} | SupplyShipper`;
    document.body.dataset.page=group==='dashboard'?'dashboard':group;
  },[heading,group]);
  return <>
    <a className="skip-link" href="#main-content">Skip to main content</a>
    <header className="site-header">
      <Link className="brand" to="/" aria-label="SupplyShipper homepage"><BoxIcon/><span>Supply<span className="brand-accent">Shipper</span></span></Link>
      <div className="header-end">
        <span className="top-context">CSC670 &nbsp;·&nbsp; Demo workspace</span>
        <button type="button" className="theme-toggle" onClick={()=>setTheme(theme==='dark'?'light':'dark')} aria-label={theme==='dark'?'Switch to light mode':'Switch to dark mode'} aria-pressed={theme==='dark'}>
          {theme==='dark'?'☀ Light mode':'☾ Dark mode'}
        </button>
        {loggedIn&&<button type="button" className="theme-toggle" onClick={onSignOut}>Sign out</button>}
      </div>
    </header>
    <section className="page-hero" aria-labelledby="page-title">
      <div className="hero-copy"><h1 id="page-title">{heading}</h1><p>{description}</p></div>
      <img className="hero-art" src="/assets/warehouse.svg" alt="" width="420" height="160"/>
    </section>
    <nav className="primary-nav" aria-label="Main navigation">
      <div className="primary-nav-inner">
        <NavLink to="/" end className={`primary-link ${group==='dashboard'?'current':''}`} aria-current={group==='dashboard'?'page':undefined}><NavIcon name="home"/>Dashboard</NavLink>
        <Link to="/shippers" className={`primary-link ${group==='shippers'?'current':''}`} aria-current={group==='shippers'?'page':undefined}><NavIcon name="ship"/>Shippers</Link>
        <Link to="/items" className={`primary-link ${group==='items'?'current':''}`} aria-current={group==='items'?'page':undefined}><NavIcon name="box"/>Items</Link>
      </div>
      <span className="nav-end">Shipment &amp; Inventory Management</span>
    </nav>
    {pages.length>0 && <nav className="subnav" aria-label={`${group==='shippers'?'Shippers':'Items'} tasks`}>
      {pages.map(([label,path])=><Link key={path} to={path} className={location.pathname===path?'current':''} aria-current={location.pathname===path?'page':undefined}>{label}</Link>)}
    </nav>}
    <main id="main-content" tabIndex={-1} className="app-main">{children}</main>
    <footer className="site-footer"><span>SupplyShipper &nbsp;·&nbsp; CSC670 &nbsp;·&nbsp; Shared records stored in Neon PostgreSQL.</span>
      {loggedIn&&allowReset&&<button type="button" className="footer-action" onClick={onReset}>Reset sample data</button>}
    </footer>
  </>;
}

export function Login({onLogin,error,busy}:{onLogin:(password:string)=>Promise<void>;error:string;busy:boolean}) {
  const [password,setPassword]=useState('');
  return <section className="panel login-panel" aria-labelledby="login-heading">
    <h2 id="login-heading" className="panel-title">SupplyShipper workspace</h2>
    <p className="panel-description">Shared shipment and inventory records are protected. Enter the access password configured for this demonstration.</p>
    <form className="login-form" onSubmit={e=>{e.preventDefault();void onLogin(password);}}>
      <label htmlFor="workspace-password">Workspace password</label>
      <input id="workspace-password" type="password" autoComplete="current-password" minLength={1} maxLength={512} required value={password} onChange={e=>setPassword(e.target.value)}/>
      <p className="helper" role="status">{error||'Sign in to access shared SupplyShipper records.'}</p>
      <button className="btn btn-primary" disabled={busy} type="submit">{busy?'Signing in…':'Sign in'}</button>
    </form>
  </section>;
}

export function Toast({message,onDismiss,isError}:{message:string;onDismiss:()=>void;isError:boolean}) {
  useEffect(()=>{
    if(!message)return;
    const timer=window.setTimeout(onDismiss,4600);
    return()=>window.clearTimeout(timer);
  },[message,onDismiss]);
  return message?<div className={`toast${isError?' error':''}`} role="status" aria-live="polite">{message}</div>:null;
}
