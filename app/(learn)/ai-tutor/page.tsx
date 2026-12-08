import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { query } from '@/lib/db';
import { tutorContext } from '@/lib/learning/data';
import { askTutor } from '@/lib/learning/actions';
import { coaches, hintLabels, isCoach } from '@/lib/learning/model';
import { providerAvailable } from '@/lib/learning/provider';
import { Notice,StudyHeader,styles } from '@/components/study-ui';
export default async function Tutor({searchParams}:{searchParams:{coach?:string;problem?:string;message?:string}}) {
  const user=await requireUser(),coach=isCoach(searchParams.coach)?searchParams.coach:'concept';
  const {problem,recommendation}=await tutorContext(user.id,searchParams.problem);
  const threads=await query<{role:string;origin:string;content:string;id:string}>(`SELECT * FROM (SELECT m.role,m.origin,m.content,m.id,m.created_at FROM tutor_messages m JOIN tutor_conversations c ON c.id=m.conversation_id WHERE c.user_id=$1 AND c.coach=$2 AND c.context_slug=$3 ORDER BY m.created_at DESC,m.id DESC LIMIT 18) z ORDER BY created_at,id`,[user.id,coach,problem?.slug||'']);
  const options=await query<{slug:string;title:string}>('SELECT slug,title FROM problems ORDER BY title LIMIT 250');
  const online=providerAvailable();
  return <div className="page"><StudyHeader area="Learning studio" title="AI tutor" description="Choose a coach and work through the next step in your own words."/><Notice value={searchParams.message}/>
    <div className={styles.two}><section className="card"><span className="eyebrow">{problem?.topic||'General practice'}</span><h2>{coaches[coach][0]}</h2><p className="muted">{coaches[coach][1]}</p>
    <form method="get" className={styles.controls}><input type="hidden" name="coach" value={coach}/><label htmlFor="context">Exercise</label><select id="context" name="problem" defaultValue={problem?.slug||''}><option value="">General practice</option>{options.map(p=><option key={p.slug} value={p.slug}>{p.title}</option>)}</select><button className="button secondary">Open thread</button></form>
    <div className={styles.conversation} aria-label="Recent conversation">{threads.map(t=><article className={styles.turn+(t.role==='user'?' '+styles.user:'')} key={t.id}><small>{t.role==='user'?'You':t.origin==='model'?'Model-generated coaching suggestion':'Local guided prompt'}</small><p>{t.content}</p></article>)}</div>
    <form action={askTutor} className={styles.form} id="reply"><input type="hidden" name="coach" value={coach}/><input type="hidden" name="problem" value={problem?.slug||''}/>
    {coach==='hint'&&<><label>Hint level<select name="level">{hintLabels.map((label,i)=><option key={label} value={i+1} disabled={i===5&&(!online||problem?.kind!=='original')}>{i+1}. {label}</option>)}</select></label>{online&&problem?.kind==='original'&&<label><input type="checkbox" value="yes" name="reveal"/>I explicitly request a reference solution at level 6.</label>}</>}
    <label>Your question<textarea required name="prompt" maxLength={2400} placeholder="What did you try, and where did your reasoning get stuck?"/></label>
    {online?<label><input type="checkbox" name="model" value="yes"/>Send this question, recent thread context and exercise context to the configured AI provider.</label>:<small className="muted">Local guided mode · Model integration is offline.</small>}
    <button className="button">Ask coach</button></form></section>
    <aside className="stack"><section className="card"><h2>Your coaches</h2><nav className={styles.coaches} aria-label="Choose a coach">{Object.entries(coaches).map(([key,[name]])=><Link key={key} aria-current={key===coach} href={'/ai-tutor?coach='+key+(problem?'&problem='+encodeURIComponent(problem.slug):'')}>{name}</Link>)}</nav></section>{recommendation&&<section className="card"><span className="eyebrow">Based on your activity</span><p>{recommendation}</p><Link href="/practice">View practice queue →</Link></section>}</aside>
    </div></div>;
}
