import {requireRole} from "@/lib/classroom/access";
import {rosterReport,reportCSV} from "@/lib/classroom/reports";
export const dynamic="force-dynamic";
export async function GET() {
  const user=await requireRole("teacher");
  return new Response(reportCSV(await rosterReport(user.id)),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="classroom-progress.csv"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
