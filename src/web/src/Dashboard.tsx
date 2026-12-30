import { useEffect, useState } from 'react';
import { api, type RunSummary } from './api.ts';
import { seconds } from './format.ts';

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
  const severities = ['critical', 'high', 'medium', 'low'] as const;

  return (
    <>
      <header><h1>Dashboard</h1><a className="btn" href="#/new">New review</a></header>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs && done.length === 0 && <div className="card">No finished reviews yet. The dashboard fills after the first one.</div>}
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
          {findings.length > 0 && (
            <div className="pair">
              <Bars title="Findings by severity" rows={severities.map((s) => [s, findings.filter((f) => f.severity === s).length])} />
              <Bars title="Findings by type" rows={count(findings.map((f) => f.type))} />
            </div>
          )}
        </>
      )}
    </>
  );
}
