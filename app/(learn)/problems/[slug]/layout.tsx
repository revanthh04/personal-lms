import {requireUser} from "@/lib/auth";
import {query} from "@/lib/db";
import {trackStudy} from "@/lib/study-session";
export default async function Layout({params,children}:{params:{slug:string};children:React.ReactNode}){
  const user=await requireUser();
  const [active]=await query<{title:string}>("SELECT p.title FROM study_intervals s JOIN problems p ON p.id=s.problem_id WHERE s.user_id=$1 AND ended_at IS NULL AND started_at>=now()-interval '2 hours'",[user.id]);
  return <>{children}<section className="card"><h2>Practice timer</h2><p>{active?"Tracking "+active.title+". Finish to record this session.":"Start when you begin focused work. Unfinished sessions expire after two hours."}</p><form action={trackStudy.bind(null,params.slug,active?"finish":"start")}><button className="button secondary">{active?"Finish practice session":"Start practice timer"}</button></form></section></>;
}
