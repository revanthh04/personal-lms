import Link from 'next/link';
import {requireUser} from '@/lib/auth';
import {getLibrary,readable,type LibraryFilter} from '@/lib/learning';
import {query} from '@/lib/db';
import {PageHeader,ProblemTable} from '@/components/learning-ui';
export const metadata={title:'Problem library'};
export default async function Problems({searchParams}:{searchParams:Record<string,string|string[]|undefined>}){
 const user=await requireUser();
 const filters:LibraryFilter={};
 for(const name of ['q','difficulty','topic','status','page'] as const){const value=searchParams[name];if(typeof value==='string')filters[name]=value;}
 const [{rows,total,pages,page},topics]=await Promise.all([getLibrary(user.id,filters),query<{slug:string;title:string}>('SELECT slug,title FROM topics ORDER BY title')]);
 function pageUrl(number:number){return '/problems?'+new URLSearchParams({...filters,page:String(number)});}
 return <div className="page"><PageHeader eyebrow="Practice" title="Problem library" description="Search your original practice labs and linked exercises."/>
 <form className="card filters" method="get"><label>Search<input type="search" name="q" placeholder="Problem or topic" defaultValue={filters.q} maxLength={120}/></label>
 <label>Topic<select name="topic" defaultValue={filters.topic}><option value="">All topics</option>{topics.map(t=><option value={t.slug} key={t.slug}>{t.title}</option>)}</select></label>
 <label>Difficulty<select name="difficulty" defaultValue={filters.difficulty}><option value="">All difficulties</option>{['Easy','Medium','Hard'].map(d=><option key={d}>{d}</option>)}</select></label>
 <label>Status<select name="status" defaultValue={filters.status}><option value="">All statuses</option>{['not_started','attempted','stuck','solved','needs_revision','mastered'].map(s=><option key={s} value={s}>{readable(s)}</option>)}</select></label>
 <button>Apply filters</button><Link href="/problems" className="text-link">Clear</Link></form>
 <section className="card"><div className="section-title"><h2>{total} {total===1?'problem':'problems'}</h2></div><ProblemTable rows={rows}/>
 {pages>1&&<nav aria-label="Pagination" className="actions">{page>1&&<Link href={pageUrl(page-1)}>Previous</Link>}<span>Page {page} of {pages}</span>{page<pages&&<Link href={pageUrl(page+1)}>Next</Link>}</nav>}</section></div>
}
