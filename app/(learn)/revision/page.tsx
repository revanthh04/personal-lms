import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { review } from '@/lib/learning/actions';
import { formatDay } from '@/lib/learning/data';
import { StudyHeader,Notice,styles } from '@/components/study-ui';
export default async function Revision({searchParams}:{searchParams:{message?:string}}) {
  const user=await requireUser();
  const rows=await query<{id:string;title:string;slug:string;due_at:string;ready:boolean;review_count:number}>('SELECT p.id,p.title,p.slug,r.due_at,r.review_count,r.due_at<=now() AS ready FROM revision_schedules r JOIN problems p ON p.id=r.problem_id WHERE user_id=$1 ORDER BY r.due_at',[user.id]);
  return <div className="page"><StudyHeader area="Spaced practice" title="Revision queue" description="Recall the approach before opening your notes. Your rating determines the next review date."/><Notice value={searchParams.message}/>
  <section className="card"><h2>{rows.filter(r=>r.ready).length} due for review</h2>{rows.map(r=><article className={styles.row} key={r.id}><div><Link href={'/problems/'+r.slug}><h3>{r.title}</h3></Link><small>{r.review_count} reviews · Due {formatDay(r.due_at)}</small></div>
  {r.ready?<form action={review} className={styles.controls}><input type="hidden" name="id" value={r.id}/><label>Recall <select name="rating" defaultValue="3"><option value="1">1 · Couldn’t recall</option><option value="2">2 · Needed help</option><option value="3">3 · Partial</option><option value="4">4 · Independent</option><option value="5">5 · Fluent</option></select></label><button className="button">Record review</button></form>:<span className="badge">Scheduled</span>}</article>)}{!rows.length&&<p>Bookmark an exercise for revision in its <Link href="/problems">problem workspace</Link>.</p>}</section></div>;
}
