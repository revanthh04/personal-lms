import {query} from '@/lib/db';

export type PathSummary={id:string;slug:string;title:string;description:string;source_url:string|null;total:number;solved:number;sections:number};
export type ProblemRow={id:string;slug:string;title:string;description:string;topic:string;topic_slug:string;difficulty:string;kind:string;status:string;estimated_minutes:number};
export const finished=['solved','mastered'];
export const readable=(s:string)=>s.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase());
export const percent=(done:number,total:number)=>total?Math.round(100*done/total):0;
export async function listPaths(userId:string|null){
  return query<PathSummary>(`SELECT r.id,r.slug,r.title,r.description,r.source_url,count(DISTINCT rp.problem_id)::int AS total,
    count(DISTINCT rp.problem_id) FILTER(WHERE p.status IN ('solved','mastered'))::int AS solved,
    count(DISTINCT rs.id)::int AS sections FROM roadmaps r
    LEFT JOIN roadmap_sections rs ON rs.roadmap_id=r.id
    LEFT JOIN roadmap_problems rp ON rp.section_id=rs.id AND rp.roadmap_id=r.id
    LEFT JOIN user_problem_progress p ON p.problem_id=rp.problem_id AND p.user_id=$1
    GROUP BY r.id ORDER BY (r.slug='striver-a2z') DESC,r.title`, [userId]);
}

const problemSelect=`SELECT p.id,p.slug,p.title,p.description,p.kind,p.difficulty,p.estimated_minutes,
  t.title AS topic,t.slug AS topic_slug,coalesce(up.status,'not_started') AS status
  FROM problems p JOIN topics t ON t.id=p.topic_id
  LEFT JOIN user_problem_progress up ON up.problem_id=p.id AND up.user_id=$1`;

export type LibraryFilter={q?:string;difficulty?:string;topic?:string;status?:string;page?:string};
export async function getLibrary(userId:string,filters:LibraryFilter){
  const pageSize=15;
  const search=(filters.q??'').slice(0,120);
  const values=[userId,search,filters.difficulty||'',filters.topic||'',filters.status||''];
  const filtered=problemSelect+` WHERE ($2='' OR strpos(lower(p.title || ' ' || t.title),lower($2))>0)
    AND ($3='' OR p.difficulty=$3) AND ($4='' OR t.slug=$4) AND ($5='' OR coalesce(up.status,'not_started')=$5)`;
  const [{n:total}]=await query<{n:number}>(`SELECT count(*)::int n FROM (${filtered}) q`,values);
  const pages=Math.max(1,Math.ceil(total/pageSize));
  const requested=Number(filters.page);
  const page=Number.isSafeInteger(requested)?Math.max(1,Math.min(pages,requested)):1;
  const rows=await query<ProblemRow>(filtered+` ORDER BY CASE p.difficulty WHEN 'Easy' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,t.title,p.title LIMIT $6 OFFSET $7`,[...values,pageSize,(page-1)*pageSize]);
  return {rows,total,pages,page};
}
export async function overview(userId:string){
  const [row]=await query<{solved:number;verified:number;attempted:number;review:number;notes:number}>(`
    SELECT count(*) FILTER(WHERE status IN ('solved','mastered'))::int solved,
      count(*) FILTER(WHERE status IN ('solved','mastered') AND verification='verified')::int verified,
      count(*) FILTER(WHERE status IN ('attempted','stuck'))::int attempted,
      (SELECT count(*)::int FROM revision_schedules WHERE user_id=$1 AND due_at<=now()) review,
      (SELECT count(*)::int FROM user_notes WHERE user_id=$1) notes
    FROM user_problem_progress WHERE user_id=$1`,[userId]);
  return row;
}
export async function nextFoundation(userId:string){
  const [row]=await query<ProblemRow>(problemSelect+` JOIN roadmap_problems rp ON rp.problem_id=p.id
    JOIN roadmaps r ON r.id=rp.roadmap_id JOIN roadmap_sections rs ON rs.id=rp.section_id
    WHERE r.slug='striver-a2z' AND coalesce(up.status,'not_started') NOT IN ('solved','mastered')
    ORDER BY rs.position,rp.position LIMIT 1`,[userId]);
  return row;
}
export async function byTopic(userId:string){
  return query<{slug:string;title:string;total:number;solved:number;attempted:number;verified:number}>(`
    SELECT t.slug,t.title,count(p.id)::int total,count(p.id) FILTER(WHERE up.status IN ('solved','mastered'))::int solved,
    count(p.id) FILTER(WHERE up.status IN ('attempted','stuck'))::int attempted,
    count(p.id) FILTER(WHERE up.status IN ('solved','mastered') AND up.verification='verified')::int verified
    FROM topics t JOIN problems p ON p.topic_id=t.id LEFT JOIN user_problem_progress up ON up.problem_id=p.id AND up.user_id=$1
    GROUP BY t.id ORDER BY solved DESC,attempted DESC,t.title`,[userId]);
}
export async function firstCompletions(userId:string){
  return query<{day:string;solved:number}>(`
    WITH days AS (SELECT generate_series((now() AT TIME ZONE 'UTC')::date-6,(now() AT TIME ZONE 'UTC')::date,'1 day'::interval)::date AS day)
    SELECT to_char(d.day,'YYYY-MM-DD') AS day,count(up.problem_id)::int solved FROM days d
    LEFT JOIN user_problem_progress up ON up.user_id=$1 AND (up.completed_at AT TIME ZONE 'UTC')::date=d.day
    GROUP BY d.day ORDER BY d.day`,[userId]);
}

export async function roadmapDetail(userId:string, slug:string) {
  const [path] = await query<{id:string;title:string;description:string;source_url:string|null}>(
    'SELECT id,title,description,source_url FROM roadmaps WHERE slug=$1',[slug]);
  if (!path) return null;
  const sections = await query<{id:string;title:string}>(
    'SELECT id,title FROM roadmap_sections WHERE roadmap_id=$1 ORDER BY position',[path.id]);
  const rows = await query<ProblemRow & {section_id:string}>(problemSelect.replace('SELECT p.id','SELECT rp.section_id,p.id')+
    ' JOIN roadmap_problems rp ON rp.problem_id=p.id WHERE rp.roadmap_id=$2 ORDER BY rp.position',[userId,path.id]);
  return {path,sections,rows};
}
export async function topicDetail(userId:string, slug:string) {
  const [topic]=await query<{id:string;title:string;description:string}>('SELECT id,title,description FROM topics WHERE slug=$1',[slug]);
  if (!topic) return null;
  const [lessons,requirements,rows]=await Promise.all([
    query<{id:string;title:string;body:string}>('SELECT id,title,body FROM lessons WHERE topic_id=$1 ORDER BY position',[topic.id]),
    query<{title:string;slug:string}>('SELECT t.title,t.slug FROM topic_prerequisites r JOIN topics t ON r.prerequisite_id=t.id WHERE r.topic_id=$1 ORDER BY t.title',[topic.id]),
    query<ProblemRow>(problemSelect+' WHERE t.id=$2 ORDER BY p.kind DESC,p.title',[userId,topic.id])]);
  return {topic,lessons,requirements,rows};
}
