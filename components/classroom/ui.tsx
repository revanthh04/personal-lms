import Link from "next/link";
import type { ReactNode } from "react";
import styles from "./classroom.module.css";
export { styles };
export type Option={id:string;title:string};
export function Header({role,page,title,description,links,params}:{role:string;page:string;title:string;description:string;links:Record<string,string>;params?:{error?:string;saved?:string}}) {
  return <><header className={styles.header}><div className="eyebrow">{role==="admin"?"Administration":"Teaching studio"}</div><h1>{title}</h1><p className="muted">{description}</p></header><nav aria-label={role+" workspace"} className={styles.nav}>{Object.entries(links).map(([slug,name])=><Link key={slug} className={slug===page?styles.active:undefined} aria-current={slug===page?"page":undefined} href={"/"+role+(slug?"/"+slug:"")}>{name}</Link>)}</nav><Notice params={params}/></>;
}
export function Notice({params}:{params?:{error?:string;saved?:string}}){return params?.error?<p role="alert" className={styles.error}>{params.error}</p>:params?.saved?<p role="status" className={styles.success}>Changes saved.</p>:null;}
export function Panel({title,children,detail}:{title:string;children:ReactNode;detail?:string}){return <section className={"card "+styles.panel}><h2>{title}</h2>{detail&&<p className="muted">{detail}</p>}{children}</section>;}
export function Empty({children}:{children:ReactNode}){return <p className={styles.empty}>{children}</p>;}
export function Form({action,kind,children,submit}:{action:(f:FormData)=>Promise<void>;kind:string;children:ReactNode;submit:string}){return <form className={styles.form} action={action}><input type="hidden" name="action" value={kind}/>{children}<button type="submit" className="button">{submit}</button></form>;}
export function Input({name,label,type="text",max=150,required=true,min,high,value}:{name:string;label:string;type?:string;max?:number;required?:boolean;min?:number;high?:number;value?:string|number}){return <label>{label}<input name={name} type={type} required={required} maxLength={max} min={min} max={high} defaultValue={value}/></label>;}
export function Area({name,label,max=3000,required=true,value}:{name:string;label:string;max?:number;required?:boolean;value?:string}){return <label>{label}<textarea name={name} maxLength={max} required={required} defaultValue={value} rows={4}/></label>;}
export function Select({name,label,options,optional=false,multiple=false}:{name:string;label:string;options:Option[];optional?:boolean;multiple?:boolean}){return <label>{label}<select name={name} required={!optional} multiple={multiple} defaultValue={multiple?[]:""}>{!multiple&&<option value="">{optional?"No folder":"Select…"}</option>}{options.map(o=><option value={o.id} key={o.id}>{o.title}</option>)}</select></label>;}
export function Deadline(){return <Input name="deadline" label="Deadline (UTC)" type="datetime-local"/>;}
export function Metrics({items}:{items:[string,string|number][]}){return <div className={styles.metrics}>{items.map(([key,value])=><div key={key}><span>{key}</span><strong>{value}</strong></div>)}</div>;}
export function when(value:Date|string){return new Intl.DateTimeFormat("en-GB",{dateStyle:"medium",timeStyle:"short",timeZone:"UTC"}).format(new Date(value))+" UTC";}
export function LessonBody({body}:{body:string}){return <div className={styles.lesson}>{body.split(/\x60\x60\x60/).map((part,i)=>i%2?<pre key={i}><code>{part.replace(/^[a-zA-Z]*\n/,"")}</code></pre>:part.split("\n").map((line,j)=>line.startsWith("## ")?<h3 key={i+"-"+j}>{line.slice(3)}</h3>:line.startsWith("# ")?<h3 key={i+"-"+j}>{line.slice(2)}</h3>:<p key={i+"-"+j}>{line.split(/(\*\*[^*]+\*\*)/).map((p,k)=>p.startsWith("**")?<strong key={k}>{p.slice(2,-2)}</strong>:p)}</p>))}</div>;}
