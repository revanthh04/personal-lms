'use client';
import {ResponsiveContainer,BarChart,Bar,CartesianGrid,XAxis,YAxis,Tooltip} from 'recharts';
export default function CompletionsChart({days}:{days:{day:string;solved:number}[]}){
 return <><div aria-hidden="true" style={{height:175,minWidth:0}}><ResponsiveContainer width="100%" height="100%"><BarChart data={days} margin={{left:-18,right:14,top:8,bottom:0}}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4"/><XAxis dataKey="day" tickFormatter={(day:string)=>day.slice(5)} tick={{fill:'var(--muted)',fontSize:11}}/><YAxis allowDecimals={false} domain={[0,'auto']} tick={{fill:'var(--muted)',fontSize:11}}/><Tooltip contentStyle={{background:'var(--surface)',borderColor:'var(--border)',color:'var(--text)'}}/><Bar dataKey="solved" fill="var(--accent)" radius={[5,5,0,0]}/></BarChart></ResponsiveContainer></div>
 <details><summary>Daily counts (UTC)</summary><ul>{days.map(d=><li key={d.day}>{d.day} · {d.solved} solved</li>)}</ul></details></>;
}
