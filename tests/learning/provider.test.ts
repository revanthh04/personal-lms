import {afterAll,afterEach,beforeAll,describe,expect,it,vi} from "vitest";
import {closeDatabase,query} from "../../lib/db";
import {providerReply} from "../../lib/learning/provider";
import {practiceQueue} from "../../lib/learning/data";

const context={topic:"Loops",language:"Java",ownedExercise:"",recommendation:"",allowSolution:false,hint:1};
let account:string;
beforeAll(async()=>{
  vi.stubEnv("DATABASE_URL","");
  vi.stubEnv("PGLITE_DIR","memory://");
  const [user]=await query<{id:string}>("INSERT INTO users(name,email,password_hash) VALUES('Unit learner','test-learner@example.invalid','no-login') RETURNING id");
  account=user.id;
});
afterEach(()=>{vi.unstubAllGlobals();});
afterAll(async()=>{await closeDatabase();vi.unstubAllEnvs();});
describe("learner provider with isolated fixtures",()=>{
  it("keeps a new learner on eligible foundation exercises",async()=>{
    const queue=await practiceQueue(account,30);
    expect(queue.length).toBeGreaterThan(0);
    expect(queue.every(item=>item.topic_id==="loops-and-conditions")).toBe(true);
  });
  it("does not contact a disabled model",async()=>{
    vi.stubEnv("TUTOR_REMOTE_ENABLED","false");
    const transport=vi.fn();
    vi.stubGlobal("fetch",transport);
    expect(await providerReply(account,"java","help",context,[])).toBeNull();
    expect(transport).not.toHaveBeenCalled();
  });
  it("records service failure and enforces the per-user cap even after failures",async()=>{
    vi.stubEnv("TUTOR_REMOTE_ENABLED","true");vi.stubEnv("TUTOR_API_KEY","synthetic-unit-fixture");
    vi.stubEnv("TUTOR_API_BASE_URL","https://model.example.invalid/v1");vi.stubEnv("TUTOR_MODEL","unit-model");
    const transport=vi.fn(async()=>new Response("",{status:503}));
    vi.stubGlobal("fetch",transport);
    const result=await providerReply(account,"concept","help",context,[]);
    expect(result?.unavailable).toContain("could not complete");
    const [usage]=await query<{status:string}>("SELECT status FROM ai_usage WHERE user_id=$1",[account]);
    expect(usage.status).toBe("failed");
    await query("INSERT INTO ai_usage(user_id,mode,model,status) SELECT $1,'concept','unit-model','failed' FROM generate_series(1,11)",[account]);
    expect((await providerReply(account,"concept","help",context,[]))?.unavailable).toContain("allowance");
    expect(transport).toHaveBeenCalledTimes(1);
  });
});
