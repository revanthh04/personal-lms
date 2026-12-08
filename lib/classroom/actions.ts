"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { transaction } from "@/lib/db";
import { requireRole } from "./access";
import { deadline, field, FormError, numberField } from "./input";
import { importCurriculum } from "./imports";

const teacherSections: Record<string,string> = {
  course:"courses", cohort:"courses", folder:"courses", lesson:"courses", enroll:"students", revision:"students",
  assignment:"assignments", grade:"assignments", assessment:"tests", mark:"tests", question:"question-bank", path:"courses", map:"courses"
};
const adminSections: Record<string,string> = { role:"users", roadmap:"curriculum", edit:"curriculum", import:"curriculum", source:"integrations", toggle:"integrations" };

function finish(path:string,error?: string):never {
  revalidatePath(path); revalidatePath("/classroom"); revalidatePath("/teacher"); revalidatePath("/admin");
  redirect(path + (error ? "?error="+encodeURIComponent(error) : "?saved=1"));
}
function message(error:unknown) {
  if(error instanceof FormError) return error.message;
  if(typeof error==="object" && error && "code" in error && error.code==="23505") return "That record already exists.";
  return "Could not save this change. Check the selected records and try again.";
}
type Row = {id:string};
type Tx = Parameters<Parameters<typeof transaction>[0]>[0];
async function must(tx:Tx,sql:string,args:unknown[]) {
  const result = await tx.query<Row>(sql,args);
  if(!result.rows.length) throw new FormError("This selection is unavailable or its deadline has passed.");
  return result.rows[0].id;
}
async function audit(tx:Tx,user:string,action:string,kind:string,id:string) {
  await tx.query("INSERT INTO audit_logs(actor_id,action,entity_type,entity_id) VALUES($1,$2,$3,$4)",[user,action,kind,id]);
}
function slug(text:string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,65) || "item";
}
export async function classroomChange(form:FormData) {
  const user=await requireRole("teacher");
  const action=field(form,"action");
  const page=teacherSections[action];
  if(!page) throw new FormError("Unknown action.");
  let error;
  try {
    await transaction(async tx=>{
      const value=(name:string,max=150)=>field(form,name,max);
      const course=()=>must(tx,"SELECT id FROM courses WHERE id=$1 AND teacher_id=$2",[value("course"),user.id]);
      const cohort=()=>must(tx,"SELECT h.id FROM cohorts h JOIN courses c ON c.id=h.course_id WHERE h.id=$1 AND c.teacher_id=$2",[value("cohort"),user.id]);
      let id="";
      if(action==="course") id=await must(tx,"INSERT INTO courses(teacher_id,title,description) VALUES($1,$2,$3) RETURNING id",[user.id,value("title"),field(form,"description",1500,false)]);
      if(action==="cohort") id=await must(tx,"INSERT INTO cohorts(course_id,name) VALUES($1,$2) RETURNING id",[await course(),value("name")]);
      if(action==="folder") id=await must(tx,"INSERT INTO lesson_folders(course_id,title) VALUES($1,$2) RETURNING id",[await course(),value("title")]);
      if(action==="lesson") {
        const cid=await course(), folder=field(form,"folder",150,false)||null;
        if(folder) await must(tx,"SELECT id FROM lesson_folders WHERE id=$1 AND course_id=$2",[folder,cid]);
        id=await must(tx,"INSERT INTO course_lessons(course_id,folder_id,title,body) VALUES($1,$2,$3,$4) RETURNING id",[cid,folder,value("title"),value("body",20000)]);
      }
      if(action==="enroll") {
        const cid=await cohort();
        const sid=await must(tx,"SELECT id FROM users WHERE role='student' AND email=$1",[value("email",254).toLowerCase()]);
        id=await must(tx,"INSERT INTO enrollments(cohort_id,user_id) VALUES($1,$2) RETURNING user_id AS id",[cid,sid]);
      }
      if(action==="revision") {
        const sid=await must(tx,"SELECT DISTINCT e.user_id AS id FROM enrollments e JOIN cohorts h ON h.id=e.cohort_id JOIN courses c ON c.id=h.course_id WHERE e.user_id=$1 AND c.teacher_id=$2",[value("student"),user.id]);
        const pid=await must(tx,"SELECT id FROM problems WHERE id=$1",[value("problem")]);
        const due=deadline(form);
        id=await must(tx,"INSERT INTO study_tasks(user_id,title,due_at,problem_id) VALUES($1,$2,$3,$4) RETURNING id",[sid,value("title"),due,pid]);
        await tx.query("INSERT INTO revision_schedules(user_id,problem_id,due_at) VALUES($1,$2,$3) ON CONFLICT(user_id,problem_id) DO UPDATE SET due_at=LEAST(revision_schedules.due_at,excluded.due_at)",[sid,pid,due]);
      }
      if(action==="assignment") id=await must(tx,"INSERT INTO assignments(cohort_id,problem_id,title,instructions,due_at) VALUES($1,$2,$3,$4,$5) RETURNING id",[await cohort(),value("problem"),value("title"),field(form,"instructions",6000,false),deadline(form)]);
      if(action==="grade") id=await must(tx,`UPDATE assignment_submissions s SET score=$1,feedback=$2,graded_at=now() FROM assignments a,cohorts h,courses c WHERE a.id=s.assignment_id AND h.id=a.cohort_id AND c.id=h.course_id AND c.teacher_id=$3 AND s.id=$4 RETURNING s.id`,[numberField(form,"score",0,100),value("feedback",3000),user.id,value("submission")]);
      if(action==="assessment") {
        const ids=[...new Set(form.getAll("problems").map(String))];
        if(!ids.length||ids.length>15) throw new FormError("Choose between one and fifteen original questions.");
        id=await must(tx,"INSERT INTO assessments(cohort_id,title,due_at,duration_minutes,max_attempts) VALUES($1,$2,$3,$4,$5) RETURNING id",[await cohort(),value("title"),deadline(form),numberField(form,"duration_minutes",1,300),numberField(form,"max_attempts",1,5)]);
        for(const [i,pid] of ids.entries()) await must(tx,"INSERT INTO assessment_questions(assessment_id,problem_id,position) SELECT $1,id,$3 FROM problems WHERE id=$2 AND kind='original' RETURNING problem_id AS id",[id,pid,i]);
      }
      if(action==="mark") id=await must(tx,`UPDATE assessment_attempts t SET score=$1,feedback=$2 FROM assessments a,cohorts h,courses c WHERE t.id=$3 AND t.submitted_at IS NOT NULL AND a.id=t.assessment_id AND h.id=a.cohort_id AND c.id=h.course_id AND c.teacher_id=$4 RETURNING t.id`,[numberField(form,"score",0,100),value("feedback",3000),value("attempt"),user.id]);
      if(action==="question") {
        if(form.get("rights")!=="yes") throw new FormError("Confirm authorship before publishing.");
        const title=value("title");
        id=await must(tx,"INSERT INTO problems(slug,title,description,topic_id,difficulty,kind) VALUES($1,$2,$3,$4,$5,'original') RETURNING id",[slug(title)+"-"+crypto.randomUUID().slice(0,8),title,value("description",10000),value("topic"),value("difficulty")]);
        await tx.query("INSERT INTO question_authors VALUES($1,$2,now())",[id,user.id]);
        for(const [i,hidden] of [false,true].entries()){
          const prefix=hidden?"private":"sample";
          const input=field(form,prefix+"_input",8000,false), output=field(form,prefix+"_output",8000,false);
          if(!output) throw new FormError("Provide the expected output for each case.");
          await tx.query("INSERT INTO problem_test_cases(problem_id,stdin,expected_output,is_hidden,position) VALUES($1,$2,$3,$4,$5)",[id,input,output,hidden,i]);
        }
      }
      if(action==="path") {
        const title=value("title");
        id=await must(tx,"INSERT INTO roadmaps(slug,title,description) VALUES($1,$2,$3) RETURNING id",[slug(title)+"-"+crypto.randomUUID().slice(0,8),title,field(form,"description",1500,false)]);
        await tx.query("INSERT INTO course_roadmaps(course_id,roadmap_id) VALUES($1,$2)",[await course(),id]);
        await tx.query("INSERT INTO roadmap_sections(roadmap_id,title) VALUES($1,'Course practice')",[id]);
      }
      if(action==="map") {
        const rid=await must(tx,"SELECT r.id FROM roadmaps r JOIN course_roadmaps cr ON cr.roadmap_id=r.id JOIN courses c ON c.id=cr.course_id WHERE c.teacher_id=$1 AND r.id=$2 FOR UPDATE OF r",[user.id,value("roadmap")]);
        id=await must(tx,"INSERT INTO roadmap_problems(roadmap_id,section_id,problem_id,position) SELECT $1,s.id,$2,COALESCE((SELECT MAX(p.position)+1 FROM roadmap_problems p WHERE p.section_id=s.id),0) FROM roadmap_sections s WHERE s.roadmap_id=$1 ORDER BY s.position LIMIT 1 RETURNING problem_id AS id",[rid,value("problem")]);
      }
      await audit(tx,user.id,"teacher."+action,page,id);
    });
  } catch(e){error=message(e);}
  finish("/teacher/"+page,error);
}
export async function adminChange(form:FormData) {
  const user=await requireRole("admin");
  const action=field(form,"action"),page=adminSections[action];
  if(!page) throw new FormError("Unknown action.");
  let error;
  try {
    const val=(name:string,max=150)=>field(form,name,max);
    await transaction(async tx=>{
      let id="";
      if(action==="role") {
        if(!["teacher","student"].includes(val("role"))) throw new FormError("Choose an available role.");
        id=await must(tx,"UPDATE users SET role=$1 WHERE id=$2 AND role IN ('student','teacher') AND id<>$3 RETURNING id",[val("role"),val("user"),user.id]);
      }
      if(action==="roadmap") {
        id=await must(tx,"INSERT INTO roadmaps(slug,title,description) VALUES($1,$2,$3) RETURNING id",[slug(val("slug")),val("title"),field(form,"description",1500,false)]);
        await tx.query("INSERT INTO roadmap_sections(roadmap_id,title) VALUES($1,$2)",[id,val("section")]);
      }
      if(action==="edit") id=await must(tx,"UPDATE roadmaps SET title=$1,description=$2 WHERE id=$3 RETURNING id",[val("title"),field(form,"description",1500,false),val("roadmap")]);
      if(action==="source") {
        let parsed:URL;
        try{parsed=new URL(val("base_url",500));}catch{throw new FormError("Enter an HTTPS source origin.");}
        if(parsed.protocol!=="https:"||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=="/") throw new FormError("Enter an HTTPS origin without credentials or a path.");
        id=await must(tx,"INSERT INTO integration_connections(name,base_url,created_by) VALUES($1,$2,$3) RETURNING id",[val("name"),parsed.origin,user.id]);
      }
      if(action==="toggle") id=await must(tx,"UPDATE integration_connections SET enabled=NOT enabled WHERE id=$1 RETURNING id",[val("source")]);
      if(action==="import") id=await importCurriculum(tx,user.id,form);
      await audit(tx,user.id,"admin."+action,page,id);
    });
  }catch(e){error=message(e);}
  finish("/admin/"+page,error);
}
