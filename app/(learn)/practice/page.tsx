import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { practiceQueue,learningProfile } from '@/lib/learning/data';
import { StudyHeader,PracticeRow,styles } from '@/components/study-ui';
export default async function Practice({searchParams}:{searchParams:{minutes?:string}}) {
  const user=await requireUser(),profile=await learningProfile(user.id);
  const requested=Number(searchParams.minutes),minutes=Number.isInteger(requested)&&requested>=5&&requested<=240?requested:profile.daily_minutes;
  const queue=await practiceQueue(user.id,minutes);
  return <div className="page"><StudyHeader area="Independent practice" title="Your practice queue" description="Choose one exercise that fits your available time. Saved attempts, recall dates and prerequisites guide the selection."/>
  <div className={styles.two}><section className="card"><h2>Recommended exercises</h2>{queue.length?queue.map(p=><PracticeRow key={p.id} p={p}/>):<p>No eligible exercise fits this window. Try a longer session or browse the <Link href="/problems">problem library</Link>.</p>}</section>
  <aside className="card"><h2>Session length</h2><form className={styles.form} method="get"><label>Minutes available<input required type="number" name="minutes" min={5} max={240} defaultValue={minutes}/></label><button className="button">Update queue</button></form></aside></div></div>;
}
