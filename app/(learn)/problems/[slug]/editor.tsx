'use client'
import {useEffect,useRef,useState} from 'react'
import type {Language} from '@/lib/workspace/types'

interface Editor {
  getValue(): string
  setValue(value:string): void
  getModel(): unknown
  updateOptions(options:Record<string,unknown>): void
  onDidChangeModelContent(cb:()=>void): {dispose():void}
  dispose(): void
}
interface Monaco {
  editor:{
    create(el:HTMLElement,opts:Record<string,unknown>): Editor
    setTheme(theme:string): void
    setModelLanguage(model:unknown,lang:string): void
  }
}
interface Loader {
  (modules:string[],onLoad:()=>void,onError:(e:unknown)=>void):void
  config(config:unknown):void
}
type MonacoWindow = Window & {require?:Loader;monaco?:Monaco}
let pending: Promise<Monaco>|undefined
function loadMonaco():Promise<Monaco> {
  const browser = window as unknown as MonacoWindow
  if (browser.monaco) return Promise.resolve(browser.monaco)
  if (!pending) pending = new Promise<Monaco>((resolve,reject)=>{
    const script = document.createElement('script')
    script.src='/vendor/monaco/vs/loader.js'
    script.onerror=()=>reject(new Error('Editor assets unavailable'))
    script.onload=()=>{
      if (!browser.require) return reject(new Error('Editor loader unavailable'))
      browser.require.config({paths:{vs:'/vendor/monaco/vs'}})
      browser.require(['vs/editor/editor.main'],()=>browser.monaco?resolve(browser.monaco):reject(new Error('Editor unavailable')),reject)
    }
    document.head.appendChild(script)
  })
  return pending
}
export function CodeEditor({language,value,onChange,size,theme,available}:{language:Language;value:string;onChange:(next:string)=>void;size:number;theme:string;available:boolean}) {
  const host=useRef<HTMLDivElement>(null)
  const handle=useRef<Editor>()
  const api=useRef<Monaco>()
  const latest=useRef({value,onChange,language,size,theme})
  latest.current={value,onChange,language,size,theme}
  const [ready,setReady]=useState(false)
  useEffect(()=>{
    if (!available) return
    let active=true
    let change:{dispose():void}|undefined
    loadMonaco().then(monaco=>{
      if (!active || !host.current) return
      const opts=latest.current
      const editor=monaco.editor.create(host.current,{value:opts.value,language:opts.language,theme:opts.theme,fontSize:opts.size,
        automaticLayout:true,minimap:{enabled:false},ariaLabel:'Code editor',scrollBeyondLastLine:false,tabFocusMode:true})
      handle.current=editor
      api.current=monaco
      change=editor.onDidChangeModelContent(()=>latest.current.onChange(editor.getValue()))
      setReady(true)
    }).catch(()=>{if(active) setReady(false)})
    return ()=>{active=false; change?.dispose(); handle.current?.dispose(); handle.current=undefined;api.current=undefined}
  },[available])
  useEffect(()=>{
    if(!handle.current || !api.current) return
    if(handle.current.getValue()!==value) handle.current.setValue(value)
    api.current.editor.setModelLanguage(handle.current.getModel(),language)
    api.current.editor.setTheme(theme)
    handle.current.updateOptions({fontSize:size})
  },[language,value,size,theme,ready])
  return <div className={'ky-editor '+(theme==='vs'?'ky-editor-light':'')}>
    <div className="ky-monaco" ref={host} style={{visibility:ready?'visible':'hidden'}}/>
    {!ready && <textarea className="ky-code-input" aria-label="Code editor" spellCheck={false}
      autoCapitalize="off" autoCorrect="off" value={value} style={{fontSize:size}}
      onChange={e=>onChange(e.target.value)}/>}
  </div>
}
