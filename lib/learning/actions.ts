'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { query, transaction } from '@/lib/db';
import { guidance, isCoach, reviewInterval } from './model';
import { tutorContext } from './data';
import { providerReply } from './provider';

function field(form:FormData,key:string,max:number) { const x=form.get(key); return typeof x==='string' && x.trim().length<=max ? x.trim() : ''; }
function problemSlug(form:FormData) { const s=field(form,'problem',140); return /^[a-z0-9-]+$/.test(s) ? s : ''; }
function fail(path:string,error:string):never { redirect(path+'?message='+encodeURIComponent(error)); }
function refresh(path:string) { revalidatePath(path); revalidatePath('/dashboard'); }
export async function askTutor(form:FormData) {
  const user=await requireUser();
  const coach=field(form,'coach',20), prompt=field(form,'prompt',2400), slug=problemSlug(form);
  const level=Number(form.get('level')||1);
  if (!isCoach(coach) || !prompt || !Number.isInteger(level) || level<1 || level>6) fail('/ai-tutor','Choose a coach and write a question of up to 2,400 characters.');
  const ctx=await tutorContext(user.id,slug);
  if (slug && !ctx.problem) fail('/ai-tutor','That exercise is unavailable.');
  const destination='/ai-tutor?coach='+coach+(slug?'&problem='+encodeURIComponent(slug):'');
  const allowSolution=coach==='hint' && level===6 && form.get('reveal')==='yes' && ctx.problem?.kind==='original';
  if (level===6 && !allowSolution) redirect(destination+'&message='+encodeURIComponent('Select an original exercise and explicitly request its reference implementation.'));
  const conversation=await transaction(async tx=>{
    await tx.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[user.id]);
    const recent=await tx.query<{n:number}>("SELECT count(*)::int AS n FROM tutor_messages m JOIN tutor_conversations c ON c.id=m.conversation_id WHERE c.user_id=$1 AND m.role='user' AND m.created_at>now()-interval '1 minute'",[user.id]);
    if (recent.rows[0].n>=6) return null;
    const thread=await tx.query<{id:string}>('INSERT INTO tutor_conversations(user_id,coach,context_slug) VALUES($1,$2,$3) ON CONFLICT(user_id,coach,context_slug) DO UPDATE SET coach=excluded.coach RETURNING id',[user.id,coach,slug]);
    const id=thread.rows[0].id;
    const previous=await tx.query<{role:string;content:string}>('SELECT role,content FROM tutor_messages WHERE conversation_id=$1 ORDER BY created_at DESC,id DESC LIMIT 4',[id]);
    await tx.query("INSERT INTO tutor_messages(conversation_id,role,content,origin) VALUES($1,'user',$2,'learner')",[id,prompt]);
    if (coach==='hint' && ctx.problem) {
      await tx.query("INSERT INTO user_problem_progress(user_id,problem_id,status,hint_count) VALUES($1,$2,'attempted',1) ON CONFLICT(user_id,problem_id) DO UPDATE SET hint_count=user_problem_progress.hint_count+1,updated_at=now()",[user.id,ctx.problem.id]);
    }
    return {id,previous:previous.rows.reverse()};
  });
  if (!conversation) redirect(destination+'&message=Please+wait+a+minute+before+asking+again.');
  let reply=guidance(coach,level,ctx.problem?.topic||'',ctx.recommendation,prompt), origin='guided';
  // The provider sees only the current learner's explicit question and same-thread history.
  if (form.get('model')==='yes') {
    const result=await providerReply(user.id,coach,prompt,{topic:ctx.problem?.topic||'',language:ctx.profile.preferred_language,
      ownedExercise:ctx.problem?.kind==='original'?ctx.problem.description.slice(0,1200):'',recommendation:ctx.recommendation,
      allowSolution:Boolean(allowSolution),hint:level},conversation.previous);
    if (result?.text) {reply=result.text;origin='model';}
    else reply=(result?.unavailable||'The model is offline.')+'\n\n'+reply;
  }
  await query("INSERT INTO tutor_messages(conversation_id,role,content,origin) VALUES($1,'assistant',$2,$3)",[conversation.id,reply,origin]);
  refresh('/ai-tutor'); redirect(destination+'#reply');
}
export async function addTask(form:FormData) {
  const user=await requireUser(), title=field(form,'title',180), date=field(form,'date',10), kind=field(form,'kind',20);
  const dt=new Date(date+'T12:00:00Z');
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(dt.getTime()) || dt.toISOString().slice(0,10)!==date || !['practice','exam','interview','review'].includes(kind)) fail('/planner','Enter a title and a valid study date.');
  await query('INSERT INTO study_tasks(user_id,title,kind,due_at) VALUES($1,$2,$3,$4)',[user.id,title,kind,dt.toISOString()]);
  refresh('/planner'); redirect('/planner?message=Study+task+saved');
}
export async function updateTask(form:FormData) {
  const user=await requireUser(),id=field(form,'id',100),action=field(form,'action',20);
  if (action==='complete') await query('UPDATE study_tasks SET completed_at=now() WHERE id=$1 AND user_id=$2 AND completed_at IS NULL',[id,user.id]);
  else if (action==='tomorrow') await query("UPDATE study_tasks SET due_at=date_trunc('day',now())+interval '1 day 12 hours' WHERE id=$1 AND user_id=$2 AND completed_at IS NULL",[id,user.id]);
  else fail('/planner','Choose a task action.');
  refresh('/planner'); redirect('/planner?message=Planner+updated');
}
export async function saveGoal(form:FormData) {
  const user=await requireUser(),period=field(form,'period',8),target=Number(form.get('target'));
  if (!['daily','weekly'].includes(period) || !Number.isInteger(target) || target<1 || target>100) fail('/planner','Choose a goal between 1 and 100 tasks.');
  await query('INSERT INTO study_plans(user_id,period,target) VALUES($1,$2,$3) ON CONFLICT(user_id,period) DO UPDATE SET target=excluded.target',[user.id,period,target]);
  refresh('/planner'); redirect('/planner?message=Goal+updated');
}
export async function review(form:FormData) {
  const user=await requireUser(),id=field(form,'id',120),rating=Number(form.get('rating'));
  if (!Number.isInteger(rating)|| rating<1 || rating>5) fail('/revision','Choose a recall rating from 1 to 5.');
  await transaction(async tx=>{
    const record=await tx.query<{review_count:number}>('SELECT review_count FROM revision_schedules WHERE user_id=$1 AND problem_id=$2 AND due_at<=now() FOR UPDATE',[user.id,id]);
    if (!record.rows.length) return;
    const days=reviewInterval(rating,record.rows[0].review_count);
    await tx.query("UPDATE revision_schedules SET review_count=review_count+1,due_at=now()+$3::int*interval '1 day' WHERE user_id=$1 AND problem_id=$2",[user.id,id,days]);
    await tx.query('INSERT INTO revision_reviews(user_id,problem_id,rating) VALUES($1,$2,$3)',[user.id,id,rating]);
  });
  refresh('/revision'); redirect('/revision?message=Revision+queue+updated');
}
export async function startInterview(form:FormData) {
  const user=await requireUser(),id=field(form,'problem',100),minutes=Number(form.get('minutes'));
  if (![15,30,45].includes(minutes)) fail('/interviews','Choose a supported interview duration.');
  const rows=await query("INSERT INTO interview_sessions(user_id,problem_id,due_at) SELECT $1,id,now()+$3::int*interval '1 minute' FROM problems WHERE id=$2 AND kind='original' ON CONFLICT DO NOTHING RETURNING id",[user.id,id,minutes]);
  if (!rows.length) fail('/interviews','An interview is already active or the exercise is unavailable.');
  refresh('/interviews'); redirect('/interviews');
}
export async function finishInterview(form:FormData) {
  const user=await requireUser(),id=field(form,'id',100),reasoning=field(form,'reasoning',2000),complexity=field(form,'complexity',400),edge=field(form,'edge',400);
  if (!reasoning||!complexity||!edge) fail('/interviews','Complete all three reflection fields.');
  await query('UPDATE interview_sessions SET finished_at=now(),reasoning=$1,complexity=$2,edge_cases=$3 WHERE user_id=$4 AND id=$5 AND finished_at IS NULL',[reasoning,complexity,edge,user.id,id]);
  refresh('/interviews'); redirect('/interviews?message=Interview+reflection+saved');
}
export async function saveSettings(form:FormData) {
  const user=await requireUser(),language=field(form,'language',12),minutes=Number(form.get('minutes')),url=field(form,'leetcode',200),goal=field(form,'goal',250);
  if (!['Java','Python','C++'].includes(language) || !Number.isInteger(minutes) || minutes<5 || minutes>240 || !goal ||
     (url && !/^https:\/\/(?:www\.)?leetcode\.com\/u\/[A-Za-z0-9_-]+\/?$/.test(url))) fail('/settings','Check your study time, goal and LeetCode profile URL.');
  await transaction(async tx=>{
    await tx.query('INSERT INTO profiles(user_id,preferred_language,daily_minutes,leetcode_url,goal) VALUES($1,$2,$3,$4,$5) ON CONFLICT(user_id) DO UPDATE SET preferred_language=excluded.preferred_language,daily_minutes=excluded.daily_minutes,leetcode_url=excluded.leetcode_url,goal=excluded.goal',[user.id,language,minutes,url||null,goal]);
    await tx.query('INSERT INTO notification_preferences(user_id,in_app) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET in_app=excluded.in_app',[user.id,form.get('in_app')==='yes']);
  });
  refresh('/settings'); revalidatePath('/profile'); redirect('/settings?message=Preferences+saved');
}
