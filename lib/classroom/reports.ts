import { query } from "@/lib/db";
export type ReportRow={cohort:string;course:string;student:string;email:string;assigned:number;submitted:number;graded:number;average:string|null;tests:number;test_average:string|null};
export async function rosterReport(teacher:string){
  return query<ReportRow>(`SELECT h.name AS cohort,c.title AS course,u.name AS student,u.email,
    (SELECT COUNT(*)::int FROM assignments a WHERE a.cohort_id=h.id) AS assigned,
    COUNT(s.id)::int AS submitted, COUNT(s.score)::int AS graded,ROUND(AVG(s.score),1)::text AS average,
    (SELECT COUNT(*)::int FROM assessment_attempts at JOIN assessments a ON a.id=at.assessment_id WHERE a.cohort_id=h.id AND at.user_id=u.id AND at.submitted_at IS NOT NULL) AS tests,
    (SELECT ROUND(AVG(at.score),1)::text FROM assessment_attempts at JOIN assessments a ON a.id=at.assessment_id WHERE a.cohort_id=h.id AND at.user_id=u.id) AS test_average
    FROM courses c JOIN cohorts h ON h.course_id=c.id JOIN enrollments e ON e.cohort_id=h.id JOIN users u ON u.id=e.user_id
    LEFT JOIN assignments a ON a.cohort_id=h.id LEFT JOIN assignment_submissions s ON s.assignment_id=a.id AND s.user_id=u.id
    WHERE c.teacher_id=$1 GROUP BY c.id,h.id,u.id ORDER BY c.title,h.name,u.name`,[teacher]);
}
export function reportCSV(rows:ReportRow[]){
  const keys:(keyof ReportRow)[]=["course","cohort","student","email","assigned","submitted","graded","average","tests","test_average"];
  const cell=(v:unknown)=>{let s=String(v??"");if(/^[\s]*[=+@-]|^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
  return [keys.join(","),...rows.map(r=>keys.map(k=>cell(r[k])).join(","))].join("\r\n");
}
