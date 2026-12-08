import Link from 'next/link';
import {ArrowRight,BookOpenCheck,Clock3,NotebookPen,RotateCcw} from 'lucide-react';
import {requireUser} from '@/lib/auth';
import {listPaths,nextFoundation,overview} from '@/lib/learning';
import {PageHeader,PathCard} from '@/components/learning-ui';
import {DryRun} from '@/components/dry-run';
export const metadata={title:'Dashboard'};
export default async function Dashboard(){
  const user=await requireUser();
  const [paths,next,stats]=await Promise.all([listPaths(user.id),nextFoundation(user.id),overview(user.id)]);
  return <div className="page"><PageHeader eyebrow="Your workspace" title={'Welcome, '+user.name.split(' ')[0]} description="Pick up your next exercise or revisit a learning path."/>
    <section className="focus-card"><div><p className="eyebrow">Foundation practice</p><h2>{next?.title??'Foundations complete'}</h2>
    <p>{next?<>{next.topic} · {next.difficulty} · {next.estimated_minutes} min</>:'Choose a new challenge from the problem library.'}</p>
    <Link className="button" href={next?'/problems/'+next.slug:'/problems'}>{next?'Open exercise':'Browse problems'} <ArrowRight size={16}/></Link></div><DryRun/></section>
    <div className="stat-grid">{([
      ['Problems solved',stats.solved,BookOpenCheck,'/analytics'],['In progress',stats.attempted,Clock3,'/analytics'],['Due for review',stats.review,RotateCcw,'/revision'],['Practice notes',stats.notes,NotebookPen,'/notes']
    ] as const).map(([label,value,Icon,href])=><Link className="stat-card" href={href} key={label}><Icon size={17}/><span>{label}</span><strong className="stat-value">{value}</strong></Link>)}</div>
    <section><div className="section-title"><h2>Your learning paths</h2><Link className="text-link" href="/roadmaps">View all <ArrowRight size={15}/></Link></div><div className="path-grid">{paths.slice(0,3).map((p,i)=><PathCard key={p.id} path={p} index={i}/>)}</div></section></div>
}
