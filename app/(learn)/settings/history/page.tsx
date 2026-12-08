import {requireUser} from "@/lib/auth";
import {transaction} from "@/lib/db";
import {historySchema} from "@/lib/history";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
async function importHistory(form:FormData) {
  "use server";
  const user=await requireUser(), raw=form.get("history");
  let parsed;
  try {if(typeof raw!=="string"||raw.length>48000)throw Error();parsed=historySchema.parse(JSON.parse(raw));}
  catch{redirect("/settings/history?result=invalid");}
  const accepted=await transaction(async tx=>{
    const {rows}=await tx.query<{id:string;slug:string}>("SELECT id,slug FROM problems WHERE kind='external' AND slug=ANY($1::text[])",[parsed.map(r=>r.slug)]);
    if(rows.length!==parsed.length)return false;
    const ids=new Map(rows.map(r=>[r.slug,r.id]));
    for(const row of parsed) await tx.query(`INSERT INTO user_problem_progress(user_id,problem_id,status,verification,completed_at,attempts)
      VALUES($1,$2,'solved','imported',$3::date,1) ON CONFLICT(user_id,problem_id) DO UPDATE SET
      status='solved',verification='imported',completed_at=coalesce(user_problem_progress.completed_at,excluded.completed_at),updated_at=now()
      WHERE user_problem_progress.verification<>'verified' AND user_problem_progress.status NOT IN ('solved','mastered')`,[user.id,ids.get(row.slug),row.completedOn]);
    return true;
  });
  for(const p of ["/analytics","/dashboard","/problems","/roadmaps","/practice","/profile"])revalidatePath(p);
  redirect("/settings/history?result="+(accepted?"ok":"unknown"));
}
export default function Page({searchParams}:{searchParams:{result?:string}}){
  return <div className="page"><h1>Import solution history</h1><p>Paste up to 200 external problem records. Use the slug from each PERSONAL LMS problem URL and your actual completion date. Existing solves are preserved.</p>
  <form className="card form" action={importHistory}><label>History JSON<textarea name="history" required rows={7} maxLength={48000} placeholder={'[{"slug":"find-pivot-index","completedOn":"2026-11-30"}]'}/></label><button className="button">Import my history</button></form>
  {searchParams.result&&<p role="status">{{ok:"History imported. These solves are labeled imported.",invalid:"Check the JSON fields, unique slugs and dates.",unknown:"Every slug must match an external problem in the library."}[searchParams.result]}</p>}</div>;
}
