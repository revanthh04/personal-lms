import {afterAll,beforeAll,it,expect,vi} from 'vitest';
import {query,closeDatabase} from '@/lib/db';
import {classroomChange,adminChange} from '@/lib/classroom/actions';
import {submitClasswork} from '@/lib/classroom/student-actions';
import {rosterReport,reportCSV} from '@/lib/classroom/reports';
const identity=vi.hoisted(()=>({id:'teacher1',role:'teacher'}));
vi.mock('@/lib/auth',()=>({requireUser:async()=>identity}));
vi.mock('next/cache',()=>({revalidatePath:vi.fn()}));
vi.mock('next/navigation',()=>({redirect:(s:string)=>{throw new Error(s)},notFound:()=>{throw new Error('Forbidden')}}));
const pid='ky-checkpoint-counter';
const deadline=new Date(Date.now()+86400000).toISOString().slice(0,16);
function change(handler:(f:FormData)=>Promise<void>,values:Record<string,string>,successful=true){
 const f=new FormData();for(const [k,v] of Object.entries(values))f.set(k,v);
 return expect(handler(f)).rejects.toThrow(successful?'saved=1':'error=');
}
async function id(table:string){return (await query<{id:string}>('SELECT id FROM '+table))[0].id;}
function login(id:string,role:string){Object.assign(identity,{id,role});}
beforeAll(async()=>{
 vi.stubEnv('DATABASE_URL','');vi.stubEnv('PGLITE_DIR','memory://');
 for(const [id,role] of [['teacher1','teacher'],['teacher2','teacher'],['student1','student'],['student2','student'],['admin1','admin']]){
 await query('INSERT INTO users(id,email,name,password_hash,role) VALUES ($1,$2,$1,$3,$4)',[id,id+'@example.test','unused',role]);}
});
afterAll(async()=>{await closeDatabase();vi.unstubAllEnvs()});
it('enforces enrollment and ownership when assigning, submitting and grading classwork',async()=>{
 login('teacher1','teacher');
 await change(classroomChange,{action:'course',title:'Java studio',description:'DSA'});
 const course=await id('courses');
 await change(classroomChange,{action:'cohort',course,name:'Foundation'});
 const cohort=await id('cohorts');
 await change(classroomChange,{action:'enroll',cohort,email:'student1@example.test'});
 login('teacher2','teacher');
 await change(classroomChange,{action:'assignment',cohort,problem:pid,title:'Unauthorized',instructions:'',deadline},false);
 login('teacher1','teacher');
 await change(classroomChange,{action:'assignment',cohort,problem:pid,title:'Count values',instructions:'Trace your loop',deadline});
 const assignment=await id('assignments');
 login('student2','student');
 await change(submitClasswork,{action:'assignment',id:assignment,response:'stranger'},false);
 login('student1','student');
 await change(submitClasswork,{action:'assignment',id:assignment,response:'Loop with accumulator'});
 const submission=await id('assignment_submissions');
 login('teacher2','teacher');
 await change(classroomChange,{action:'grade',submission,score:'90',feedback:'unauthorized'},false);
 login('teacher1','teacher');
 await change(classroomChange,{action:'grade',submission,score:'90',feedback:'Good trace'});
 expect((await rosterReport('teacher1'))[0]).toMatchObject({assigned:1,submitted:1,average:'90.0'});
 expect(await rosterReport('teacher2')).toEqual([]);
 expect(reportCSV(await rosterReport('teacher1'))).toContain('student1@example.test');
});
it('enforces assessment start, single submission, attempt limits and answer persistence',async()=>{
 login('teacher1','teacher');const cohort=await id('cohorts');
 await change(classroomChange,{action:'assessment',cohort,title:'Loops test',deadline,duration_minutes:'10',max_attempts:'1',problems:pid});
 const assessment=await id('assessments');login('student1','student');
 await change(submitClasswork,{action:'begin',id:assessment});
 await change(submitClasswork,{action:'begin',id:assessment},false);
 const attempt=await id('assessment_attempts');
 await change(submitClasswork,{action:'finish',id:attempt,['answer_'+pid]:'Track each reading'});
 await change(submitClasswork,{action:'begin',id:assessment},false);
 expect(await query('SELECT response FROM assessment_answers WHERE attempt_id=$1',[attempt])).toEqual([{response:'Track each reading'}]);
});
it('authorizes admin imports, rejects unapproved sources and reuses canonical records',async()=>{
 const section=await id('roadmap_sections'),data={action:'import',rights:'yes',format:'json',section,records:''};
 const row={canonical_id:'ext-count',topic:'arrays',title:'Practice',difficulty:'Easy',source_url:'https://leetcode.com/problems/unique-test-example/'};
 data.records=JSON.stringify([row]);login('student1','student');
 await expect(adminChange(new FormData())).rejects.toThrow('Forbidden');
 login('admin1','admin');await change(adminChange,data);await change(adminChange,data);
 expect(await query('SELECT id FROM problems WHERE id=$1',[row.canonical_id])).toHaveLength(1);
 await change(adminChange,{...data,records:JSON.stringify([{...row,source_url:'https://unapproved.example/exercise'}])},false);
});
