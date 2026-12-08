import {PublicHeader} from '@/components/public-header';
import {PathCard,PageHeader} from '@/components/learning-ui';
import {listPaths} from '@/lib/learning';
export const dynamic='force-dynamic';
export const metadata={title:'Explore learning paths'};
export default async function Explore(){const paths=await listPaths(null);return <div className="public"><PublicHeader/><main id="main" className="public-main public-section"><PageHeader eyebrow="Curriculum" title="Explore learning paths" description="Browse guided foundations, interview preparation, and curated source references."/><div className="path-grid">{paths.map((p,i)=><PathCard key={p.id} path={p} index={i} publicView/>)}</div></main></div>}
