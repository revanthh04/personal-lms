import {existsSync} from 'node:fs'
import path from 'node:path'
import {notFound} from 'next/navigation'
import {requireUser} from '@/lib/auth'
import {query} from '@/lib/db'
import {getJudgeConfig} from '@/lib/workspace/judge'
import type {Language, ProgressStatus, PublicCase, SubmissionView, WorkspaceProblem} from '@/lib/workspace/types'
import {Workspace} from './workspace'
import './workspace.css'

export default async function ProblemPage({params}:{params:{slug:string}}) {
  const user = await requireUser()
  const [problem] = await query<WorkspaceProblem>(`SELECT p.*,t.slug AS topic_slug,t.title AS topic_title
    FROM problems p JOIN topics t ON p.topic_id=t.id WHERE p.slug=$1`,[params.slug])
  if (!problem) notFound()
  const scope = [user.id,problem.id]
  const [sources,cases,drafts,notes,progress,bookmarks,history,prerequisites,profiles] = await Promise.all([
    query<{name:string;url:string}>('SELECT name,url FROM problem_sources WHERE problem_id=$1 ORDER BY name',[problem.id]),
    query<PublicCase>('SELECT stdin,expected_output FROM problem_test_cases WHERE problem_id=$1 AND NOT is_hidden ORDER BY position LIMIT 12',[problem.id]),
    query<{language:Language;code:string}>('SELECT language,code FROM code_drafts WHERE user_id=$1 AND problem_id=$2',scope),
    query<{body:string}>('SELECT body FROM user_notes WHERE user_id=$1 AND problem_id=$2',scope),
    query<{status:ProgressStatus;confidence:number|null;verification:string}>('SELECT status,confidence,verification FROM user_problem_progress WHERE user_id=$1 AND problem_id=$2',scope),
    query('SELECT 1 FROM bookmarks WHERE user_id=$1 AND problem_id=$2',scope),
    query<SubmissionView>(`SELECT id,language,mode,status,created_at FROM code_submissions WHERE user_id=$1 AND problem_id=$2 ORDER BY created_at DESC LIMIT 20`,scope),
    query<{title:string;slug:string}>(`SELECT t.title,t.slug FROM topics t JOIN topic_prerequisites tp ON t.id=tp.prerequisite_id WHERE tp.topic_id=(SELECT topic_id FROM problems WHERE id=$1) ORDER BY t.title`,[problem.id]),
    query<{preferred_language:string}>('SELECT preferred_language FROM profiles WHERE user_id=$1',[user.id]),
  ])
  const preferred = profiles[0]?.preferred_language?.toLowerCase()
  return <Workspace key={problem.id} problem={problem} sources={sources.filter(source=>/^https:\/\//i.test(source.url))}
    cases={cases} drafts={drafts} note={notes[0]?.body || ''} progress={progress[0]} bookmarked={bookmarks.length>0}
    history={history.map(row=>({...row,created_at:new Date(row.created_at).toISOString()}))}
    prerequisites={prerequisites} preferred={preferred === 'python' ? 'python' : ['c++','cpp'].includes(preferred) ? 'cpp' : 'java'}
    monacoAvailable={existsSync(path.join(process.cwd(),'public/vendor/monaco/vs/loader.js'))} judgeAvailable={Boolean(getJudgeConfig())}/>
}
