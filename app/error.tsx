'use client';
import Link from 'next/link';
export default function PageError({reset}:{error:Error & {digest?:string};reset:()=>void}){
 return <main className="public-main py-12"><section className="card stack" role="alert"><h1>Unable to load this page</h1><p>Check your connection and try again.</p><div className="actions"><button onClick={reset}>Try again</button><Link href="/dashboard">Back to dashboard</Link></div></section></main>;
}
