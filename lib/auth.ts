import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { query } from "./db";

export type Role = "student" | "teacher" | "admin";
export type SessionUser = {id:string; name:string; email:string; role:Role};
export const cookieName = "personal_lms_session";
export function digest(value:string) { return createHash("sha256").update(value).digest("hex"); }
export const getUser = cache(async (): Promise<SessionUser | null> => {
  const token = cookies().get(cookieName)?.value;
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  const rows = await query<SessionUser>(
    "SELECT u.id,u.name,u.email,u.role FROM users u JOIN auth_sessions s ON s.user_id=u.id WHERE token_hash=$1 AND expires_at>now()",
    [digest(token)]);
  return rows[0] ?? null;
});
export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}
export async function issueSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  await query("INSERT INTO auth_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '7 days')", [digest(token),userId]);
  return token;
}
export async function consumeLimit(key: string, max: number) {
  const rows = await query<{hits:number}>(
    `INSERT INTO auth_limits(key,hits,resets_at) VALUES($1,1,now()+interval '15 minutes')
     ON CONFLICT(key) DO UPDATE SET hits=CASE WHEN auth_limits.resets_at <= now() THEN 1 ELSE auth_limits.hits+1 END,
     resets_at=CASE WHEN auth_limits.resets_at<=now() THEN excluded.resets_at ELSE auth_limits.resets_at END RETURNING hits`,[digest(key)]);
  return rows[0].hits<=max;
}
