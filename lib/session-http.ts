import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { consumeLimit, cookieName, digest, getUser, issueSession } from "./auth";
import { query } from "./db";
import { hashPassword, verifyPassword } from "./password";

const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(128)
});
const registration = credentials.extend({password:z.string().min(12).max(128),name:z.string().trim().min(1).max(80)});
function seeOther(path:string) { return new NextResponse(null,{status:303,headers:{Location:path,"Cache-Control":"no-store"}}); }
function safeOrigin(req: Request) {
  const origin=req.headers.get("origin");
  if(!origin) return false;
  if(process.env.AUTH_ORIGIN) return origin===process.env.AUTH_ORIGIN;
  try {
    const url = new URL(origin);
    return ["localhost","127.0.0.1","[::1]"].includes(url.hostname) && url.host === req.headers.get("host") && url.protocol==="http:";
  } catch { return false; }
}
export async function sessionRequest(action:"register"|"login"|"logout"|"delete", req:Request) {
  if(!safeOrigin(req)) return new NextResponse("Origin check failed",{status:403});
  if (action==="logout") {
    const token=cookies().get(cookieName)?.value;
    if(token) await query("DELETE FROM auth_sessions WHERE token_hash=$1",[digest(token)]);
    const res=seeOther("/login"); res.cookies.delete(cookieName); return res;
  }
  if(!(req.headers.get("content-type")||"").startsWith("application/x-www-form-urlencoded")) return new NextResponse("Use the account form",{status:415});
  const length=Number(req.headers.get("content-length") || 0);
  if(!Number.isFinite(length)||length>8192) return new NextResponse("Form too large",{status:413});
  const reader=req.body?.getReader();
  if(!reader) return new NextResponse("Empty form",{status:400});
  const chunks:Uint8Array[]=[]; let received=0;
  while(true) {
    const part=await reader.read(); if(part.done) break;
    received+=part.value.byteLength;
    if(received>8192){ await reader.cancel(); return new NextResponse("Form too large",{status:413}); }
    chunks.push(part.value);
  }
  const form=Object.fromEntries(new URLSearchParams(Buffer.concat(chunks).toString()));
  if(action==="delete") {
    const user=await getUser();
    if(!user) return seeOther("/login");
    if(form.confirmation!=="DELETE" || !form.password || form.password.length>128) return new NextResponse("Account deletion requires your password and DELETE.",{status:400});
    if(!await consumeLimit("delete:"+user.id,5)) return new NextResponse("Try again in 15 minutes",{status:429});
    const [row]=await query<{password_hash:string}>("SELECT password_hash FROM users WHERE id=$1",[user.id]);
    if(!await verifyPassword(form.password,row?.password_hash)) return new NextResponse("Password could not be verified.",{status:403});
    try { await query("DELETE FROM users WHERE id=$1",[user.id]); }
    catch { return new NextResponse("Transfer ownership of classroom content before closing your account.",{status:409}); }
    const res=seeOther("/");res.cookies.delete(cookieName);return res;
  }
  const parsed=(action==="login"?credentials:registration).safeParse(form);
  if(!parsed.success) return seeOther("/"+action+"?error=invalid");
  const {email,password}=parsed.data;
  if(!(await consumeLimit("site:"+action,action==="login"?240:60)) || !(await consumeLimit(action+":"+email,action==="login"?12:5)))
    return seeOther("/"+action+"?error=limit");
  let userId:string;
  if(action==="register") {
    const rows=await query<{id:string}>(
      "INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,'student') ON CONFLICT(email) DO NOTHING RETURNING id",
      [registration.parse(form).name,email,await hashPassword(password)]);
    if(!rows.length) return seeOther("/register?error=account");
    userId=rows[0].id;
  } else {
    const [user]=await query<{id:string;password_hash:string}>("SELECT id,password_hash FROM users WHERE email=$1",[email]);
    if(!await verifyPassword(password,user?.password_hash)||!user) return seeOther("/login?error=account");
    userId=user.id;
  }
  const token=await issueSession(userId);
  const res=seeOther("/dashboard");
  res.cookies.set(cookieName,token,{httpOnly:true,secure:process.env.AUTH_ORIGIN?.startsWith("https://")??false,sameSite:"lax",path:"/",maxAge:604800});
  return res;
}
