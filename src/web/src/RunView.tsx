import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Label, type Run } from './api.ts';
import { FileView } from './DiffView.tsx';
import { day, lines, seconds } from './format.ts';
import { Help, SEVERITIES, SeverityPills } from './parts.tsx';

const LABELS: [Label, string][] = [['confirmed', 'Confirm'], ['false positive', 'False positive'], ['fixed', 'Fixed']];

/** The result in one sentence, before any details. */
function Verdict({ run }: { run: Run }) {
  const total = run.findings.length;
  const open = run.findings.filter((f) => !f.label).length;
  const worst = SEVERITIES.find((s) => run.findings.some((f) => f.severity === s));
  const missed = !!run.known && run.known.found < run.known.total;
  const Icon = total || missed ? TriangleAlert : CircleCheck;
  return (
    <div className={`verdict ${worst ?? (missed ? 'medium' : 'completed')}`}>
      <Icon size={26} />
      <div>
        <h2>{total === 0 ? 'No defects found' : total === 1 ? `1 ${worst} defect found` : `${total} defects found`}</h2>
        <p>
          {total === 0 ? 'The model has no remarks on this change.'
            : open === 0 ? 'You have decided on every finding.'
            : `${open === 1 ? '1 finding waits' : `${open} findings wait`} for your decision.`}
          {run.known && (run.known.total > 0
            ? ` This sample has ${run.known.total} planted ${run.known.total === 1 ? 'defect' : 'defects'}, the model found ${run.known.found}.`
            : ` This sample has no planted defect${total ? ', so check for a false alarm' : ''}.`)}
        </p>
      </div>
      {total > 1 && <SeverityPills findings={run.findings} />}
    </div>
  );
}

function Waiting() {
  const [start] = useState(Date.now);
  const [now, setNow] = useState(start);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="card waiting">
      <h2 role="status"><span className="spinner" />The model is reading the change</h2>
      <b aria-hidden="true">{Math.round((now - start) / 1000)} s</b>
      <p className="muted">Then QAIT checks that every finding points to the shown lines. The page opens the result by itself. The limit is 3 minutes.</p>
    </div>
  );
}

/** `finding` is the finding to open first, when the page is opened from the board. */
export function RunView({ id, finding }: { id: number; finding: number | undefined }) {
  const [run, setRun] = useState<Run>();
  const [selected, setSelected] = useState(finding);
  const [error, setError] = useState('');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const load = async () => {
      try {
        const next = await api.run(id);
        if (!active) return;
        setRun(next);
        if (next.status === 'running') timer = setTimeout(load, 1000);
      } catch (e) {
        if (active) setError((e as Error).message);
      }
    };
    void load();
    return () => { active = false; clearTimeout(timer); };
  }, [id]);

  if (!run) return error ? <div className="alert" role="alert">{error}</div> : null;

  // The index is the address of a finding in the API, so it is kept when the list is sorted.
  const findings = run.findings
    .map((finding, index) => ({ finding, index }))
    .sort((a, b) => SEVERITIES.indexOf(a.finding.severity) - SEVERITIES.indexOf(b.finding.severity));
  const current = findings.find((f) => f.index === selected) ?? findings[0];
  const file = current && run.files.find((f) => f.path === current.finding.location.file);

  async function setLabel(index: number, label: Label | null) {
    try {
      const updated = await api.label(id, index, label);
      setRun((r) => r && { ...r, findings: r.findings.map((f, i) => (i === index ? updated : f)) });
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <>
      <header>
        <div>
          <div className="muted"><a href="#/runs">Runs</a> / #{run.id}</div>
          <h1>{run.title}</h1>
          {run.url && <a href={run.url} target="_blank" rel="noreferrer">Open on GitHub</a>}
        </div>
        <a className="btn ghost" href="#/new">New review</a>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {run.mode === 'saved' && run.answerDate && (
        <div className="note">This is the saved answer of a real {run.model} run on {day(run.answerDate)}. The model was not called now.</div>
      )}
      {run.status === 'running' && <Waiting />}
      {run.status === 'failed' && <div className="alert" role="alert"><b>The review failed.</b> {run.error}</div>}
      {run.status === 'completed' && (
        <>
          <Verdict run={run} />
          {run.rejected.length > 0 && (
            <div className="note">{run.rejected.length} more removed by the check: {run.rejected.map((r) => r.reason).join('; ')}</div>
          )}
          {current && (
            <div className="columns even">
              <section className="card list" aria-label="Findings">
                {findings.map(({ finding, index }) => (
                  <button key={index} aria-pressed={index === current.index} onClick={() => setSelected(index)}>
                    <span className={`pill ${finding.severity}`}>{finding.severity}</span>
                    <span>{finding.title}<small>{finding.location.file}:{lines(finding.location)}{finding.label && ` · ${finding.label}`}</small></span>
                  </button>
                ))}
              </section>
              <section className="card">
                <div className="title"><h2>{current.finding.title}</h2><span className={`pill ${current.finding.severity}`}>{current.finding.severity}</span></div>
                <p className="muted">{current.finding.location.file}, line {lines(current.finding.location)} · {current.finding.type} · confidence {Math.round(current.finding.confidence * 100)}%</p>
                <div className="why"><h3>Why it matters</h3><p>{current.finding.explanation}</p></div>
                {file && <FileView file={file} location={current.finding.location} />}
                {current.finding.suggestion && <div className="why fix"><h3>How to fix it</h3><p>{current.finding.suggestion}</p></div>}
                <h3>Your decision</h3>
                <div className="actions" role="group" aria-label="Your decision">
                  {LABELS.map(([label, name]) => {
                    const on = current.finding.label === label;
                    return <button key={label} className="btn ghost" aria-pressed={on} onClick={() => setLabel(current.index, on ? null : label)}>{name}</button>;
                  })}
                </div>
              </section>
            </div>
          )}
          <p className="muted meta">
            <span>{run.model}</span>
            <span>{run.files.length} changed {run.files.length === 1 ? 'file' : 'files'}</span>
            <span>Review time {seconds(run.durationMs)}</span>
            <span>Tokens: {run.inputTokens} in, {run.outputTokens} out</span>
          </p>
          {current && <Help />}
        </>
      )}
    </>
  );
}
