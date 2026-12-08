'use client';
import {useRef,useState,useEffect, type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {Activity, BarChart3, BookOpen, CalendarDays, ChevronRight, ClipboardList, Compass, GraduationCap, History, Layers3, LayoutDashboard, LibraryBig, Menu, MessageSquare, NotebookPen, PanelLeftClose, Search, Settings, Shield, Sparkles, SquareTerminal, UserRound, X} from 'lucide-react';
import {Brand} from './brand';
import ThemeToggle from './theme-toggle';
import NetworkStatus from './network-status';

const groups=[
  {label:'Workspace',items:[['Dashboard','/dashboard',LayoutDashboard],['Roadmaps','/roadmaps',Compass],['Problem library','/problems',LibraryBig],['Practice','/practice',SquareTerminal]]},
  {label:'Study tools',items:[['AI tutor','/ai-tutor',Sparkles],['Revision','/revision',History],['Study planner','/planner',CalendarDays],['My notes','/notes',NotebookPen],['Interviews','/interviews',MessageSquare]]},
  {label:'Insights',items:[['Analytics','/analytics',BarChart3],['Profile','/profile',UserRound],['Settings','/settings',Settings]]}
] as const;
const teacherItems=[['Teacher overview','/teacher',GraduationCap],['Courses','/teacher/courses',BookOpen],['Students','/teacher/students',UserRound],['Assignments','/teacher/assignments',ClipboardList],['Tests','/teacher/tests',SquareTerminal],['Question bank','/teacher/question-bank',LibraryBig],['Reports','/teacher/reports',Activity]] as const;
const adminItems=[['Administration','/admin',Shield],['Users','/admin/users',UserRound],['Curriculum','/admin/curriculum',Layers3],['Integrations','/admin/integrations',Settings],['AI usage','/admin/ai-usage',Sparkles],['Audit logs','/admin/audit-logs',ClipboardList]] as const;

export function AppShell({user,children}:{user:{name:string;role:string};children:ReactNode}){
  const path=usePathname();
  const [opened,setOpened]=useState(false);
  const search=useRef<HTMLInputElement>(null);
  const menu=useRef<HTMLButtonElement>(null);
  const side=useRef<HTMLElement>(null);
  const allGroups=[...groups,...(user.role==='student'?[{label:'Classroom',items:[['My classroom','/classroom',GraduationCap]] as const}]:[]),...(user.role==='teacher'?[{label:'Classroom',items:teacherItems}]:[]),...(user.role==='admin'?[{label:'Management',items:adminItems}]:[])];
  const current=allGroups.flatMap(g=>[...g.items]).filter(([,href])=>path===href||path.startsWith(href+'/')).sort((a,b)=>b[1].length-a[1].length)[0];
  function close(){setOpened(false);menu.current?.focus()}
  useEffect(()=>{setOpened(false)},[path]);
  useEffect(()=>{const onKey=(e:KeyboardEvent)=>{const el=e.target as HTMLElement;
    if(e.key==='/' && !e.ctrlKey && !e.metaKey && !el.closest('input,textarea,select,[contenteditable="true"]') && search.current?.offsetParent){e.preventDefault();search.current.focus()}
    if(e.key==='Escape' && opened)close();
    if(e.key==='Tab' && opened){const links=side.current?.querySelectorAll<HTMLElement>('a[href],button');if(!links?.length)return;
    if(e.shiftKey && document.activeElement===links[0]){e.preventDefault();links[links.length-1].focus()}else if(!e.shiftKey && document.activeElement===links[links.length-1]){e.preventDefault();links[0].focus()}}
  };document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[opened]);
  useEffect(()=>{if(opened)side.current?.querySelector<HTMLElement>('a[href]')?.focus()},[opened]);
  return <div className="app-shell"><a className="skip" href="#main">Skip to content</a>
    {opened&&<button className="scrim" tabIndex={-1} aria-label="Close navigation" onClick={close}/>}
    <aside ref={side} id="workspace-navigation" className={'sidebar'+(opened?' open':'')} aria-label="Workspace navigation">
      <div className="side-brand"><Brand href="/dashboard"/><button className="mobile-close icon-button" onClick={close} aria-label="Close navigation"><PanelLeftClose size={17}/></button></div>
      <nav>{allGroups.map(g=><div className="nav-group" key={g.label}><div className="nav-label">{g.label}</div>{g.items.map(([label,href,Icon])=><Link key={href} href={href} aria-current={current?.[1]===href?'page':undefined} className={current?.[1]===href?'nav-link active':'nav-link'}><Icon size={17} strokeWidth={1.7}/><span>{label}</span></Link>)}</div>)}</nav>
      <Link href="/profile" className="side-person"><span className="avatar">{user.name.trim().slice(0,1).toUpperCase()}</span><span><strong>{user.name}</strong><small>{user.role} workspace</small></span><ChevronRight size={14}/></Link>
    <form className="logout" action="/api/session/logout" method="post"><button className="secondary">Sign out</button></form></aside>
    <div className="app-main"><header className="topbar"><div className="row breadcrumb"><button ref={menu} className="icon-button mobile-menu" aria-expanded={opened} aria-controls="workspace-navigation" onClick={()=>setOpened(true)} aria-label="Open navigation"><Menu size={20}/></button><span>Workspace</span><ChevronRight size={13}/><strong>{current?.[0]??'Learning'}</strong></div>
    <div className="row"><form className="top-search" action="/problems"><Search size={15}/><input ref={search} type="search" name="q" aria-label="Search problems" placeholder="Search problems…"/><kbd>/</kbd></form><ThemeToggle/></div></header>
    <NetworkStatus/><main id="main" tabIndex={-1} className="main-content">{children}</main></div></div>
}
