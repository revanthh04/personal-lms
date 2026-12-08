import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { closeDatabase, query, ready, transaction } from "../../lib/db";

describe.sequential("PostgreSQL schema and disk persistence", () => {
  let dir: string;
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "personal-lms-data-test-"));
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("PGLITE_DIR", dir);
    await ready();
  }, 30000);
  afterAll(async () => {
    await closeDatabase();
    vi.unstubAllEnvs();
    if (dir) await rm(dir, {recursive:true,force:true});
  });
  it("seeds original tests only for original exercises and starts with no activity", async () => {
    expect(await query("select * from users")).toHaveLength(0);
    const bad = await query("select p.id from problems p where (p.kind='original') <> exists(select 1 from problem_test_cases t where t.problem_id=p.id)");
    expect(bad).toEqual([]);
    expect((await query("select id from topics")).length).toBeGreaterThan(0);
    expect(await query("select id from roadmaps where slug='striver-a2z'")).toHaveLength(1);
  });
  it("rolls back the entire unit of work after a constraint failure", async () => {
    await expect(transaction(async tx => {
      await tx.query("insert into topics(id,slug,title) values('rollback','rollback','Temporary')");
      await tx.query("insert into topic_prerequisites values('rollback','rollback')");
    })).rejects.toThrow();
    expect(await query("select id from topics where id='rollback'")).toEqual([]);
  });
  it("preserves distinct owners and canonical progress across reopening the database", async () => {
    await query("insert into users(id,name,email,password_hash) values ('student-a','A','a@example.test','test-hash'),('student-b','B','b@example.test','test-hash')");
    const [{problem_id}]=await query<{problem_id:string}>("select problem_id from roadmap_problems group by problem_id having count(*)>1 order by problem_id limit 1");
    await query("insert into user_problem_progress(user_id,problem_id,status) values('student-a',$1,'solved')",[problem_id]);
    await query("insert into code_drafts(user_id,problem_id,language,code) values('student-a',$1,'java','private draft')",[problem_id]);
    await closeDatabase();
    await ready();
    const memberships=await query("select r.roadmap_id from roadmap_problems r join user_problem_progress p on p.problem_id=r.problem_id where p.user_id='student-a' and p.status='solved'");
    expect(memberships.length).toBeGreaterThan(1);
    expect(await query("select code from code_drafts where user_id='student-a'")).toEqual([{code:"private draft"}]);
    expect(await query("select code from code_drafts where user_id='student-b'")).toEqual([]);
    expect(await query("select solved::int,verified_solved::int from learning_analytics where user_id='student-a'")).toEqual([{solved:1,verified_solved:0}]);
    expect(await query("select preferred_language from profiles where user_id='student-b'")).toEqual([{preferred_language:"Java"}]);
  },30000);
  it("retains shared classroom work during instructor deletion and clears only a deleted learner's own records",async()=>{
    await query("insert into users(id,name,email,password_hash,role) values('teacher','T','t@example.test','test-hash','teacher')");
    await query("insert into courses(id,title,teacher_id) values('course','DSA','teacher')");
    await query("insert into cohorts(id,course_id,name) values('cohort','course','Morning')");
    await query("insert into enrollments(cohort_id,user_id) values('cohort','student-a'),('cohort','student-b')");
    await expect(query("delete from users where id='teacher'")).rejects.toThrow();
    expect(await query("select user_id from enrollments")).toHaveLength(2);
    await query("delete from users where id='student-a'");
    expect(await query("select user_id from enrollments")).toEqual([{user_id:"student-b"}]);
    expect(await query("select code from code_drafts where user_id='student-a'")).toEqual([]);
  });
});
