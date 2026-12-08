import { describe,expect,it } from "vitest";
import {guidance,recommend,reviewInterval,type Candidate} from "../../lib/learning/model";
const base:Candidate={id:"p",slug:"p",title:"Counter",topic:"Loops",topic_id:"loop",difficulty:"Easy",estimated_minutes:15,status:"not_started",confidence:null,wrong_attempts:0,verified:false,due:false,blocked:false,topic_errors:0,topic_verified:0};
describe("learner recommendations",()=>{
  it("excludes blocked, solved and over-budget exercises",()=>{
    expect(recommend([base,{...base,blocked:true},{...base,status:"solved"},{...base,estimated_minutes:35}],20)).toHaveLength(1);
  });
  it("moves due reviews ahead of ordinary practice",()=>{
    expect(recommend([base,{...base,slug:"retry",status:"solved",due:true}],20)[0].slug).toBe("retry");
  });
  it("schedules sooner after poor recall and bounds fluent intervals",()=>{
    expect(reviewInterval(1,10)).toBe(1);
    expect(reviewInterval(5,10)).toBe(45);
    expect(()=>reviewInterval(9,0)).toThrow();
  });
  it("distinguishes a likely index error and an offline solution request",()=>{
    expect(guidance("debug",1,"","","i <= nums.length")).toContain("upper bound");
    expect(guidance("hint",6,"","","")).toContain("explicit request");
  });
});
