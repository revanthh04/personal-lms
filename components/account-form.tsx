import Link from "next/link";
import { ArrowRight, Layers3, TerminalSquare } from "lucide-react";

const errors:Record<string,string>={ invalid:"Check the form and try again.", account:"The account details could not be used. Check your email and password.", limit:"Too many attempts. Try again in 15 minutes." };
export function AccountForm({mode,error}:{mode:"login"|"register"; error?:string}) {
  const signup=mode==="register";
  return <main className="account-screen">
    <section className="account-form"><Link className="account-brand" href="/"><Layers3 aria-hidden="true"/> PERSONAL LMS</Link>
    <div className="account-heading"><TerminalSquare size={30} aria-hidden="true"/><h1>{signup?"Create your workspace":"Welcome back"}</h1>
    <p>{signup?"Start your Java learning path and keep your practice in one place.":"Sign in to pick up your learning path."}</p></div>
    {error && <p role="alert" className="account-error">{errors[error]||errors.invalid}</p>}
    <form action={"/api/session/"+mode} method="post" className="form">
      {signup && <label>Your name<input required name="name" maxLength={80} autoComplete="name"/></label>}
      <label>Email<input type="email" required name="email" maxLength={254} autoComplete="email"/></label>
      <label>Password<input type="password" required name="password" minLength={signup?12:1} maxLength={128} autoComplete={signup?"new-password":"current-password"}/></label>
      {signup && <small>Use at least 12 characters.</small>}
      <button className="button" type="submit">{signup?"Create account":"Sign in"} <ArrowRight size={17}/></button>
    </form>
    <p className="account-switch">{signup?"Already have an account? ":"New here? "}<Link href={signup?"/login":"/register"}>{signup?"Sign in":"Create an account"}</Link></p>
    </section></main>;
}
