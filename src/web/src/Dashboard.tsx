import { ArrowRight, CircleCheck, CircleX, LayoutDashboard, LoaderCircle, Plus, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Finding, type RunSummary } from './api.ts';
import { seconds, time } from './format.ts';
import { Empty, Outcome, SEVERITIES } from './parts.tsx';

const share = (part: number, all: number): string => `${((part / all) * 100).toFixed(1)}%`;

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <section className="card">
      <h2>{title}</h2>
      <table className="bars">
        <tbody>
          {rows.map(([name, count]) => (
            <tr key={name} title={`${name}: ${count}`} className={count ? '' : 'zero'}>
              <th scope="row">{name}</th>
              <td><div><i style={{ width: `${(count / max) * 100}%` }} /></div></td>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** Ring of the decisions people made on findings; the rows beside it carry the numbers. */
function Decisions({ findings }: { findings: Finding[] }) {
  const [hover, setHover] = useState<string>();
  const amount = (label?: string) => findings.filter((f) => f.label === label).length;
  const parts = [
    { name: 'Confirmed', count: amount('confirmed'), color: '#0abab5' },
    { name: 'Fixed', count: amount('fixed'), color: '#2f6fde' },
    { name: 'False positive', count: amount('false positive'), color: '#c8741f' },
    { name: 'No decision yet', count: amount(undefined), color: '#c9c8c3' },
  ];
  const shown = parts.filter((p) => p.count > 0);
  const gap = shown.length > 1 ? 0.8 : 0;
  const total = findings.length;
  const focus = parts.find((p) => p.name === hover);
  let from = 0;
  return (
    <section className="card">
      <h2>Decisions on findings</h2>
      <div className="ring">
        <div className="donut">
          <svg viewBox="0 0 180 180" aria-hidden="true">
            <circle cx="90" cy="90" r="62" fill="none" stroke="#f1f3f4" strokeWidth="20" />
            {shown.map((p) => {
              const part = (p.count / total) * 100;
              const arc = <circle key={p.name} cx="90" cy="90" r="62" fill="none" pathLength="100" stroke={p.color} strokeWidth="20" strokeDasharray={`${part - gap} ${100 - part + gap}`} strokeDashoffset={25 - from} opacity={hover && hover !== p.name ? 0.35 : 1} onMouseEnter={() => setHover(p.name)} onMouseLeave={() => setHover(undefined)} />;
              from += part;
              return arc;
            })}
          </svg>
          <span><b>{focus?.count ?? total}</b>{focus?.name ?? 'Total'}</span>
        </div>
        <ul>
          {parts.map((p) => (
            <li key={p.name} className={p.count ? '' : 'zero'} onMouseEnter={() => p.count && setHover(p.name)} onMouseLeave={() => setHover(undefined)}>
              <span><i style={{ background: p.color }} />{p.name}<b>{p.count}</b><small>{total ? share(p.count, total) : '–'}</small></span>
              <div><i style={{ width: total ? share(p.count, total) : 0, background: p.color }} /></div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RunIcon({ run }: { run: RunSummary }) {
  if (run.status === 'running') return <span className="round low"><LoaderCircle size={13} /></span>;
  if (run.status === 'failed') return <span className="round critical"><CircleX size={13} /></span>;
  return run.findings.length ? <span className="round high"><TriangleAlert size={13} /></span> : <span className="round completed"><CircleCheck size={13} /></span>;
}

function count(values: string[]): [string, number][] {
  const totals = new Map<string, number>();
  for (const v of values) totals.set(v, (totals.get(v) ?? 0) + 1);
  return [...totals].sort((a, b) => b[1] - a[1]);
}

export function Dashboard() {
  const [runs, setRuns] = useState<RunSummary[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    api.runs().then(setRuns, (e: Error) => setError(e.message));
  }, []);

  const done = runs?.filter((r) => r.status === 'completed') ?? [];
  const findings = done.flatMap((r) => r.findings);
  // A fixed finding was a real one. Findings without a decision are left out.
  const decided = findings.filter((f) => f.label);
  const real = decided.filter((f) => f.label !== 'false positive').length;
  const saved = done.filter((r) => r.mode === 'saved').length;

  return (
    <>
      <header>
        <div><h1>Welcome back</h1><p className="muted">Overview of your code reviews</p></div>
        <a className="btn" href="#/new"><Plus size={15} />New review</a>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs && done.length === 0 && <Empty Icon={LayoutDashboard} title="No finished reviews yet">Finish one review and this page shows the findings, their severity and your decisions.</Empty>}
      {done.length > 0 && (
        <>
          <div className="metrics">
            <div className="main"><span>Findings accepted</span><b>{decided.length ? real : '–'}{decided.length > 0 && <small>/ {decided.length}</small>}</b><em>{findings.length - decided.length} without a decision</em></div>
            <div><span>Finished reviews</span><b>{done.length}</b>{saved > 0 && <em>{saved} with a saved answer</em>}</div>
            <div className="red"><span>Critical findings</span><b>{findings.filter((f) => f.severity === 'critical').length}</b><em>of {findings.length} in total</em></div>
            <div><span>Average review time</span><b>{seconds(done.reduce((sum, r) => sum + r.durationMs, 0) / done.length)}</b></div>
          </div>
          <div className="split">
            <Decisions findings={findings} />
            <section className="card recent">
              <div className="title"><div><h2>Recent reviews</h2><small className="muted">Open one to see its findings</small></div><a href="#/runs">All runs <ArrowRight size={12} /></a></div>
              {runs!.slice(0, 5).map((run) => (
                <a key={run.id} href={`#/runs/${run.id}`}><RunIcon run={run} /><span>{run.title}</span><Outcome run={run} /><small>{time(run.createdAt)}</small></a>
              ))}
            </section>
          </div>
          {findings.length > 0 && (
            <div className="pair">
              <Bars title="Findings by severity" rows={SEVERITIES.map((s) => [s, findings.filter((f) => f.severity === s).length])} />
              <Bars title="Findings by type" rows={count(findings.map((f) => f.type))} />
            </div>
          )}
        </>
      )}
    </>
  );
}
