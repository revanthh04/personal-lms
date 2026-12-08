import Link from 'next/link';
import {requireUser} from '@/lib/auth';
import {byTopic,firstCompletions,overview,percent} from '@/lib/learning';
import {query} from '@/lib/db';
import {PageHeader,Progress} from '@/components/learning-ui';
import CompletionsChart from '@/components/completions-chart';
export const metadata={title:'Analytics'};
export default async function Analytics(){
 const {id}=await requireUser();
 const [topics,days,stats,difficulty]=await Promise.all([byTopic(id),firstCompletions(id),overview(id),query<{difficulty:string;solved:number}>(`SELECT p.difficulty,count(up.problem_id) FILTER(WHERE status IN ('solved','mastered'))::int solved FROM problems p LEFT JOIN user_problem_progress up ON up.problem_id=p.id AND up.user_id=$1 GROUP BY p.difficulty ORDER BY min(CASE p.difficulty WHEN 'Easy' THEN 1 WHEN 'Medium' THEN 2 ELSE 3 END)`,[id])]);
 return <div className="page"><PageHeader eyebrow="Learning insights" title="Performance analytics" description="Review your saved progress across original and linked exercises."/>
 <div className="stat-grid">{[['Problems solved',stats.solved],['Judge-verified',stats.verified],['In progress',stats.attempted],['Due for review',stats.review]].map(([s,n])=><div className="stat-card" key={s}><span>{s}</span><strong className="stat-value">{n}</strong></div>)}</div>
 <div className="analytics-grid"><section className="card"><h2>First completions</h2><p className="muted small">Last seven days · UTC</p><CompletionsChart days={days}/></section><section className="card"><h2>Solved by difficulty</h2>{difficulty.map(d=><div className="analytics-row" key={d.difficulty}><span className={'badge level-'+d.difficulty.toLowerCase()}>{d.difficulty}</span><b>{d.solved}</b></div>)}</section></div>
 <section className="card"><h2>Topic progress</h2>{topics.map(t=><div className="topic-progress" key={t.slug}><div className="progress-label"><Link href={'/topics/'+t.slug}>{t.title}</Link><span>{t.solved} of {t.total} solved · {t.verified} verified</span></div><Progress value={percent(t.solved,t.total)} label={t.title+' completion'}/></div>)}</section></div>
}
