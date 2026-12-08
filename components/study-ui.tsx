import Link from 'next/link';
import styles from './study-ui.module.css';
export {styles};
export function StudyHeader({area,title,description}:{area:string;title:string;description:string}) {
  return <header className="page-header"><div><span className="eyebrow">{area}</span><h1>{title}</h1><p className="muted">{description}</p></div></header>;
}
export function Notice({value}:{value?:string}) { return value ? <p role="status" className={styles.notice}>{value}</p>:null; }
export function PracticeRow({p}:{p:{slug:string;title:string;topic:string;estimated_minutes:number;difficulty:string;reason:string}}) {
  return <Link className={styles.row} href={'/problems/'+p.slug}><div><span className="eyebrow">{p.topic}</span><h3>{p.title}</h3><span className="muted">{p.reason}</span></div><div className={styles.end}><span className="badge">{p.difficulty}</span><small>{p.estimated_minutes} min →</small></div></Link>;
}
