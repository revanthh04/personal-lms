import { Empty,styles,when } from './ui';
export function Records({rows,labels}:{rows:Record<string,unknown>[];labels:Record<string,string>}) {
  if(!rows.length)return <Empty>No records yet.</Empty>;
  return <div className={styles.table}><table><thead><tr>{Object.entries(labels).map(([key,label])=><th key={key} scope="col">{label}</th>)}</tr></thead><tbody>{rows.map((row,i)=><tr key={i}>{Object.keys(labels).map(key=><td key={key}>{row[key] instanceof Date?when(row[key] as Date):row[key]==null?'—':String(row[key])}</td>)}</tr>)}</tbody></table></div>;
}
