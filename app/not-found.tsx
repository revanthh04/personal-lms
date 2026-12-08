import Link from 'next/link';
export default function Missing(){return <section className="card public-main my-10 stack"><h1>Page unavailable</h1><p>This page may have moved, or your account may need access.</p><Link href="/dashboard">Open your dashboard</Link></section>}
