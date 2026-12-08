import Link from "next/link";
import { NotebookPen } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";

type Note = { id: string; title: string; body: string; slug: string; updated_at: Date };
export default async function Notes({searchParams}: {searchParams: {q?: string; page?: string}}) {
  const user = await requireUser();
  const term = String(searchParams.q ?? "").trim().slice(0,160);
  const current = Math.max(1,Math.min(100000,Number.parseInt(searchParams.page ?? "1",10) || 1));
  const notes = await query<Note>(`SELECT n.id,n.title,n.body,p.slug,n.updated_at
    FROM user_notes n JOIN problems p ON p.id=n.problem_id
    WHERE n.user_id=$1 AND trim(n.body)<>'' AND (strpos(lower(n.title),lower($2))>0 OR strpos(lower(n.body),lower($2))>0)
    ORDER BY n.updated_at DESC,n.id LIMIT 21 OFFSET $3`, [user.id,term,(current-1)*20]);
  const pageLink = (num:number) => "/notes?"+new URLSearchParams({q:term,page:String(num)});
  return <section className="page"><header className="page-header"><div><p className="eyebrow">Practice journal</p>
    <h1>My notes</h1><p className="muted">Revisit your reasoning, edge cases, and questions.</p></div></header>
    <form method="get" className="form" style={{display:"flex",alignItems:"end",flexWrap:"wrap",gap:10,marginBottom:20}}>
      <label>Search notes<input name="q" defaultValue={term} maxLength={160} type="search"/></label><button className="button secondary">Search</button>
    </form>
    <div className="stack">{notes.slice(0,20).map(note=><article key={note.id} className="card">
      <small className="muted">Updated {new Date(note.updated_at).toISOString().slice(0,10)}</small><h2><Link href={"/problems/"+note.slug+"#practice-note"}>{note.title}</Link></h2>
      <p style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}>{note.body}</p></article>)}
      {!notes.length && <article className="card"><NotebookPen aria-hidden="true"/><h2>{term?"No matching notes":"Start your practice journal"}</h2>
      <p>{term?"Try another search or browse your notes.":"Open an exercise and save a practice note to see it here."}</p>
      <Link href={term?"/notes":"/problems"}>{term?"All notes":"Open problem library"}</Link></article>}</div>
    <nav aria-label="Notes pages" style={{display:"flex",gap:18,marginTop:16}}>{current>1&&<Link href={pageLink(current-1)}>Previous notes</Link>}
    {notes.length>20&&<Link href={pageLink(current+1)}>More notes</Link>}</nav></section>;
}
