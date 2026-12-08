// Exercises a built release through HTTP on an isolated on-disk PostgreSQL database.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");
const { memoryTransport } = require("./verify-http.cjs");

const origin = "http://localhost:3017";
const slug = "checkpoint-counter";
const problem = "/problems/" + slug;
const note = "Trace counter against the threshold before incrementing.";
const draft = "// Persisted Java practice draft";
const address = "learner@example.test";
const password = "An isolated local test password!";
const assertBody = (res, needle) => assert.ok(res.body.includes(needle), "Expected rendered response to include " + needle);

function actionId(exportName) {
  const file = "lib/workspace/actions.ts";
  const ids = require(path.resolve(".next/server/server-reference-manifest.json")).node;
  for (const candidate of [path.resolve(file), file, "./" + file, "private-next-app-dir/../" + file]) {
    const id = crypto.createHash("sha1").update(candidate + ":" + exportName).digest("hex");
    if (ids[id]) return id;
  }
  // Next's compiled action entry maps generated IDs to the original exported names.
  const folder = path.resolve(".next/server");
  function find(dir) {
    for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
      const p = path.join(dir,e.name);
      if (e.isDirectory()) { const result=find(p); if(result) return result; }
      else if(e.name.endsWith(".js")) {
        const match = fs.readFileSync(p,"utf8").match(new RegExp('["\']?([a-f0-9]{40})["\']?:\\(\\)=>[^,]{1,240}\\.'+exportName+'\\b'));
        if(match && ids[match[1]]) return match[1];
      }
    }
  }
  const result = find(folder);
  assert.ok(result, "Could not resolve compiled action " + exportName);
  return result;
}

