import { Link } from 'react-router-dom';
import type { CSSProperties, ReactNode } from 'react';
import type { DataSet } from '../types';
import { mostRecent, summary, itemStatus, needsAttention, dateLabel } from '../lib/logic.js';
import { DataTable, Badge } from './Fields';

function MetricIcon({name}:{name:'ship'|'check'|'box'|'warning'}) {
  const paths:Record<string,ReactNode>={
    ship:<><rect x="2" y="5" width="13" height="11" rx="1"/><path d="M15 9h4l3 4v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="19" cy="18" r="2"/></>,
    check:<><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
    box:<><path d="m12 2 10 5.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9"/></>,
    warning:<><path d="M12 3 23 21H1L12 3z"/><path d="M12 9v5m0 3v1"/></>
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function Metric({title,value,note,icon}:{title:string,value:number,note:string,icon:'ship'|'check'|'box'|'warning'}) {
  return <article className="metric-card"><div className="metric-icon"><MetricIcon name={icon}/></div><div><div className="metric-value">{value.toLocaleString('en-US')}</div><div className="metric-label">{title}</div></div><div className="metric-note">{note}</div></article>;
}
export function Dashboard({data}: {data:DataSet}) {
  const stats=summary(data);
  const attention=data.items.filter(needsAttention);
  const angle=stats.tracked?(stats.transit/stats.tracked)*360:0;
  const style={'--angle':`${angle}deg`} as CSSProperties;
  const shipments=mostRecent(data.shipments,4);
  const trackedItems=attention.slice(0,4);
  return <>
    <div className="grid metrics-grid">
      <Metric title="In transit" value={stats.transit} note="Shipments currently moving" icon="ship"/>
      <Metric title="Delivered" value={stats.delivered} note="Successfully completed" icon="check"/>
      <Metric title="Stored items" value={stats.stockTotal} note="Total individual units in storage" icon="box"/>
      <Metric title="Needs attention" value={stats.attention} note="Inventory records to review" icon="warning"/>
    </div>
    <div className="grid two-col">
      <section className="panel stat-panel" aria-labelledby="shipment-status-title">
        <h2 className="panel-title" id="shipment-status-title">Shipment Status</h2>
        <div className="stat-content">
          <div className="donut" style={style} role="img" aria-label={`${stats.transit} shipments in transit; ${stats.delivered} delivered`}><span className="donut-center">{stats.tracked}<small>total</small></span></div>
          <div className="donut-legend">
            <div className="legend-row blue-label"><span className="dot blue"/>In transit<strong>{stats.transit} ({stats.transitPct}%)</strong></div>
            <div className="legend-row green-label"><span className="dot green"/>Delivered<strong>{stats.delivered} ({stats.deliveredPct}%)</strong></div>
          </div>
        </div><p className="helper">Draft, pending, and canceled shipments are excluded from this chart.</p>
      </section>
      <section className="panel stat-panel" aria-labelledby="inventory-title">
        <h2 className="panel-title" id="inventory-title">Inventory Overview</h2>
        <div className="inventory-overview"><div className="overview-icon"><MetricIcon name="box"/></div>
          <dl className="overview-stats">
            <div className="overview-row"><dt>Total units</dt><dd>{stats.stockTotal.toLocaleString('en-US')}</dd></div>
            <div className="overview-row"><dt>Available units</dt><dd>{stats.available.toLocaleString('en-US')}</dd></div>
            <div className="overview-row"><dt>Items needing attention</dt><dd className="attention-value">{stats.attention}</dd></div>
            <div className="overview-row"><dt>Out-of-stock records</dt><dd>{stats.outOfStock}</dd></div>
          </dl>
        </div>
      </section>
    </div>
    <div className="grid two-col">
      <section className="panel" aria-labelledby="recent-title"><div className="panel-heading"><h2 className="panel-title" id="recent-title">Recent Shipments</h2><Link to="/shippers" className="text-link">View all</Link></div>
        <DataTable headings={['Shipper','Description','Status','Est. delivery']} empty={shipments.length===0} emptyMessage="Create a shipper to populate this list.">
          {shipments.map(s=><tr key={s.id}><td className="id-cell">{s.id}</td><td>{s.description||'Untitled draft'}</td><td><Badge status={s.status}/></td><td className="secondary">{dateLabel(s.eta)}</td></tr>)}
        </DataTable>
      </section>
      <section className="panel" aria-labelledby="attention-title"><div className="panel-heading"><h2 className="panel-title" id="attention-title">Items Needing Attention</h2><Link className="text-link" to="/items">View all</Link></div>
        <DataTable headings={['Item','Description','Status','Location']} empty={trackedItems.length===0} emptyMessage="All inventory is in good standing.">
          {trackedItems.map(i=><tr key={i.id}><td className="id-cell">{i.id}</td><td>{i.description}</td><td><Badge status={itemStatus(i)}/></td><td className="secondary">{i.location}</td></tr>)}
        </DataTable>
      </section>
    </div>
  </>;
}
