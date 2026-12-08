import {beforeAll,afterAll,describe,expect,it,vi} from "vitest";
import {query,closeDatabase} from "../../lib/db";
import {runCode,saveDraft,saveProgress,saveNote,saveBookmark} from "../../lib/workspace/actions";
const current=vi.hoisted(()=>({id:"ws-test-alice"}));
vi.mock("@/lib/auth",()=>({requireUser:async()=>({...current,name:"Learner",role:"student"})}));
vi.mock("next/cache",()=>({revalidatePath:vi.fn()}));
const original="checkpoint-counter";
describe("Workspace persistence",()=>{
  beforeAll(async()=>{
    vi.stubEnv("DATABASE_URL","");
    vi.stubEnv("PGLITE_DIR","memory://");
    vi.stubEnv("JUDGE_ISOLATION_CONFIRMED","false");
    await query("INSERT INTO users(id,name,email,password_hash) VALUES ('ws-test-alice','Alice','ws-a@example.test','unused'),('ws-test-bob','Bob','ws-b@example.test','unused')");
  });
  afterAll(async()=>{await closeDatabase();vi.unstubAllEnvs();});
  it("keeps notes and drafts separate by account and language",async()=>{
    try {
      await saveNote(original,"Trace the equality case.");
      await saveDraft(original,"java","class Main {}");
      await saveDraft(original,"python","print(0)");
      current.id="ws-test-bob";
      await saveNote(original,"My own trace.");
      await saveDraft(original,"java","// Bob");
      expect(await query("SELECT body FROM user_notes WHERE user_id=$1",[current.id])).toEqual([{body:"My own trace."}]);
      expect(await query("SELECT language,code FROM code_drafts WHERE user_id='ws-test-alice' ORDER BY language")).toEqual([{language:"java",code:"class Main {}"},{language:"python",code:"print(0)"}]);
    } finally {current.id="ws-test-alice";}
  });
  it("persists one canonical manual solve and requires evidence for mastery",async()=>{
    expect((await saveProgress(original,"solved",4)).ok).toBe(true);
    expect((await saveProgress(original,"solved",4)).ok).toBe(true);
    expect((await saveProgress(original,"mastered",5)).ok).toBe(false);
    const [progress]=await query<{status:string;attempts:number;verification:string}>("SELECT status,attempts,verification FROM user_problem_progress WHERE user_id=$1",[current.id]);
    expect(progress).toEqual({status:"solved",attempts:1,verification:"manual"});
    expect(Number((await query("SELECT solved FROM learning_analytics WHERE user_id=$1",[current.id]))[0].solved)).toBe(1);
  });
  it("schedules revision once when a learner bookmarks repeatedly",async()=>{
    await saveBookmark(original,true);await saveBookmark(original,true);await saveBookmark(original,false);
    expect(await query("SELECT review_count FROM revision_schedules WHERE user_id=$1",[current.id])).toEqual([{review_count:0}]);
    expect(await query("SELECT 1 FROM bookmarks WHERE user_id=$1",[current.id])).toEqual([]);
  });
  it("rejects external and unconfigured execution without grading or using quota",async()=>{
    const [external]=await query<{slug:string}>("SELECT slug FROM problems WHERE kind='external' LIMIT 1");
    expect((await runCode(external.slug,"java","class Main {}","evaluate")).ok).toBe(false);
    expect((await runCode(original,"java","class Main {}","evaluate")).ok).toBe(false);
    expect(await query("SELECT 1 FROM code_submissions WHERE user_id=$1",[current.id])).toEqual([]);
  });
  it("grades only completed evaluations and preserves learning metrics after outages",async()=>{
    vi.stubEnv("JUDGE_BASE_URL","https://isolated.example.test");
    vi.stubEnv("JUDGE_TOKEN","test");
    vi.stubEnv("JUDGE_ISOLATION_CONFIRMED","true");
    const simulated = vi.fn(async()=>Response.json({status:{id:3},stdout:Buffer.from("ok").toString("base64")}));
    vi.stubGlobal("fetch",simulated);
    try {
      expect((await runCode(original,"java","class Main {}","run","0 0","0")).ok).toBe(true);
      const counts=()=>query("SELECT attempts,wrong_attempts,verification FROM user_problem_progress WHERE user_id=$1",[current.id]);
      expect(await counts()).toEqual([{attempts:1,wrong_attempts:0,verification:"manual"}]);
      const evaluated=await runCode(original,"java","class Main {}","evaluate");
      expect(evaluated.ok).toBe(true);
      expect(evaluated.feedback?.some(t=>t.hidden&&t.output==="")).toBe(true);
      expect(await counts()).toEqual([{attempts:2,wrong_attempts:0,verification:"verified"}]);
      simulated.mockResolvedValueOnce(new Response("service unavailable",{status:503}));
      expect((await runCode(original,"java","class Main {}","evaluate")).ok).toBe(false);
      expect(await counts()).toEqual([{attempts:2,wrong_attempts:0,verification:"verified"}]);
    } finally {
      vi.unstubAllGlobals();
      vi.stubEnv("JUDGE_ISOLATION_CONFIRMED","false");
    }
  });
});
