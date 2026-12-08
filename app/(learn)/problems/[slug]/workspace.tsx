'use client'
import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import {ArrowLeft, ArrowUpRight, BookOpen, Bookmark, Check, Clock3, Code2, Flag, History, NotebookPen, Play, Save, Sparkles, Terminal} from 'lucide-react'
import {runCode, saveBookmark, saveDraft, saveNote, saveProgress} from '@/lib/workspace/actions'
import {languageLabels,languages,progressLabels,type ActionResult,type CaseFeedback,type Language,type ProgressStatus,type PublicCase,type SubmissionView,type WorkspaceProblem} from '@/lib/workspace/types'
import {CodeEditor} from './editor'

type Props={
  problem:WorkspaceProblem; sources:{name:string;url:string}[]; cases:PublicCase[];
  drafts:{language:Language;code:string}[]; note:string; progress?:{status:ProgressStatus;confidence:number|null;verification:string};
  bookmarked:boolean; history:SubmissionView[]; prerequisites:{title:string;slug:string}[]; preferred:Language;
  monacoAvailable:boolean; judgeAvailable:boolean
}
export function Workspace(props:Props) {
  const {problem,cases}=props
  const router=useRouter()
  const [language,setLanguage]=useState<Language>(props.preferred)
  const [codes,setCodes]=useState<Record<Language,string>>(()=>({
    java:problem.starter_java || '',python:problem.starter_python || '',cpp:problem.starter_cpp || '',
    ...Object.fromEntries(props.drafts.map(d=>[d.language,d.code])),
  }))
  const [note,setNote]=useState(props.note)
  const [status,setStatus]=useState<ProgressStatus>(props.progress?.status || 'not_started')
  const [confidence,setConfidence]=useState(props.progress?.confidence || 3)
  useEffect(()=>{
    setStatus(props.progress?.status || 'not_started')
    setConfidence(props.progress?.confidence || 3)
  },[props.progress?.status,props.progress?.confidence])
  const [bookmarked,setBookmarked]=useState(props.bookmarked)
  const [size,setSize]=useState(14)
  const [theme,setTheme]=useState('vs-dark')
  const [stdin,setStdin]=useState(cases[0]?.stdin || '')
  const [expected,setExpected]=useState(cases[0]?.expected_output || '')
  const [feedback,setFeedback]=useState<CaseFeedback[]>([])
  const [busy,setBusy]=useState('')
  const locked=useRef(false)
  const [message,setMessage]=useState<ActionResult>()
  const [pane,setPane]=useState<'exercise'|'editor'>('exercise')
  async function act(name:string,fn:()=>Promise<ActionResult>) {
    if(locked.current) return false
    locked.current=true
    setBusy(name)
    setMessage(undefined)
    try {
      const result=await fn()
      setMessage(result)
      if(result.feedback) setFeedback(result.feedback)
      if(result.ok) router.refresh()
      return result.ok
    } catch {
      setMessage({ok:false,message:'Could not save or contact the server. Your changes are still in this tab.'})
      return false
    } finally {locked.current=false;setBusy('')}
  }
  const saveCurrent=()=>act('draft',()=>saveDraft(problem.slug,language,codes[language]))
  const saveRef=useRef(saveCurrent)
  saveRef.current=saveCurrent
  useEffect(()=>{
    function shortcut(event:KeyboardEvent) {
      if((event.metaKey||event.ctrlKey) && event.key.toLowerCase()==='s'){
        event.preventDefault()
        void saveRef.current()
      }
    }
    window.addEventListener('keydown',shortcut)
    return ()=>window.removeEventListener('keydown',shortcut)
  },[])
  return <div className="page ky-workspace">
    <Link className="ky-back" href="/problems"><ArrowLeft size={15}/>Problem library</Link>
    <header className="ky-heading"><div><div className="eyebrow">Practice workspace</div><h1>{problem.title}</h1>
      <div className="ky-meta"><span className="badge">{problem.difficulty}</span><Link href={'/topics/'+problem.topic_slug}>{problem.topic_title}</Link>
        <span><Clock3 size={14}/>{problem.estimated_minutes} min</span></div></div>
      <button className="button secondary" aria-pressed={bookmarked} disabled={!!busy} onClick={async()=>{
        const next=!bookmarked
        if(await act('bookmark',()=>saveBookmark(problem.slug,next))) setBookmarked(next)
      }}><Bookmark size={16} fill={bookmarked?'currentColor':'none'}/>{bookmarked?'Bookmarked':'Bookmark for revision'}</button>
    </header>
    <div className="ky-mobile-switch" aria-label="Workspace views">
      <button aria-pressed={pane==='exercise'} onClick={()=>setPane('exercise')}><BookOpen size={16}/>Exercise</button>
      <button aria-pressed={pane==='editor'} onClick={()=>setPane('editor')}><Code2 size={16}/>Editor</button>
    </div>
    <div className="ky-split" data-mobile-pane={pane}>
      <section className="ky-pane ky-exercise">
        <div className="ky-pane-head"><BookOpen size={17}/><h2>Exercise</h2><small>{problem.kind==='original'?'Original practice':'External reference'}</small></div>
        <div className="ky-section"><p className="ky-statement">{problem.description}</p>
          {props.sources.length>0 && <div className="ky-sources">{props.sources.map(source=><a key={source.url} href={source.url} target="_blank" rel="noreferrer">
            {problem.kind==='external'?'Open on ':''}{source.name}<ArrowUpRight size={15}/></a>)}</div>}
          {props.prerequisites.length>0 && <p className="muted">Prerequisites · {props.prerequisites.map((topic,i)=><span key={topic.slug}>{i>0?' · ':''}<Link href={'/topics/'+topic.slug}>{topic.title}</Link></span>)}</p>}
          {cases.length>0 && <div className="ky-samples"><h3>Examples</h3>{cases.map((item,i)=><div key={i} className="ky-example">
            <div><small>Input {i+1}</small><pre>{item.stdin || '(empty)'}</pre></div>
            <div><small>Expected output</small><pre>{item.expected_output || '(empty)'}</pre></div></div>)}</div>}
        </div>
        <div className="ky-section"><h3><Flag size={16}/>Your progress</h3>
          <div className="ky-fields"><label>Progress<select value={status} onChange={e=>setStatus(e.target.value as ProgressStatus)}>
            {Object.entries(progressLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
            <label>Confidence<select value={confidence} onChange={e=>setConfidence(Number(e.target.value))}>
              {[1,2,3,4,5].map(n=><option key={n} value={n}>{n} / 5</option>)}</select></label></div>
          <button className="button secondary" disabled={!!busy} onClick={()=>act('progress',()=>saveProgress(problem.slug,status,confidence))}><Check size={15}/>{busy==='progress'?'Saving…':'Save progress'}</button>
          {props.progress && <small className="ky-proof">{props.progress.verification==='verified'?'Verified evaluation':props.progress.verification==='imported'?'Imported history':'Manually tracked'}</small>}
        </div>
        <div className="ky-section"><label className="ky-note-label" htmlFor="practice-note"><NotebookPen size={16}/>Practice note</label>
          <textarea id="practice-note" value={note} onChange={e=>setNote(e.target.value)} placeholder="Write down your approach, an edge case, or a question." rows={4} maxLength={16000}/>
          <button className="button secondary" disabled={!!busy} onClick={()=>act('note',()=>saveNote(problem.slug,note))}><Save size={15}/>{busy==='note'?'Saving…':'Save note'}</button>
        </div>
        <div className="ky-section"><h3><Sparkles size={16}/>Ask your tutor</h3><div className="ky-links">
          <Link href={'/ai-tutor?coach=hint&problem='+encodeURIComponent(problem.slug)}>Get a hint <ArrowUpRight size={14}/></Link>
          <Link href={'/ai-tutor?coach=complexity&problem='+encodeURIComponent(problem.slug)}>Discuss complexity <ArrowUpRight size={14}/></Link></div>
        </div>
      </section>
      <section className="ky-pane ky-editor-pane">
        <div className="ky-pane-head"><Code2 size={17}/><h2>Code editor</h2><small>{language==='java'?'Main.java':language==='python'?'main.py':'main.cpp'}</small></div>
        <div className="ky-editor-tools"><label>Language<select value={language} onChange={e=>setLanguage(e.target.value as Language)}>
          {languages.map(lang=><option key={lang} value={lang}>{languageLabels[lang]}</option>)}</select></label>
          <label>Font size<select value={size} onChange={e=>setSize(Number(e.target.value))}>{[12,14,16,18,20].map(n=><option key={n} value={n}>{n}px</option>)}</select></label>
          <label>Editor theme<select value={theme} onChange={e=>setTheme(e.target.value)}><option value="vs-dark">Dark</option><option value="vs">Light</option></select></label>
        </div>
        <CodeEditor language={language} value={codes[language]} onChange={value=>setCodes(prev=>({...prev,[language]:value}))}
          size={size} theme={theme} available={props.monacoAvailable}/>
        <div className="ky-editor-footer"><span>{codes[language].split('\n').length} lines</span><button className="button" onClick={saveCurrent} disabled={!!busy}><Save size={15}/>{busy==='draft'?'Saving…':'Save draft'}</button></div>
        {problem.kind==='original' ? <div className="ky-section"><h3><Terminal size={16}/>Test console</h3>
          {!props.judgeAvailable && <p className="ky-runner-status"><span/>Runner offline · Draft editing is available.</p>}
          <div className="ky-fields"><label>Test input<textarea rows={2} value={stdin} onChange={e=>setStdin(e.target.value)} maxLength={8192}/></label>
          <label>Expected output<textarea rows={2} value={expected} onChange={e=>setExpected(e.target.value)} maxLength={8192}/></label></div>
          <div className="ky-actions"><button className="button secondary" disabled={!!busy||!props.judgeAvailable} onClick={()=>{setFeedback([]);void act('run',()=>runCode(problem.slug,language,codes[language],'run',stdin,expected))}}><Play size={15}/>{busy==='run'?'Running…':'Run test'}</button>
            <button className="button" disabled={!!busy||!props.judgeAvailable} onClick={()=>{setFeedback([]);void act('evaluate',()=>runCode(problem.slug,language,codes[language],'evaluate'))}}>{busy==='evaluate'?'Evaluating…':'Evaluate solution'}</button></div>
          {feedback.length>0 && <ol className="ky-feedback">{feedback.map(f=><li key={f.position}>{f.hidden?'Private test':'Public test'} · {f.verdict}{f.output && <pre>{f.output}</pre>}</li>)}</ol>}
        </div> : <div className="ky-section"><p className="muted">Save your implementation here. Use the source platform for test cases and submissions.</p></div>}
        <div className="ky-section"><h3><History size={16}/>Submission history</h3>
          {props.history.length>0?<ul className="ky-history">{props.history.map(s=><li key={s.id}><span>{languageLabels[s.language]} · {s.mode==='run'?'Custom test':'Evaluation'}</span><span>{s.status} · {s.created_at.slice(0,10)}</span></li>)}</ul>:<p className="muted">Your first run or evaluation will appear here.</p>}
        </div>
      </section>
    </div>
    <div className={'ky-notice '+(message?.ok?'positive':'')} role="status" aria-live="polite">{message?.message || ''}</div>
  </div>
}
