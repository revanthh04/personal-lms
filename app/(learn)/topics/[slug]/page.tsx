import Link from 'next/link';
import {notFound} from 'next/navigation';
import {requireUser} from '@/lib/auth';
import {topicDetail} from '@/lib/learning';
import {PageHeader,ProblemTable} from '@/components/learning-ui';
export default async function Topic({params}:{params:{slug:string}}){
 const user=await requireUser();const result=await topicDetail(user.id,params.slug);if(!result)notFound();
 const {topic,lessons,requirements,rows}=result;
 return <div className="page"><PageHeader eyebrow="Topic lesson" title={topic.title} description={topic.description}/>
 {requirements.length>0&&<section className="actions"><strong>Before you start</strong>{requirements.map(r=><Link className="badge" href={'/topics/'+r.slug} key={r.slug}>{r.title}</Link>)}</section>}
 {lessons.map(l=><article className="card lesson-body" key={l.id}><h2>{l.title}</h2><p>{l.body}</p></article>)}
 <section className="card"><h2>Practice exercises</h2><ProblemTable rows={rows}/></section></div>
}
