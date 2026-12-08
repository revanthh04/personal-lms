import {notFound} from 'next/navigation';
import type {ReactNode} from 'react';
import {query} from '@/lib/db';
import {adminChange} from '@/lib/classroom/actions';
import {requireRole} from '@/lib/classroom/access';
import {Area,Form,Header,Input,Metrics,Panel,Select,styles,type Option} from '@/components/classroom/ui';
import {Records} from '@/components/classroom/records';
const links:Record<string,string>={'':'Overview',users:'Users',curriculum:'Curriculum',integrations:'Integrations','ai-usage':'AI usage','audit-logs':'Audit logs'};
export default async function Admin({params,searchParams}:{params:{sections?:string[]};searchParams:{error?:string;saved?:string;q?:string;offset?:string}}){
 await requireRole('admin');const page=(params.sections||[]).join('/');if(!Object.hasOwn(links,page))notFound();
 let content:ReactNode;
 const form=(kind:string,name:string,children:ReactNode)=><Panel title={name}><Form kind={kind} action={adminChange} submit={name}>{children}</Form></Panel>;
 if(page===''){
  const [counts]=await query<{users:number;courses:number;problems:number;paths:number}>('SELECT (SELECT count(*)::int FROM users) AS users,(SELECT count(*)::int FROM courses) AS courses,(SELECT count(*)::int FROM problems) AS problems,(SELECT count(*)::int FROM roadmaps) AS paths');
  content=<Metrics items={ [['Users',counts.users],['Courses',counts.courses],['Problems',counts.problems],['Roadmaps',counts.paths]] }/>;
 }else if(page==='users'){
  const q=(searchParams.q||'').slice(0,254),offset=Math.min(100000,Math.max(0,Number.parseInt(searchParams.offset||'0')||0));
  const rows=await query<{id:string;name:string;email:string;role:string}>("SELECT id,name,email,role FROM users WHERE email ILIKE $1 OR name ILIKE $1 ORDER BY email LIMIT 51 OFFSET $2",['%'+q+'%',offset]);
  content=<><form className={styles.filter}><input aria-label="Find user" name="q" defaultValue={q} placeholder="Search name or email"/><button className="button">Search</button></form><Panel title="Accounts"><Records rows={rows.slice(0,50)} labels={{name:'Name',email:'Email',role:'Role'}}/><div className={styles.toolbar}>{offset>0&&<a href={'?q='+encodeURIComponent(q)+'&offset='+Math.max(0,offset-50)}>Previous</a>}{rows.length>50&&<a href={'?q='+encodeURIComponent(q)+'&offset='+(offset+50)}>Next</a>}</div></Panel>{rows.some(r=>r.role!=='admin')&&form('role','Change account role',<><Select label="User" name="user" options={rows.slice(0,50).filter(r=>r.role!=='admin').map(r=>({id:r.id,title:r.email}))}/><Select label="Role" name="role" options={['teacher','student'].map(id=>({id,title:id}))}/></>)}</>;
 }else if(page==='curriculum'){
  const paths=await query<Option>('SELECT id,title FROM roadmaps ORDER BY title');
  const sections=await query<Option>("SELECT s.id,r.title || ' / ' || s.title AS title FROM roadmap_sections s JOIN roadmaps r ON r.id=s.roadmap_id ORDER BY title");
  const topics=await query<{slug:string}>('SELECT slug FROM topics ORDER BY slug');
  content=<><div className={styles.columns}>{form('roadmap','Create roadmap',<><Input name="title" label="Title"/><Input name="slug" label="URL slug"/><Area name="description" label="Description" required={false}/><Input name="section" label="First section"/></>)}{form('edit','Edit roadmap',<><Select name="roadmap" label="Roadmap" options={paths}/><Input name="title" label="New title"/><Area name="description" label="New description" required={false}/></>)}</div>{form('import','Import curriculum metadata',<><Select name="section" label="Destination section" options={sections}/><Select name="format" label="Format" options={['json','csv'].map(id=>({id,title:id.toUpperCase()}))}/><p className={styles.hint}>Include canonical_id, title, topic, difficulty and source_url in each row. Use an approved source origin and one of these topic slugs: {topics.map(t=>t.slug).join(', ')}. Provide a JSON array or CSV with column names.</p><Area name="records" label="Metadata records (maximum 100 rows)" max={50000}/><label className={styles.check}><input type="checkbox" required name="rights" value="yes"/>I have permission to import this metadata.</label></>)}<Panel title="Import history"><Records rows={await query('SELECT r.title,j.record_count,j.created_at FROM import_jobs j LEFT JOIN roadmaps r ON r.id=j.roadmap_id ORDER BY j.created_at DESC LIMIT 100')} labels={{title:'Roadmap',record_count:'Rows',created_at:'Imported'}}/></Panel></>;
 }else if(page==='integrations'){
  const rows=await query<{id:string;name:string;base_url:string;enabled:boolean}>('SELECT id,name,base_url,enabled FROM integration_connections ORDER BY name');
  content=<><Panel title="Approved metadata sources"><Records rows={rows} labels={{name:'Source',base_url:'Origin',enabled:'Enabled'}}/></Panel><div className={styles.columns}>{form('source','Add source origin',<><Input name="name" label="Source name"/><Input name="base_url" label="HTTPS origin" type="url" max={500}/></>)}{rows.length>0&&form('toggle','Toggle import access',<Select name="source" label="Source" options={rows.map(r=>({id:r.id,title:r.name+(r.enabled?' (enabled)':' (disabled)')}))}/>)}</div></>;
 }else if(page==='ai-usage'){
  content=<Panel title="Provider activity"><Records rows={await query('SELECT mode,model,status,count(*) AS requests,sum(input_tokens) AS input,sum(output_tokens) AS output,sum(estimated_cost_usd) AS cost FROM ai_usage GROUP BY mode,model,status ORDER BY model,status')} labels={{mode:'Mode',model:'Model',status:'Status',requests:'Requests',input:'Input tokens',output:'Output tokens',cost:'Estimated USD'}}/></Panel>;
 }else content=<Panel title="Recent activity"><Records rows={await query('SELECT l.created_at,u.email,l.action,l.entity_type,l.entity_id FROM audit_logs l LEFT JOIN users u ON u.id=l.actor_id ORDER BY l.created_at DESC LIMIT 200')} labels={{created_at:'Time',email:'Actor',action:'Action',entity_type:'Entity',entity_id:'Record'}}/></Panel>;
 return <div className={styles.flow}><Header role="admin" page={page} title={page?links[page]:'System overview'} description="Manage access, learning content and integrations." links={links} params={searchParams}/>{content}</div>;
}
