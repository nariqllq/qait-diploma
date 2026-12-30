import { useEffect, useState } from 'react';
import { api, type RunSummary } from './api.ts';
import { time } from './format.ts';

export function RunList() {
  const [runs, setRuns] = useState<RunSummary[]>();
  const [error, setError] = useState('');
  useEffect(() => {
    api.runs().then(setRuns, (e: Error) => setError(e.message));
  }, []);
  return (
    <>
      <header><h1>Runs</h1><a className="btn" href="#/new">New review</a></header>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs?.length === 0 && <div className="card">No reviews yet. Start with a sample change.</div>}
      {runs && runs.length > 0 && (
        <div className="card scroll">
          <table>
            <thead><tr><th>#</th><th>Change</th><th>Status</th><th>Findings</th><th>Model</th><th>Started</th></tr></thead>
            <tbody>
              {runs.map((run) => (
                <tr key={run.id}>
                  <td>{run.id}</td>
                  <td><a href={`#/runs/${run.id}`}>{run.title}</a></td>
                  <td><span className={`pill ${run.status}`}>{run.status}</span></td>
                  <td>{run.status === 'completed' ? run.findings.length : '–'}</td>
                  <td>{run.model}{run.mode === 'saved' && <span className="muted"> (saved answer)</span>}</td>
                  <td className="muted">{time(run.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
