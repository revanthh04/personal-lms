import Link from 'next/link';
import {ArrowRight, BookOpen, Code2, Route} from 'lucide-react';
import {PublicHeader} from '@/components/public-header';
import {DryRun} from '@/components/dry-run';
import {PathCard} from '@/components/learning-ui';
import {listPaths} from '@/lib/learning';
export const dynamic='force-dynamic';
export default async function Home(){
  const paths=await listPaths(null);
  return <div className="public"><PublicHeader/><main id="main" className="public-main"><section className="landing-hero"><div className="landing-copy"><p className="eyebrow"><span className="mini-line"/>DSA learning workspace</p><h1>Turn your logic<br/>into <em>working code.</em></h1><p>Build your foundations one problem at a time. Follow a roadmap, work through the code, and keep the reasoning that helped it click.</p><div className="actions"><Link className="button" href="/register">Start learning <ArrowRight size={17}/></Link><Link className="button secondary" href="/explore">Explore roadmaps</Link></div></div><div className="landing-art"><div className="orbit orb-one"/><div className="orbit orb-two"/><DryRun/></div></section>
    <section className="public-section"><div className="section-title"><div><p className="eyebrow">Curriculum</p><h2>Find your learning path</h2></div><Link className="text-link" href="/explore">View all <ArrowRight size={16}/></Link></div><div className="path-grid">{paths.slice(0,3).map((p,i)=><PathCard key={p.id} index={i} path={p} publicView/>)}</div></section>
  </main><footer className="public-footer"><span>Personal LMS</span><Link href="/login">Learner sign in <ArrowRight size={14}/></Link></footer></div>
}
