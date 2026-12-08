import {loadEnvConfig} from "@next/env";
import { closeDatabase, transaction } from "../lib/db";
async function main() {
  loadEnvConfig(process.cwd(),process.env.NODE_ENV !== "production");
  const [email, role]=process.argv.slice(2);
  if(!email || !["admin","student","teacher"].includes(role)) throw Error("Usage: npm run role -- email student|teacher|admin");
  await transaction(async tx=>{
    const {rows}=await tx.query<{id:string}>("UPDATE users SET role=$1 WHERE email=$2 RETURNING id",[role,email.toLowerCase().trim()]);
    if(!rows.length) throw Error("Create this account first.");
    await tx.query("INSERT INTO audit_logs(action,entity_type,entity_id) VALUES ($1,'user',$2)",["operator.role."+role,rows[0].id]);
  });
  await closeDatabase();
  console.log("Role updated.");
}
main().then(()=>process.exit(0)).catch(()=>{console.error("Role update failed. Check the email, role and database configuration.");process.exit(1);});
