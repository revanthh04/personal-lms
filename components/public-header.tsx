import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {Brand} from './brand';
import ThemeToggle from './theme-toggle';
export function PublicHeader(){return <header className="public-header"><Brand/><nav aria-label="Main navigation"><Link href="/explore">Learning paths</Link><ThemeToggle/><Link className="button secondary" href="/login">Sign in <ArrowUpRight size={14}/></Link></nav></header>}
