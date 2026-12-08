import {requireUser} from '@/lib/auth';
import {listPaths} from '@/lib/learning';
import {PathCard,PageHeader} from '@/components/learning-ui';
export const metadata={title:'Roadmaps'};
export default async function Roadmaps(){const user=await requireUser();const paths=await listPaths(user.id);return <div className="page"><PageHeader eyebrow="Curriculum" title="Learning roadmaps" description="Choose a guided path. Solving a shared problem updates each roadmap that includes it."/><div className="path-grid">{paths.map((p,i)=><PathCard key={p.id} index={i} path={p}/>)}</div></div>}
