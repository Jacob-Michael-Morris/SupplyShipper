import type { ReactNode, ChangeEvent } from 'react';
import type { Errors } from '../types';

interface InputProps {
  name:string;
  label:string;
  value:string;
  onChange:(name:string,value:string)=>void;
  errors?:Errors;
  type?:string;
  required?:boolean;
  placeholder?:string;
  options?:Array<string|[string,string]>;
  help?:string;
  min?:string;
  step?:string;
  area?:boolean;
}
export function Field({name,label,value,onChange,errors={},type='text',required=false,placeholder='',options,help,min,step,area=false}:InputProps) {
  const error=errors[name];
  const described=[error?`error-${name}`:'',help?`help-${name}`:''].filter(Boolean).join(' ')||undefined;
  const props={id:name,name,value,required, 'aria-invalid':error?true:undefined, 'aria-describedby':described,
    onChange:(event:ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>onChange(name,event.target.value)};
  let control:ReactNode;
  if(options)control=<select {...props}>{options.map(v=>{const [val,text]=Array.isArray(v)?v:[v,v];return <option key={val} value={val}>{text}</option>;})}</select>;
  else if(area)control=<textarea {...props} placeholder={placeholder} rows={2}/>;
  else control=<input {...props} type={type} placeholder={placeholder} min={min} step={step}/>;
  return <div className="field" data-field={name}><label htmlFor={name}>{label}{required?' *':''}</label>{control}
    {help&&<span className="helper" id={`help-${name}`}>{help}</span>}
    <span className="field-error" id={`error-${name}`} aria-live="polite">{error||''}</span>
  </div>;
}
export function Badge({status,kind='neutral'}:{status:string;kind?:'neutral'|'success'|'warning'|'danger'|'info'}) {
  const cls=kind!=='neutral'?kind:status==='Delivered'||status==='Available'?'success':status==='In transit'?'info':status==='Out of stock'||status==='Canceled'?'danger':status==='Low stock'||status==='Pending'||status==='Review'||status==='Reserved'?'warning':'muted';
  return <span className={`status ${cls}`}>{status}</span>;
}
export function DataTable({headings,children,emptyMessage,empty}:{headings:string[],children:ReactNode,empty:boolean,emptyMessage:string}) {
  if(empty)return <div className="empty"><strong>Nothing to show</strong><p>{emptyMessage}</p></div>;
  return <div className="table-wrap"><table className="data-table"><thead><tr>{headings.map(s=><th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
export function SummaryRow({label,value}:{label:string,value:ReactNode}) {
  return <div className="summary-line"><dt>{label}</dt><dd>{value}</dd></div>;
}
