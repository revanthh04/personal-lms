import Link from 'next/link';
import {ArrowRight, BookOpen, ChevronRight, Compass, Layers3, ListTree, Waypoints} from 'lucide-react';
import {percent,readable,type PathSummary,type ProblemRow} from '@/lib/learning';

export function Progress({value,label}:{value:number;label:string}){
  return <progress className="progress" max={100} value={value} aria-label={label}>{value}%</progress>
}
export function PathCard({path,publicView=false,index=0}:{path:PathSummary;publicView?:boolean;index?:number}){
  const Icon=[Waypoints,Layers3,ListTree,Compass][index%4];
  return <article className={'path-card tone-'+index%4}><div className="path-art"><span className="path-symbol"><Icon size={25} strokeWidth={1.6}/></span><div aria-hidden="true" className="contours"><i/><i/><i/></div></div>
    <div className="path-info"><div className="meta">{path.sections} sections <span>·</span> {path.total} problems</div><h3><Link href={'/roadmaps/'+path.slug}>{path.title}</Link></h3><p>{path.description}</p>
    {publicView?<Link className="text-link" href={'/roadmaps/'+path.slug}>Open roadmap <ArrowRight size={15}/></Link>:<><div className="progress-label"><span>{path.solved} of {path.total} solved</span><b>{percent(path.solved,path.total)}%</b></div><Progress value={percent(path.solved,path.total)} label={path.title+' completion'}/></>}</div></article>
}
export function ProblemTable({rows}:{rows:ProblemRow[]}){
  if(!rows.length)return <div className="empty"><BookOpen/><h3>No matching problems</h3><p>Try a different search or filter.</p></div>;
  return <div className="table-wrap"><table className="problem-table"><thead><tr><th>Problem</th><th>Difficulty</th><th>Status</th><th className="hide-small">Source</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td><Link className="problem-name" href={'/problems/'+r.slug}>{r.title}<ChevronRight size={14}/></Link><Link className="muted tiny" href={'/topics/'+r.topic_slug}>{r.topic}</Link></td><td><span className={'badge level-'+r.difficulty.toLowerCase()}>{r.difficulty}</span></td><td><span className={'status status-'+r.status}><i/>{readable(r.status)}</span></td><td className="hide-small muted small">{r.kind==='original'?'Personal LMS':'External link'}</td></tr>)}</tbody></table></div>
}
export function PageHeader({eyebrow,title,description,children}:{eyebrow:string;title:string;description?:string;children?:React.ReactNode}){
  return <header className="page-header"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{description&&<p className="subhead">{description}</p>}</div>{children}</header>
}
