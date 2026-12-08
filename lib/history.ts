import {z} from 'zod';
export const historySchema=z.array(z.object({slug:z.string().regex(/^[a-z0-9-]{1,150}$/),completedOn:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{
  const time=Date.parse(v+'T00:00:00Z');
  return Number.isFinite(time)&&v>='1970-01-01'&&time<=Date.now()&&new Date(time).toISOString().startsWith(v);
})}).strict()).min(1).max(200).refine(rows=>new Set(rows.map(r=>r.slug)).size===rows.length);
