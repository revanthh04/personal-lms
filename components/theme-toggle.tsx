'use client';
import {useEffect,useState} from 'react';
import {Moon,Sun} from 'lucide-react';

export default function ThemeToggle() {
  const [light,setLight]=useState(false);
  useEffect(()=>{let choice=false; try{choice=localStorage.getItem('personal-lms-theme')==='light'}catch{} document.documentElement.dataset.theme=choice?'light':'dark';setLight(choice)},[]);
  function toggle(){const next=!light;setLight(next);document.documentElement.dataset.theme=next?'light':'dark';try{localStorage.setItem('personal-lms-theme',next?'light':'dark')}catch{}}
  return <button type="button" className="icon-button theme-toggle" aria-label={'Switch to '+(light?'dark':'light')+' theme'} title={'Switch to '+(light?'dark':'light')+' theme'} onClick={toggle}>{light?<Moon size={17}/>:<Sun size={17}/>}</button>
}
