import { ArrowRight, CircleCheck, CircleX, LayoutDashboard, LoaderCircle, Plus, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Finding, type RunSummary } from './api.ts';
import { percent, seconds, time } from './format.ts';
import { t } from './i18n.tsx';
import { Empty, Outcome, SEVERITIES, typeName } from './parts.tsx';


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
    { name: t('Confirmed'), count: amount('confirmed'), color: '#0abab5' },
    { name: t('Fixed'), count: amount('fixed'), color: '#2f6fde' },
    { name: t('False positive'), count: amount('false positive'), color: '#c8741f' },
    { name: t('No decision yet'), count: amount(undefined), color: '#c9c8c3' },
  ];
  const shown = parts.filter((p) => p.count > 0);
  const gap = shown.length > 1 ? 0.8 : 0;
  const total = findings.length;
  const focus = parts.find((p) => p.name === hover);
  let from = 0;
  return (
    <section className="card">
      <h2>{t('Decisions on findings')}</h2>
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
          <span><b>{focus?.count ?? total}</b>{focus?.name ?? t('Total')}</span>
        </div>
        <ul>
          {parts.map((p) => (
            <li key={p.name} className={p.count ? '' : 'zero'} onMouseEnter={() => p.count && setHover(p.name)} onMouseLeave={() => setHover(undefined)}>
              <span><i style={{ background: p.color }} />{p.name}<b>{p.count}</b><small>{total ? percent(p.count / total) : '–'}</small></span>
              <div><i style={{ width: total ? `${(p.count / total) * 100}%` : 0, background: p.color }} /></div>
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
        <div><h1>{t('Welcome back')}</h1><p className="muted">{t('Overview of your code reviews')}</p></div>
        <a className="btn" href="#/new"><Plus size={15} />{t('New review')}</a>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs && done.length === 0 && <Empty Icon={LayoutDashboard} title={t('No finished reviews yet')}>{t('Finish one review and this page shows the findings, their severity and your decisions.')}</Empty>}
      {done.length > 0 && (
        <>
          <div className="metrics">
            <div className="main"><span>{t('Findings accepted')}</span><b>{decided.length ? real : '–'}{decided.length > 0 && <small>/ {decided.length}</small>}</b><em>{findings.length - decided.length} {t('without a decision')}</em></div>
            <div><span>{t('Finished reviews')}</span><b>{done.length}</b>{saved > 0 && <em>{t('with a saved answer:')} {saved}</em>}</div>
            <div className="red"><span>{t('Critical findings')}</span><b>{findings.filter((f) => f.severity === 'critical').length}</b><em>{t('all findings:')} {findings.length}</em></div>
            <div><span>{t('Average review time')}</span><b>{seconds(done.reduce((sum, r) => sum + r.durationMs, 0) / done.length)}</b></div>
          </div>
          <div className="split">
            <Decisions findings={findings} />
            <section className="card recent">
              <div className="title"><div><h2>{t('Recent reviews')}</h2><small className="muted">{t('Open one to see its findings')}</small></div><a href="#/runs">{t('All runs')} <ArrowRight size={12} /></a></div>
              {runs!.slice(0, 5).map((run) => (
                <a key={run.id} href={`#/runs/${run.id}`}><RunIcon run={run} /><span>{run.title}</span><Outcome run={run} /><small>{time(run.createdAt)}</small></a>
              ))}
            </section>
          </div>
          {findings.length > 0 && (
            <div className="pair">
              <Bars title={t('Findings by severity')} rows={SEVERITIES.map((s) => [t(s), findings.filter((f) => f.severity === s).length])} />
              <Bars title={t('Findings by type')} rows={count(findings.map((f) => typeName(f.type)))} />
            </div>
          )}
        </>
      )}
    </>
  );
}
