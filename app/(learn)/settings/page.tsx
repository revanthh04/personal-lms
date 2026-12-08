import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { learningProfile } from "@/lib/learning/data";
import { saveSettings } from "@/lib/learning/actions";
import { Notice, StudyHeader, styles } from "@/components/study-ui";
export default async function Settings({searchParams}:{searchParams:{message?:string}}) {
  const user=await requireUser(),profile=await learningProfile(user.id);
  const [pref]=await query<{in_app:boolean}>("SELECT in_app FROM notification_preferences WHERE user_id=$1",[user.id]);
  return <div className="page"><StudyHeader area="Account" title="Settings" description="Choose your learning preferences and manage your personal data."/><Notice value={searchParams.message}/>
  <div className={styles.two}><section className="card"><h2>Study preferences</h2><form className={styles.form} action={saveSettings}>
  <label>Preferred language<select name="language" defaultValue={profile.preferred_language}>{["Java","Python","C++"].map(l=><option key={l}>{l}</option>)}</select></label>
  <label>Daily study minutes<input name="minutes" type="number" min={5} max={240} defaultValue={profile.daily_minutes} required/></label>
  <label>Learning goal<textarea name="goal" maxLength={250} required defaultValue={profile.goal}/></label>
  <label>LeetCode profile URL<input name="leetcode" type="url" maxLength={200} placeholder="https://leetcode.com/u/username/" defaultValue={profile.leetcode_url??""}/></label><small>LeetCode progress is tracked manually in the workspace. <Link href="/settings/history">Import your solution history</Link></small>
  <label><input type="checkbox" name="in_app" value="yes" defaultChecked={pref?.in_app??true}/>Show due revision reminders on my profile</label><button className="button">Save preferences</button></form></section>
  <aside className="stack"><section className="card"><h2>Data export</h2><p>Download your personal learning data, including saved drafts, classroom submissions and tutor conversations.</p><a className="button secondary" href="/api/account/export" download>Download JSON</a></section>
  <details className="card"><summary>Close account</summary><p>Closing your account permanently deletes your saved learning data. Export your data first.</p><form method="post" action="/api/account/delete" className={styles.form}><label>Current password<input type="password" name="password" autoComplete="current-password" required maxLength={128}/></label><label>Type DELETE to confirm<input name="confirmation" pattern="DELETE" required/></label><button className="button secondary">Delete my account</button></form></details></aside></div></div>;
}
