import { query } from '@/lib/db';
import { recommend, type Candidate } from './model';

export async function learningProfile(userId: string) {
  const [profile] = await query<{preferred_language:string;daily_minutes:number;leetcode_url:string|null;skill_level:string;goal:string}>(
    'SELECT preferred_language,daily_minutes,leetcode_url,skill_level,goal FROM profiles WHERE user_id=$1',[userId]);
  return profile || {preferred_language:'Java',daily_minutes:30,leetcode_url:'',skill_level:'Beginner',goal:'Implement DSA solutions independently'};
}

export async function practiceQueue(userId: string, minutes: number, limit = 5) {
  const candidates = await query<Candidate>(`
    WITH history AS (
      SELECT p.topic_id,
        SUM(g.wrong_attempts)::int AS errors,
        COUNT(*) FILTER (WHERE g.verification='verified' AND g.status IN ('solved','mastered'))::int AS verified
      FROM user_problem_progress g JOIN problems p ON p.id=g.problem_id
      WHERE g.user_id=$1 GROUP BY p.topic_id
    )
    SELECT p.id,p.slug,p.title,p.topic_id,t.title AS topic,p.difficulty,p.estimated_minutes,
      COALESCE(g.status,'not_started') AS status,g.confidence,
      COALESCE(g.wrong_attempts,0) AS wrong_attempts,COALESCE(g.verification='verified',false) AS verified,
      COALESCE(r.due_at<=now(),false) AS due, COALESCE(h.errors,0) AS topic_errors,COALESCE(h.verified,0) AS topic_verified,
      EXISTS (SELECT 1 FROM topic_prerequisites dep LEFT JOIN history ph ON ph.topic_id=dep.prerequisite_id
        WHERE dep.topic_id=p.topic_id AND COALESCE(ph.verified,0)=0
        AND NOT EXISTS (SELECT 1 FROM problems pp JOIN user_problem_progress gp ON gp.problem_id=pp.id
          WHERE pp.topic_id=dep.prerequisite_id AND gp.user_id=$1 AND gp.status IN ('solved','mastered') AND gp.confidence>=3)
      ) AS blocked
    FROM problems p JOIN topics t ON t.id=p.topic_id
    LEFT JOIN user_problem_progress g ON g.problem_id=p.id AND g.user_id=$1
    LEFT JOIN revision_schedules r ON r.problem_id=p.id AND r.user_id=$1
    LEFT JOIN history h ON h.topic_id=p.topic_id
  `,[userId]);
  return recommend(candidates,minutes,limit);
}
export async function tutorContext(userId: string, slug?: string) {
  const profile = await learningProfile(userId);
  const queue = await practiceQueue(userId,profile.daily_minutes,1);
  const [problem] = slug ? await query<{id:string;slug:string;title:string;topic:string;kind:string;description:string}>(
    'SELECT p.id,p.slug,p.title,p.kind,p.description,t.title AS topic FROM problems p JOIN topics t ON t.id=p.topic_id WHERE p.slug=$1',[slug]) : [];
  return {profile,problem,recommendation:queue[0] ? 'Suggested practice: '+queue[0].title+'. '+queue[0].reason : ''};
}
export function formatDay(value: Date|string) {
  return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value));
}
