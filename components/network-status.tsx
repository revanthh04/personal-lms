'use client';
import {useEffect,useState} from 'react';
export default function NetworkStatus(){
 const [offline,setOffline]=useState(false);
 useEffect(()=>{function sync(){setOffline(!navigator.onLine)}sync();window.addEventListener('offline',sync);window.addEventListener('online',sync);return ()=>{window.removeEventListener('offline',sync);window.removeEventListener('online',sync)}},[]);
 return offline?<div role="status" className="network-status">You’re offline. Reconnect before saving your work.</div>:null;
}
