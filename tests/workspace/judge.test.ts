import {describe,it,expect,vi} from "vitest";
import {getJudgeConfig,judgeCase} from "../../lib/workspace/judge";
const env:NodeJS.ProcessEnv={NODE_ENV:"test",JUDGE_ISOLATION_CONFIRMED:"true",JUDGE_BASE_URL:"https://judge.example.test",JUDGE_TOKEN:"test-only"};
const config=getJudgeConfig(env)!;
const publicCase={position:0,is_hidden:false,stdin:"2 7",expected_output:"1"};
describe("Isolated judge contract",()=>{
  it("requires operator configuration and a private HTTPS service",()=>{
    for(const value of [undefined,"http://example.test","https://judge0.com","https://ce.judge0.com","https://name:password@example.test"]) {
      expect(getJudgeConfig({...env,JUDGE_BASE_URL:value})).toBeNull();
    }
    expect(getJudgeConfig({...env,JUDGE_ISOLATION_CONFIRMED:"false"})).toBeNull();
    expect(config.base).toBe("https://judge.example.test");
  });
  it("submits bounded, isolated jobs and suppresses private output",async()=>{
    const request=vi.fn(async()=>Response.json({status:{id:4},stdout:Buffer.from("private").toString("base64")}));
    const result=await judgeCase(config,"java","source",{...publicCase,is_hidden:true},request);
    expect(result).toEqual({position:0,hidden:true,verdict:"Wrong answer",output:""});
    expect(request).toHaveBeenCalledWith(expect.stringMatching(/wait=true/),expect.objectContaining({method:"POST",redirect:"error",headers:expect.objectContaining({"X-Auth-Token":"test-only"}),body:expect.stringContaining('"enable_network":false')}));
  });
  it("rejects unfinished, oversized and failed infrastructure responses",async()=>{
    for(const response of [Response.json({status:{id:2}}),new Response("x".repeat(70000)),new Response("unavailable",{status:503})]){
      await expect(judgeCase(config,"python","print(1)",publicCase,async()=>response)).rejects.toThrow();
    }
  });
  it("decodes and bounds public diagnostic output",async()=>{
    const response=Response.json({status:{id:6},compile_output:Buffer.from("x".repeat(5000)).toString("base64")});
    const result=await judgeCase(config,"cpp","source",publicCase,async()=>response);
    expect(result.verdict).toBe("Compilation error");
    expect(result.output.length).toBe(4096);
  });
});
