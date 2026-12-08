'use server'
import {revalidatePath} from 'next/cache'
import {requireUser} from '@/lib/auth'
import {query, transaction} from '@/lib/db'
import {getJudgeConfig, judgeCase, type JudgeCase} from './judge'
import {languages, progressLabels, type ActionResult, type CaseFeedback, type Language, type ProgressStatus} from './types'

function invalidate(slug: string) {
  for (const page of ['/dashboard','/analytics','/problems','/roadmaps','/notes','/revision','/practice','/profile','/planner','/problems/' + slug]) revalidatePath(page)
  revalidatePath('/roadmaps/[slug]', 'page')
  revalidatePath('/topics/[slug]', 'page')
}
async function problemFor(slug: string) {
  if (typeof slug !== 'string' || slug.length > 180) return undefined
  return (await query<{id: string; title: string; kind: string}>('SELECT id,title,kind FROM problems WHERE slug=$1', [slug]))[0]
}
function fail(message: string): ActionResult { return {ok:false,message} }
function validText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && !value.includes('\u0000') && Buffer.byteLength(value) <= limit
}
export async function saveDraft(slug: string, language: Language, code: string): Promise<ActionResult> {
  const user = await requireUser()
  if (!languages.includes(language) || !validText(code,32768)) return fail('Select a supported language and keep your draft under 32 KB.')
  const problem = await problemFor(slug)
  if (!problem) return fail('Exercise unavailable.')
  await query(`INSERT INTO code_drafts(user_id,problem_id,language,code) VALUES($1,$2,$3,$4)
    ON CONFLICT(user_id,problem_id,language) DO UPDATE SET code=excluded.code,updated_at=now()`, [user.id,problem.id,language,code])
  revalidatePath('/problems/' + slug)
  return {ok:true,message:'Draft saved.'}
}
export async function saveNote(slug: string, body: string): Promise<ActionResult> {
  const user = await requireUser()
  if (!validText(body,16000)) return fail('Keep your note under 16 KB.')
  const problem = await problemFor(slug)
  if (!problem) return fail('Exercise unavailable.')
  await query(`INSERT INTO user_notes(user_id,problem_id,title,body) VALUES($1,$2,$3,$4)
    ON CONFLICT(user_id,problem_id) DO UPDATE SET body=excluded.body,updated_at=now()`, [user.id,problem.id,problem.title,body])
  revalidatePath('/notes')
  revalidatePath('/problems/' + slug)
  return {ok:true,message:'Note saved.'}
}
export async function saveProgress(slug: string, status: ProgressStatus, confidence: number): Promise<ActionResult> {
  const user = await requireUser()
  if (!Object.hasOwn(progressLabels,status) || !Number.isInteger(confidence) || confidence<1 || confidence>5) return fail('Choose a valid progress status and confidence.')
  const problem = await problemFor(slug)
  if (!problem) return fail('Exercise unavailable.')
  if (status === 'mastered') {
    const verified = await query('SELECT 1 FROM revision_schedules r WHERE r.user_id=$1 AND r.problem_id=$2 AND r.review_count>=1 AND EXISTS (SELECT 1 FROM code_submissions s WHERE s.user_id=r.user_id AND s.problem_id=r.problem_id AND s.mode=\'evaluate\' AND s.status=\'passed\')',[user.id,problem.id])
    if (!verified.length) return fail('Mastery requires a verified evaluation and a completed revision.')
  }
  await transaction(async tx => {
    await tx.query(`INSERT INTO user_problem_progress(user_id,problem_id,status,confidence,attempts,completed_at,verification)
      VALUES ($1,$2,$3,$4,CASE WHEN $3='not_started' THEN 0 ELSE 1 END,CASE WHEN $3 IN ('solved','mastered') THEN now() END,'manual')
      ON CONFLICT(user_id,problem_id) DO UPDATE SET status=excluded.status,confidence=excluded.confidence,
      attempts=greatest(user_problem_progress.attempts,excluded.attempts),
      completed_at=coalesce(user_problem_progress.completed_at,excluded.completed_at),updated_at=now()`,[user.id,problem.id,status,confidence])
    if (status === 'needs_revision') {
      await tx.query('INSERT INTO revision_schedules(user_id,problem_id,due_at) VALUES ($1,$2,now()) ON CONFLICT(user_id,problem_id) DO UPDATE SET due_at=least(revision_schedules.due_at,now())',[user.id,problem.id])
    }
  })
  invalidate(slug)
  return {ok:true,message:'Progress saved.'}
}
export async function saveBookmark(slug: string, enabled: boolean): Promise<ActionResult> {
  const user = await requireUser()
  if (typeof enabled !== 'boolean') return fail('Invalid bookmark.')
  const problem = await problemFor(slug)
  if (!problem) return fail('Exercise unavailable.')
  if (enabled) {
    await transaction(async tx => {
      await tx.query('INSERT INTO bookmarks(user_id,problem_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[user.id,problem.id])
      await tx.query('INSERT INTO revision_schedules(user_id,problem_id,due_at) VALUES($1,$2,now()) ON CONFLICT DO NOTHING',[user.id,problem.id])
    })
  } else {
    await query('DELETE FROM bookmarks WHERE user_id=$1 AND problem_id=$2',[user.id,problem.id])
  }
  invalidate(slug)
  return {ok:true,message:enabled?'Bookmarked and added to revision.':'Bookmark removed. Your revision history is preserved.'}
}
export async function runCode(slug: string, language: Language, code: string, mode: 'run'|'evaluate', stdin='', expected=''): Promise<ActionResult> {
  const user = await requireUser()
  if (!languages.includes(language) || !['run','evaluate'].includes(mode) || !validText(code,32768) || !code.trim() || !validText(stdin,8192) || !validText(expected,8192)) return fail('Check your source and test input sizes. Source limit is 32 KB and each test field is limited to 8 KB.')
  const problem = await problemFor(slug)
  if (!problem || problem.kind !== 'original') return fail('Execution is available for original exercises only.')
  const config = getJudgeConfig()
  if (!config) return fail('The isolated runner is offline. You can still save your draft.')
  const cases: JudgeCase[] = mode === 'run' ? [{position:0,is_hidden:false,stdin,expected_output:expected}]
    : await query<JudgeCase>('SELECT position,is_hidden,stdin,expected_output FROM problem_test_cases WHERE problem_id=$1 ORDER BY position LIMIT 13',[problem.id])
  if (mode === 'evaluate' && (cases.length>12 || !cases.some(t=>t.is_hidden) || !cases.some(t=>!t.is_hidden))) return fail('This exercise needs a reviewed public and private test suite before evaluation.')
  const submissionId = await transaction(async tx => {
    const quota = await tx.query(`INSERT INTO workspace_run_quota(user_id,window_start,used) VALUES($1,now(),1)
      ON CONFLICT(user_id) DO UPDATE SET used=CASE WHEN workspace_run_quota.window_start <= now()-interval '1 hour' THEN 1 ELSE workspace_run_quota.used+1 END,
      window_start=CASE WHEN workspace_run_quota.window_start <= now()-interval '1 hour' THEN now() ELSE workspace_run_quota.window_start END
      WHERE workspace_run_quota.used<20 OR workspace_run_quota.window_start<=now()-interval '1 hour' RETURNING used`, [user.id])
    if (!quota.rows.length) return null
    return (await tx.query<{id:string}>(`INSERT INTO code_submissions(user_id,problem_id,language,code,mode,status) VALUES($1,$2,$3,$4,$5,'pending') RETURNING id`,[user.id,problem.id,language,code,mode])).rows[0].id
  })
  if (!submissionId) return fail('Your hourly limit of 20 runs has been reached.')
  let feedback: CaseFeedback[]
  try {
    feedback = []
    for (const test of cases) feedback.push(await judgeCase(config,language,code,test))
  } catch {
    await query("UPDATE code_submissions SET status='unavailable',completed_at=now() WHERE id=$1",[submissionId])
    revalidatePath('/problems/' + slug)
    return fail('The runner could not complete this request. Your learning scores were preserved.')
  }
  const passed = feedback.every(item=>item.verdict==='Passed')
  await transaction(async tx=>{
    for (const result of feedback) {
      await tx.query('INSERT INTO submission_results(submission_id,case_position,is_hidden,verdict,output) VALUES($1,$2,$3,$4,$5)',[submissionId,result.position,result.hidden,result.verdict,result.output.replaceAll('\u0000','')])
    }
    await tx.query('UPDATE code_submissions SET status=$2, completed_at=now() WHERE id=$1',[submissionId,passed?'passed':'failed'])
    if (mode === 'evaluate') {
      await tx.query(`INSERT INTO user_problem_progress(user_id,problem_id,status,attempts,wrong_attempts,completed_at,verification)
        VALUES($1,$2,CASE WHEN $3 THEN 'solved' ELSE 'attempted' END,1,CASE WHEN $3 THEN 0 ELSE 1 END,CASE WHEN $3 THEN now() END,CASE WHEN $3 THEN 'verified' ELSE 'manual' END)
        ON CONFLICT(user_id,problem_id) DO UPDATE SET status=CASE WHEN user_problem_progress.status='mastered' THEN 'mastered' WHEN $3 THEN 'solved' WHEN user_problem_progress.status='not_started' THEN 'attempted' ELSE user_problem_progress.status END,
        attempts=user_problem_progress.attempts+1,wrong_attempts=user_problem_progress.wrong_attempts+excluded.wrong_attempts,
        verification=CASE WHEN $3 THEN 'verified' ELSE user_problem_progress.verification END,
        completed_at=coalesce(user_problem_progress.completed_at,excluded.completed_at),updated_at=now()`, [user.id,problem.id,passed])
    }
  })
  invalidate(slug)
  return {ok:true,message:mode==='evaluate' && passed?'All evaluation cases passed. Verified solve recorded.':passed?'Your test passed.':'Review the test results.',feedback}
}
