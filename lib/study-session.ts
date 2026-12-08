'use server';
import { requireUser } from "./auth";
import { transaction,query } from "./db";
import {revalidatePath} from "next/cache";
export async function trackStudy(slug:string,action:"start"|"finish"){
  const user=await requireUser();
  if(typeof slug!=="string"||slug.length>160)return;
  if(action==="start") await transaction(async tx=>{
    await tx.query("SELECT id FROM users WHERE id=$1 FOR UPDATE",[user.id]);
    const {rows}=await tx.query<{id:string}>("SELECT id FROM problems WHERE slug=$1",[slug]);
    if(!rows.length)return;
    await tx.query("UPDATE study_intervals SET ended_at=now() WHERE user_id=$1 AND ended_at IS NULL AND started_at<now()-interval '2 hours'",[user.id]);
    await tx.query("INSERT INTO study_intervals(user_id,problem_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",[user.id,rows[0].id]);
  });
  if(action==="finish") await query("UPDATE study_intervals SET ended_at=now(),seconds=CASE WHEN started_at>=now()-interval '2 hours' THEN floor(extract(epoch from (now()-started_at)))::int ELSE 0 END WHERE user_id=$1 AND ended_at IS NULL",[user.id]);
  revalidatePath("/problems/"+slug);revalidatePath("/profile");
}
