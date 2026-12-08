"use server";
import { requireRole } from "./access";
import { FormError,field } from "./input";
import { transaction } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function submitClasswork(form:FormData) {
  const user=await requireRole("student");
  let error:string|undefined;
  try{
    const action=field(form,"action");
    await transaction(async tx=>{
      const id=field(form,"id");
      if(action==="assignment"){
        const result=await tx.query(`INSERT INTO assignment_submissions(assignment_id,user_id,response)
          SELECT a.id,$2,$3 FROM assignments a JOIN enrollments e ON e.cohort_id=a.cohort_id AND e.user_id=$2
          WHERE a.id=$1 AND a.due_at>now() ON CONFLICT DO NOTHING RETURNING id`,[id,user.id,field(form,"response",30000)]);
        if(!result.rows.length)throw new FormError("The assignment is closed, already submitted, or unavailable.");
      }else if(action==="begin"){
        const assessment=(await tx.query<{max_attempts:number}>(`SELECT a.max_attempts FROM assessments a JOIN enrollments e ON e.cohort_id=a.cohort_id
          WHERE a.id=$1 AND e.user_id=$2 AND a.due_at>now() FOR UPDATE OF a`,[id,user.id])).rows[0];
        if(!assessment)throw new FormError("The assessment is unavailable.");
        const [history]=(await tx.query<{total:number;active:boolean}>(`SELECT count(*)::int AS total,coalesce(bool_or(submitted_at IS NULL AND expires_at>now()),false) AS active
          FROM assessment_attempts WHERE assessment_id=$1 AND user_id=$2`,[id,user.id])).rows;
        if(history.active)throw new FormError("An attempt is already in progress.");
        if(history.total>=assessment.max_attempts)throw new FormError("Attempt limit reached.");
        await tx.query(`INSERT INTO assessment_attempts(assessment_id,user_id,attempt_number,expires_at)
          SELECT id,$2,$3,least(due_at,now()+duration_minutes*interval '1 minute') FROM assessments WHERE id=$1`,[id,user.id,history.total+1]);
      }else if(action==="finish"){
        const attempt=(await tx.query<{assessment_id:string}>(`UPDATE assessment_attempts t SET submitted_at=now()
          FROM assessments a,enrollments e WHERE t.id=$1 AND t.user_id=$2 AND a.id=t.assessment_id AND e.cohort_id=a.cohort_id AND e.user_id=$2
          AND t.expires_at>now() AND a.due_at>now() AND t.submitted_at IS NULL RETURNING t.assessment_id`,[id,user.id])).rows[0];
        if(!attempt)throw new FormError("This attempt has expired, finished, or is unavailable.");
        const questions=(await tx.query<{problem_id:string}>("SELECT problem_id FROM assessment_questions WHERE assessment_id=$1",[attempt.assessment_id])).rows;
        for(const q of questions) await tx.query("INSERT INTO assessment_answers(attempt_id,problem_id,response) VALUES($1,$2,$3)",[id,q.problem_id,field(form,"answer_"+q.problem_id,30000)]);
      }else throw new FormError("Unknown classroom action.");
    });
  }catch(e){error=e instanceof FormError?e.message:"Unable to save this submission. Please try again.";}
  revalidatePath("/classroom");revalidatePath("/teacher/assignments");revalidatePath("/teacher/tests");
  redirect("/classroom"+(error?"?error="+encodeURIComponent(error):"?saved=1"));
}
