import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {notFound} from 'next/navigation';
import {requireUser} from '@/lib/auth';
import {finished,percent,roadmapDetail} from '@/lib/learning';
import {PageHeader,ProblemTable,Progress} from '@/components/learning-ui';
export default async function Roadmap({params}:{params:{slug:string}}){
 const user=await requireUser();const result=await roadmapDetail(user.id,params.slug);if(!result)notFound();
 const {path,sections,rows}=result;const solved=rows.filter(row=>finished.includes(row.status)).length;
 return <div className="page"><Link className="text-link" href="/roadmaps">← All roadmaps</Link><PageHeader eyebrow="Learning roadmap" title={path.title} description={path.description}/>
 <section className="card"><div className="progress-label"><span>{solved} of {rows.length} solved</span><b>{percent(solved,rows.length)}%</b></div><Progress label="Roadmap completion" value={percent(solved,rows.length)}/>{path.source_url&&<a className="text-link source" href={path.source_url} rel="noreferrer" target="_blank">Official source <ArrowUpRight size={14}/></a>}</section>
 {sections.map(s=><section className="card" key={s.id}><h2>{s.title}</h2><ProblemTable rows={rows.filter(p=>p.section_id===s.id)}/></section>)}</div>
}