async function worker(mode) {
  const NextServer = require("next/dist/server/next-server").default;
  const loadConfig = require("next/dist/server/config").default;
  const conf = await loadConfig("phase-production-server", process.cwd());
  const server = new NextServer({dir:process.cwd(), conf, hostname:"localhost",port:3017,dev:false,customServer:false});
  const transport = memoryTransport(server.getRequestHandler());
  let cookie = "";
  const call = (p, o={}) => transport.request(p, {...o,headers:{host:"localhost:3017",cookie,...o.headers}});
  async function form(action,fields,requestOrigin=origin) {
    return call("/api/session/"+action,{method:"POST",headers:{origin:requestOrigin,"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams(fields).toString()});
  }
  async function session(action,email=address,role) {
    const res = await form(action,{name:"QA Learner",email,password,...(role ? {role} : {})});
    assert.equal(res.status,303); assert.equal(res.headers.location,"/dashboard");
    assert.match(res.headers["set-cookie"][0],/HttpOnly/i);
    cookie=res.headers["set-cookie"][0].split(";")[0];
  }
  async function page(p) {
    const res=await call(p);assert.equal(res.status,200,p+" returned "+res.status);
    assert.ok(!res.body.includes('id="__next_error__"'),p+" rendered an error");
    return res;
  }
  async function postRenderedForm(url, buttonText, fields) {
    const {body}=await page(url);
    const form=body.match(/<form\b[^>]*>[\s\S]*?<\/form>/g)?.find(item=>item.includes(">"+buttonText+"</button>"));
    assert.ok(form, "Missing form " + buttonText);
    const token=form.match(/name="(\$ACTION_ID_[^"]+)"/);
    assert.ok(token,"Missing compiled form action " + buttonText);
    const data=new FormData();
    data.append(token[1],"");
    for (const [k,v] of Object.entries(fields)) data.append(k,v);
    const request=new Request(origin+url,{method:"POST",body:data});
    const res=await call(url,{method:"POST",headers:{origin,"content-type":request.headers.get("content-type")}, body:Buffer.from(await request.arrayBuffer())});
    assert.equal(res.status,303,buttonText+" must redirect");
    assert.ok(!res.headers.location.includes("error="),buttonText+" returned "+res.headers.location);
  }
  async function mutate(name,args,expectOk=true) {
    const res=await call(problem,{method:"POST",headers:{origin,"next-action":actionId(name),accept:"text/x-component","content-type":"text/plain;charset=UTF-8"},body:JSON.stringify(args)});
    assert.equal(res.status,200,name+" failed with "+res.status);
    assertBody(res,'"ok":'+expectOk);
  }
  try {
    const health=await page("/api/health");assert.equal(JSON.parse(health.body).status,"ready");
    if(mode==="initial") {
      const anon=await call("/dashboard");assert.equal(anon.status,307);assert.match(anon.headers.location,/\/login$/);
      assert.equal((await form("register",{name:"QA",email:address,password},"https://other.invalid")).status,403);
      await session("register",address,"admin");
      const denied=await call("/admin/users");
      assert.ok(denied.status===404 || (denied.status===200 && denied.body.includes("NEXT_NOT_FOUND")), "Admin view must end at the not-found boundary");
      assert.ok(!denied.body.includes("Change role"),"Student received an administrator control");
      const fixtureStore=await globalThis.knowlyStore;
      const roleCheck=await fixtureStore.query("SELECT role FROM users WHERE email=$1",[address]);
      assert.equal(roleCheck.rows[0].role,"student","Registration must ignore injected roles");
      assertBody(await page("/roadmaps"),"/roadmaps/striver-a2z");
      assertBody(await page("/roadmaps/striver-a2z"),problem);
      assertBody(await page(problem),"Checkpoint Counter");
      await mutate("saveDraft",[slug,"java",draft]);await mutate("saveNote",[slug,note]);
      await mutate("saveProgress",[slug,"solved",4]);await mutate("saveProgress",[slug,"mastered",5],false);
      await mutate("runCode",[slug,"java",draft,"evaluate"],false);
      assertBody(await page("/notes"),note);
      const firstCookie=cookie;
      await form("logout",{});
      assert.equal((await call("/dashboard",{headers:{cookie:firstCookie}})).status,307);
      await session("register","another@example.test");
      assert.ok(!(await page("/notes")).body.includes(note));
      assert.ok(!(await page(problem)).body.includes(draft));
      console.log("PASS registration, guest/role/CSRF controls, roadmap navigation, server actions, manual tracking, runner fallback, logout and learner isolation.");
    } else {
      await session("login");
      assertBody(await page(problem),draft);assertBody(await page("/notes"),note);
      const analytics=await page("/analytics"); assertBody(analytics,"Performance analytics");
      assert.match(analytics.body, /<span>Problems solved<\/span><strong[^>]*>1<\/strong>/);
      for(const p of ["/dashboard","/explore","/problems?q=Counter","/topics/arrays","/practice","/revision","/planner","/interviews","/ai-tutor","/profile","/settings"]) await page(p);
      console.log("PASS independent application restart, login, persisted Java draft/notes, one solved problem in analytics and student routes.");
      await postRenderedForm("/settings/history","Import my history",{history:JSON.stringify([{slug:"find-pivot-index",completedOn:"2024-04-01"}])});
      const downloaded=JSON.parse((await page("/api/account/export")).body);
      assert.ok(downloaded.user_problem_progress.some(r=>r.verification==="imported" && r.status==="solved"));
      assert.ok(downloaded.code_drafts.some(r=>r.code===draft));
      assert.equal(downloaded.account.password_hash,undefined);
      assert.equal(downloaded.user_problem_progress.length,2);
      console.log("PASS self-reported history import and account data export.");
      const thread="/ai-tutor?coach=hint&problem="+slug;
      await postRenderedForm(thread,"Ask coach",{coach:"hint",problem:slug,level:"2",prompt:"How do I trace the loop?"});
      assertBody(await page(thread),"Local guided prompt");
      await postRenderedForm("/planner","Add task",{title:"Review counter boundaries",kind:"practice",date:new Date().toISOString().slice(0,10)});
      assertBody(await page("/planner"),"Review counter boundaries");
      const store=await globalThis.knowlyStore;
      assert.ok(store,"Isolated database must be accessible to provisioning fixture");
      for(const [role,routes] of [["teacher",["","/courses","/students","/assignments","/tests","/question-bank","/reports"]],["admin",["","/users","/curriculum","/integrations","/ai-usage","/audit-logs"]]]) {
        await store.query("UPDATE users SET role=$1 WHERE email=$2",[role,address]);
        if(role==="teacher") {
          await postRenderedForm("/teacher/courses","Create course",{action:"course",title:"Loop tracing lab",description:"QA fixture"});
          assertBody(await page("/teacher/courses"),"Loop tracing lab");
          const {rows:[course]}=await store.query("SELECT id FROM courses WHERE title=$1",["Loop tracing lab"]);
          await postRenderedForm("/teacher/courses","Create cohort",{action:"cohort",course:course.id,name:"QA class"});
          const {rows:[cohort]}=await store.query("SELECT id FROM cohorts WHERE course_id=$1",[course.id]);
          await postRenderedForm("/teacher/students","Enroll student",{action:"enroll",cohort:cohort.id,email:"another@example.test"});
          assertBody(await page("/api/teacher/reports"),"another@example.test");
        }
        for(const suffix of routes) await page("/"+role+suffix);
      }
      console.log("PASS persisted planner task, local tutor hint, course/cohort/enrollment, CSV report, teacher and administrator screens.");
    }
  } finally {
    transport.close();await server.close();
    const store=await globalThis.knowlyStore;if(store) await store.close();
  }
}
if(process.argv[2]) {
  worker(process.argv[2]).then(()=>process.exit(0),e=>{console.error(e);process.exit(1);});
} else {
  assert.ok(fs.existsSync(".next/BUILD_ID"),"Run npm run build first.");
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"personal-lms-journey-"));
  try {
    for(const mode of ["initial","restart"]) {
      const env={...process.env,NODE_ENV:"production",PGLITE_DIR:dir,ALLOW_LOCAL_DB:"1",AUTH_ORIGIN:origin,NEXT_TELEMETRY_DISABLED:"1",DATABASE_URL:"",TUTOR_REMOTE_ENABLED:"false",JUDGE_ISOLATION_CONFIRMED:"false",JUDGE_BASE_URL:"",JUDGE_TOKEN:""};
      const child=spawnSync(process.execPath,[__filename,mode],{stdio:"inherit",env});
      assert.equal(child.status,0,mode+" journey failed");
    }
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
