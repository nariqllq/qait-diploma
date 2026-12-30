import { ListChecks, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type RunSummary } from './api.ts';
import { time } from './format.ts';
import { Empty, Outcome, PageTitle } from './parts.tsx';

const FILTERS: [string, (run: RunSummary) => boolean][] = [
  ['All', () => true],
  ['With defects', (r) => r.status === 'completed' && r.findings.length > 0],
  ['No defects', (r) => r.status === 'completed' && r.findings.length === 0],
  ['Failed', (r) => r.status === 'failed'],
];

export function RunList() {
  const [runs, setRuns] = useState<RunSummary[]>();
  const [filter, setFilter] = useState(0);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    api.runs().then(setRuns, (e: Error) => setError(e.message));
  }, []);
  const shown = runs?.filter((r) => FILTERS[filter]![1](r) && r.title.toLowerCase().includes(text.trim().toLowerCase())) ?? [];
  return (
    <>
      <PageTitle Icon={ListChecks} title="Runs" count={runs?.length}><a className="btn" href="#/new"><Plus size={15} />New review</a></PageTitle>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs?.length === 0 && <Empty Icon={ListChecks} title="No reviews yet">Every review is kept here with its findings and your decisions. A sample change is the quickest start.</Empty>}
      {runs && runs.length > 0 && (
        <>
          <div className="filters">
            <div className="tabs" role="group" aria-label="Filter">
              {FILTERS.map(([name, test], i) => (
                <button key={name} aria-pressed={i === filter} onClick={() => setFilter(i)}>{name} <span className="muted">{runs.filter(test).length}</span></button>
              ))}
            </div>
            <label className="search"><Search size={14} /><input aria-label="Search runs" placeholder="Search..." value={text} onChange={(e) => setText(e.target.value)} /></label>
          </div>
          <div className="card scroll">
            {shown.length === 0 ? <span className="muted">No reviews match.</span> : (
              <table>
                <thead><tr><th>#</th><th>Change</th><th>Result</th><th>To decide</th><th>Model</th><th>Started</th></tr></thead>
                <tbody>
                  {shown.map((run) => (
                    <tr key={run.id}>
                      <td>{run.id}</td>
                      <td><a href={`#/runs/${run.id}`}>{run.title}</a></td>
                      <td><Outcome run={run} /></td>
                      <td>{run.findings.filter((f) => !f.label).length || '–'}</td>
                      <td>{run.model}{run.mode === 'saved' && <span className="muted"> (saved answer)</span>}</td>
                      <td className="muted">{time(run.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </>
      )}
    </>
  );
}
