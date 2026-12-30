import { LayoutDashboard } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Finding, type RunSummary } from './api.ts';
import { seconds, time } from './format.ts';
import { Empty, Outcome, SEVERITIES } from './parts.tsx';

/** Ring of the decisions people made on findings; the list beside it carries the numbers. */
function Decisions({ findings }: { findings: Finding[] }) {
  const amount = (label?: string) => findings.filter((f) => f.label === label).length;
  const parts = [
    { name: 'Confirmed', count: amount('confirmed'), color: '#0a9f9a' },
    { name: 'Fixed', count: amount('fixed'), color: '#2f6fde' },
    { name: 'False positive', count: amount('false positive'), color: '#c8741f' },
    { name: 'No decision yet', count: amount(undefined), color: '#d5d4cf' },
  ];
  const shown = parts.filter((p) => p.count > 0);
  const gap = shown.length > 1 ? 1.2 : 0;
  let from = 0;
  return (
    <section className="card">
      <h2>Decisions on findings</h2>
      <div className="ring">
        <svg viewBox="0 0 42 42" width="190" height="190" aria-hidden="true">
          {shown.map((p) => {
            const share = (p.count / findings.length) * 100;
            const arc = <circle key={p.name} cx="21" cy="21" r="15.915" fill="none" stroke={p.color} strokeWidth="5" strokeDasharray={`${share - gap} ${100 - share + gap}`} strokeDashoffset={25 - from}><title>{p.name}: {p.count}</title></circle>;
            from += share;
            return arc;
          })}
          <text x="21" y="21.5" textAnchor="middle" fontSize="8" fontWeight="600">{findings.length}</text>
          <text x="21" y="26" textAnchor="middle" fontSize="3.2">{findings.length === 1 ? 'finding' : 'findings'}</text>
        </svg>
        <ul>{parts.map((p) => <li key={p.name}><i style={{ background: p.color }} />{p.name}<b>{p.count}</b></li>)}</ul>
      </div>
    </section>
  );
}

function Bars({ title, rows }: { title: string; rows: [string, number][] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <section className="card">
      <h2>{title}</h2>
      <table className="bars">
        <tbody>
          {rows.map(([name, count]) => (
            <tr key={name} title={`${name}: ${count}`}>
              <th scope="row">{name}</th>
              <td><div style={{ width: `${(count / max) * 100}%` }} /></td>
              <td>{count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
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
      <header><h1>Dashboard</h1><a className="btn" href="#/new">New review</a></header>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs && done.length === 0 && <Empty Icon={LayoutDashboard} title="No finished reviews yet">Finish one review and this page shows the findings, their severity and your decisions.</Empty>}
      {done.length > 0 && (
        <>
          <div className="facts">
            <div className="card"><span className="muted">Finished reviews</span><b>{done.length}</b></div>
            <div className="card"><span className="muted">Findings</span><b>{findings.length}</b></div>
            <div className="card"><span className="muted">Average review time</span><b>{seconds(done.reduce((sum, r) => sum + r.durationMs, 0) / done.length)}</b></div>
            <div className="card">
              <span className="muted">Findings accepted by users</span>
              <b>{decided.length ? `${real} of ${decided.length}` : '–'}</b>
              {findings.length > decided.length && <span className="muted">{findings.length - decided.length} without a decision</span>}
            </div>
          </div>
          {saved > 0 && <p className="muted">{saved} of {done.length} reviews show saved answers of an earlier model run.</p>}
          <div className="pair">
            {findings.length > 0 && <Decisions findings={findings} />}
            <section className="card recent">
              <div className="title"><h2>Recent reviews</h2><a href="#/runs">All runs</a></div>
              {runs!.slice(0, 4).map((run) => (
                <a key={run.id} href={`#/runs/${run.id}`}><span>{run.title}<small>{time(run.createdAt)}</small></span><Outcome run={run} /></a>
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
