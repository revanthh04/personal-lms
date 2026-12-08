import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { addTask, saveGoal, updateTask } from "@/lib/learning/actions";
import { formatDay, learningProfile, practiceQueue } from "@/lib/learning/data";
import { Notice, PracticeRow, StudyHeader, styles } from "@/components/study-ui";

type Task = { id:string; title:string; kind:string; due_at:Date; completed_at:Date|null };
export default async function Planner({searchParams}:{searchParams:{message?:string}}) {
  const user=await requireUser();
  const [profile,tasks,plans,[counts]]=await Promise.all([
    learningProfile(user.id),
    query<Task>("SELECT * FROM study_tasks WHERE user_id=$1 ORDER BY completed_at IS NOT NULL,due_at",[user.id]),
    query<{period:string;target:number}>("SELECT period,target FROM study_plans WHERE user_id=$1",[user.id]),
    query<{daily:number;weekly:number}>("SELECT count(*) FILTER (WHERE completed_at>=date_trunc('day',now()))::int AS daily, count(*) FILTER (WHERE completed_at>=date_trunc('week',now()))::int AS weekly FROM study_tasks WHERE user_id=$1",[user.id])
  ]);
  const picks=await practiceQueue(user.id,profile.daily_minutes,1);
  const today=new Date().toISOString().slice(0,10);
  return <div className="page"><StudyHeader area="Study planner" title="Plan your week" description="Schedule practice, set goals and move missed work to a better day. Dates use UTC."/><Notice value={searchParams.message}/>
  <div className={styles.two}><div className="stack">
    <section className="card"><h2>Scheduled work</h2>{!tasks.length&&<p>Your planner is clear. Add your next study task.</p>}{tasks.map(t=>{
      const date=new Date(t.due_at).toISOString().slice(0,10);
      const days=Math.round((Date.parse(date)-Date.parse(today))/86400000);
      return <article className={styles.row} key={t.id}><div><small>{t.kind} · {formatDay(t.due_at)}</small><h3>{t.title}</h3><span>{t.completed_at?"Completed":days<0?"Overdue":days===0?"Today":"In "+days+" days"}</span></div>
        {!t.completed_at&&<form action={updateTask} className={styles.controls}><input type="hidden" name="id" value={t.id}/><button className="button secondary" name="action" value="tomorrow">Move to tomorrow</button><button className="button" name="action" value="complete">Complete</button></form>}</article>;
    })}</section>
    <section className="card"><h2>Task goals</h2>{(["daily","weekly"] as const).map(period=><form action={saveGoal} className={styles.row} key={period}><input name="period" type="hidden" value={period}/><label>{period==="daily"?"Today":"This week"} · {counts[period]} completed<input name="target" aria-label={period+" task goal"} type="number" min={1} max={100} required defaultValue={plans.find(p=>p.period===period)?.target??(period==="daily"?1:5)}/></label><button className="button secondary">Save goal</button></form>)}</section>
    {picks.length>0&&<section className="card"><h2>Today’s recommendation</h2><PracticeRow p={picks[0]}/><Link href="/practice">See practice queue</Link></section>}</div>
    <aside className="card"><h2>Add study task</h2><form action={addTask} className={styles.form}><label>Task title<input name="title" required maxLength={180}/></label><label>Type<select name="kind">{["practice","review","exam","interview"].map(x=><option key={x}>{x}</option>)}</select></label><label>Study date<input name="date" type="date" required defaultValue={today}/></label><button className="button">Add task</button></form></aside>
  </div></div>;
}
