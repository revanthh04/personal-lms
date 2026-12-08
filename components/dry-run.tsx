const input = [2, 3, 1, 4];
const sums = input.map((_,i)=>input.slice(0,i+1).reduce((a,b)=>a+b,0));

export function DryRun() {
  return <figure className="dry-run" aria-label="Prefix sum example. Input 2, 3, 1, 4 produces running totals 2, 5, 6, 10.">
    <div className="dry-window"><div className="dry-bar"><span className="code-indicator">⌘</span> prefix_sum.java <span className="dry-dots">● ● ●</span></div>
    <div className="dry-content"><div className="dry-label">INPUT ARRAY</div><div className="dry-cells">{input.map((v,i)=><span key={i}>{v}</span>)}</div>
    <div className="dry-connect">{input.map((_,i)=><span key={i}>↓</span>)}</div>
    <div className="dry-cells totals">{sums.map((v,i)=><span key={i}>{v}</span>)}</div><div className="dry-label last">RUNNING TOTAL</div></div></div>
  </figure>;
}
