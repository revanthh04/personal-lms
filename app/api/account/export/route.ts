import {getUser} from "@/lib/auth";
import {transaction} from "@/lib/db";
export const dynamic="force-dynamic";
const sections=[
  "profiles","user_problem_progress","code_drafts","code_submissions","user_notes","bookmarks",
  "study_intervals","study_plans","study_tasks","revision_schedules","revision_reviews","interview_sessions","notification_preferences",
  "tutor_conversations","ai_usage","enrollments","assignment_submissions","assessment_attempts"
] as const;
export async function GET(){
  const user=await getUser();
  if(!user) return new Response("Sign in required",{status:401});
  const data=await transaction(async tx=>{
    const result:Record<string,unknown>={account:user,exported_at:new Date().toISOString()};
    for(const name of sections) result[name]=(await tx.query("SELECT * FROM "+name+" WHERE user_id=$1",[user.id])).rows;
    result.tutor_messages=(await tx.query("SELECT m.* FROM tutor_messages m JOIN tutor_conversations c ON c.id=m.conversation_id WHERE c.user_id=$1",[user.id])).rows;
    result.assessment_answers=(await tx.query("SELECT a.* FROM assessment_answers a JOIN assessment_attempts t ON t.id=a.attempt_id WHERE t.user_id=$1",[user.id])).rows;
    result.submission_results=(await tx.query("SELECT r.* FROM submission_results r JOIN code_submissions s ON s.id=r.submission_id WHERE s.user_id=$1",[user.id])).rows;
    return result;
  });
  return Response.json(data,{headers:{"Cache-Control":"private, no-store","Content-Disposition":'attachment; filename="personal-lms-export.json"'}});
}
