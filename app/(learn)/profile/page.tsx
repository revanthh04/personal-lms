import Link from "next/link";
import {requireUser} from "@/lib/auth";
import {query} from "@/lib/db";
import {learningProfile} from "@/lib/learning/data";
import {StudyHeader,styles} from "@/components/study-ui";
export default async function Profile() {
  const user=await requireUser(),p=await learningProfile(user.id);
  const [metrics]=await query<{verified_solved:number;solved:number;attempts:number;hints:number}>("SELECT * FROM learning_analytics WHERE user_id=$1",[user.id]);
  const [time]=await query<{minutes:number}>("SELECT floor(coalesce(sum(seconds),0)/60)::int AS minutes FROM study_intervals WHERE user_id=$1",[user.id]);
  const [streak]=await query<{days:number}>(`
    WITH events(ts) AS (
      SELECT completed_at FROM user_problem_progress WHERE user_id=$1
      UNION ALL SELECT completed_at FROM code_submissions WHERE user_id=$1
      UNION ALL SELECT ended_at FROM study_intervals WHERE user_id=$1 AND seconds>0
      UNION ALL SELECT created_at FROM revision_reviews WHERE user_id=$1
    ), dates AS (
      SELECT DISTINCT (ts AT TIME ZONE 'UTC')::date AS day FROM events WHERE ts IS NOT NULL
    ), runs AS (
      SELECT day,day+(row_number() OVER(ORDER BY day DESC))::int AS anchor FROM dates
    )
    SELECT coalesce((SELECT count(*)::int FROM runs GROUP BY anchor
      HAVING max(day)>=(now() AT TIME ZONE 'UTC')::date-1 ORDER BY max(day) DESC LIMIT 1),0) AS days`,[user.id]);
  const [due]=await query<{n:number}>(`SELECT count(*)::int AS n FROM revision_schedules r WHERE user_id=$1 AND due_at<=now() AND coalesce((SELECT in_app FROM notification_preferences WHERE user_id=$1),true)`,[user.id]);
  return <div className="page"><StudyHeader area="Learning profile" title={user.name} description={p.goal}/>{due.n>0&&<p className={styles.notice}><Link href="/revision">{due.n} due for revision →</Link></p>}
  <div className={styles.two}><section className="card"><h2>Learning record</h2>{[["Solved",metrics.solved],["Verified solves",metrics.verified_solved],["Recorded attempts",metrics.attempts],["Hints requested",metrics.hints],["Practice minutes",time.minutes],["Current study streak (UTC days)",streak.days]].map(([label,n])=><div className={styles.row} key={label}><span>{label}</span><strong>{n}</strong></div>)}
  <h3>Achievements</h3>{Number(metrics.verified_solved)>0?<p>First verified solve · Passed an original exercise evaluation.</p>:<p>A passing evaluation on an original exercise earns your first verified solve.</p>}</section>
  <aside className="card"><h2>Preferences</h2><p>{p.preferred_language} · {p.daily_minutes} minutes per day</p><p>{p.skill_level}</p>{p.leetcode_url&&<p><a href={p.leetcode_url} rel="noreferrer" target="_blank">LeetCode profile ↗</a></p>}<Link className="button secondary" href="/settings">Edit preferences</Link></aside></div></div>;
}
