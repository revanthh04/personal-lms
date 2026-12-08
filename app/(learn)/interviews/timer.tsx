"use client";
import {useEffect,useState} from "react";
export default function Countdown({expires}:{expires:number}) {
  const [left,setLeft]=useState<number|null>(null);
  useEffect(()=>{const tick=()=>setLeft(Math.max(0,Math.ceil((expires-Date.now())/1000)));tick();const interval=setInterval(tick,1000);return ()=>clearInterval(interval);},[expires]);
  return <p>{left===null?"Loading timer…":left===0?"Time elapsed. Finish your reflection below.":Math.floor(left/60)+"m "+(left%60)+"s remaining"}</p>;
}
