import type { transaction } from "@/lib/db";
import { field,FormError } from "./input";

export function csvRecords(text:string) {
  const rows:string[][]=[];
  let row:string[]=[],cell="",quoted=false,closed=false;
  for(let i=0;i<text.length;i++) {
    const ch=text[i];
    if(quoted){
      if(ch==='"'&&text[i+1]==='"'){cell+='"';i++;}
      else if(ch==='"'){quoted=false;closed=true;}else cell+=ch;
    }else if(ch===","){row.push(cell);cell="";closed=false;}
    else if(ch==="\n"||ch==="\r"){if(ch==="\r"&&text[i+1]==="\n")i++;row.push(cell);rows.push(row);row=[];cell="";closed=false;}
    else if(ch==='"'&&!cell&&!closed)quoted=true;
    else if(ch==='"'||closed)throw new FormError("Malformed CSV quotation.");
    else cell+=ch;
  }
  if(quoted)throw new FormError("Unclosed CSV field.");
  if(cell||row.length||closed){row.push(cell);rows.push(row);}
  const header=rows.shift()||[];
  if(new Set(header).size!==header.length)throw new FormError("CSV column names must be unique.");
  return rows.filter(r=>r.some(Boolean)).map(r=>{
    if(r.length!==header.length)throw new FormError("CSV column count differs from the header.");
    return Object.fromEntries(header.map((key,i)=>[key.trim(),r[i]]));
  });
}
type Tx=Parameters<Parameters<typeof transaction>[0]>[0];
export async function importCurriculum(tx:Tx,user:string,form:FormData) {
  if(form.get("rights")!=="yes")throw new FormError("Confirm your permission to import this metadata.");
  const text=field(form,"records",50000);
  let records:unknown;
  try{records=form.get("format")==="csv"?csvRecords(text):JSON.parse(text);}catch(e){throw e instanceof FormError?e:new FormError("Enter valid JSON or select CSV.");}
  if(!Array.isArray(records)||!records.length||records.length>100)throw new FormError("Provide between one and one hundred metadata rows.");
  const section=field(form,"section");
  const [{roadmap_id:rid}={}]=(await tx.query<{roadmap_id:string}>("SELECT roadmap_id FROM roadmap_sections WHERE id=$1 FOR UPDATE",[section])).rows;
  if(!rid)throw new FormError("Select an existing roadmap section.");
  for(const [index,item] of records.entries()){
    const issue=(reason:string)=>new FormError(`Row ${index+1}: ${reason}`);
    if(!item||typeof item!=="object"||Array.isArray(item))throw issue("expected a metadata record.");
    const value=(key:string,max=150)=>{
      const x=item[key];if(typeof x!=="string"||!x.trim()||x.length>max)throw issue("invalid "+key+".");
      return x.trim();
    };
    const id=value("canonical_id"),topic=value("topic"),title=value("title"),diff=value("difficulty");
    if(!/^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,100}$/.test(id)||!["Easy","Medium","Hard"].includes(diff))throw issue("check canonical ID and difficulty.");
    let url:URL;
    try{url=new URL(value("source_url",1000));}catch{throw issue("invalid source URL.");}
    if(url.username||url.password||url.protocol!=="https:"||url.search||url.hash)throw issue("use a canonical HTTPS URL without credentials, query, or fragment.");
    const src=(await tx.query<{name:string}>("SELECT name FROM integration_connections WHERE enabled AND base_url=$1",[url.origin])).rows[0];
    if(!src)throw issue("source origin must be enabled in Integrations.");
    const existing=(await tx.query<{id:string;kind:string;slug:string}>("SELECT id,kind,slug FROM problems WHERE id=$1",[id])).rows[0];
    const canonicalUrl=url.href.replace(/\/$/,"");
    const sources=(await tx.query<{problem_id:string}>("SELECT DISTINCT problem_id FROM problem_sources WHERE rtrim(url,'/')=$1",[canonicalUrl])).rows;
    if(sources.some(s=>s.problem_id!==id))throw issue("this URL already belongs to another canonical ID.");
    if(existing?.kind==="original")throw issue("platform-owned exercises use a separate content workflow.");
    const topicRow=(await tx.query<{id:string}>("SELECT id FROM topics WHERE slug=$1",[topic])).rows[0];
    if(!topicRow)throw issue("unknown topic slug.");
    if(!existing) await tx.query("INSERT INTO problems(id,slug,title,topic_id,difficulty,kind) VALUES($1,$2,$3,$4,$5,'external')",[id,id.toLowerCase().replaceAll(":","-"),title,topicRow.id,diff]);
    if(!sources.length) await tx.query("INSERT INTO problem_sources(problem_id,name,url) VALUES($1,$2,$3) ON CONFLICT(problem_id,url) DO NOTHING",[id,src.name,url.href]);
    await tx.query("INSERT INTO roadmap_problems(roadmap_id,section_id,problem_id,position) SELECT $1,$2,$3,COALESCE(MAX(position)+1,0) FROM roadmap_problems WHERE section_id=$2 ON CONFLICT(roadmap_id,problem_id) DO NOTHING",[rid,section,id]);
  }
  const result=await tx.query<{id:string}>("INSERT INTO import_jobs(admin_id,roadmap_id,record_count) VALUES($1,$2,$3) RETURNING id",[user,rid,records.length]);
  return result.rows[0].id;
}
