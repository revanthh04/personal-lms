export const languages = ['java', 'python', 'cpp'] as const
export type Language = typeof languages[number]
export const languageLabels: Record<Language, string> = {java: 'Java', python: 'Python', cpp: 'C++'}
export const progressLabels = {
  not_started: 'Not started', attempted: 'Attempted', stuck: 'Stuck', solved: 'Solved',
  needs_revision: 'Needs revision', mastered: 'Mastered',
} as const
export type ProgressStatus = keyof typeof progressLabels
export type WorkspaceProblem = {
  id: string; slug: string; title: string; description: string; kind: 'original' | 'external';
  topic_slug: string; topic_title: string; difficulty: string; estimated_minutes: number;
  starter_java: string; starter_python: string; starter_cpp: string;
}
export type SubmissionView = { id: string; language: Language; mode: string; status: string; created_at: string }
export type PublicCase = { stdin: string; expected_output: string }
export type CaseFeedback = { position: number; hidden: boolean; verdict: string; output: string }
export type ActionResult = { ok: boolean; message: string; feedback?: CaseFeedback[] }
