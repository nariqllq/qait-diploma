import { useEffect, useState } from 'react';
import { api, type Label, type Run } from './api.ts';
import { FileView } from './DiffView.tsx';
import { day, lines, seconds } from './format.ts';

const LABELS: [Label, string][] = [['confirmed', 'Confirm'], ['false positive', 'False positive'], ['fixed', 'Fixed']];
const ORDER = { critical: 0, high: 1, medium: 2, low: 3 };

export function RunView({ id }: { id: number }) {
  const [run, setRun] = useState<Run>();
  const [selected, setSelected] = useState<number>();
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
    .sort((a, b) => ORDER[a.finding.severity] - ORDER[b.finding.severity]);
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
      {run.status === 'running' && <div className="card" role="status"><span className="spinner" />The model is reading the change. This can take up to 3 minutes.</div>}
      {run.status === 'failed' && <div className="alert" role="alert"><b>The review failed.</b> {run.error}</div>}
      {run.status === 'completed' && (
        <>
          <div className="facts">
            <div className="card"><span className="muted">Findings</span><b>{findings.length}</b></div>
            <div className="card"><span className="muted">Changed files</span><b>{run.files.length}</b></div>
            <div className="card"><span className="muted">Review time</span><b>{seconds(run.durationMs)}</b></div>
            <div className="card"><span className="muted">Tokens in / out</span><b>{run.inputTokens} / {run.outputTokens}</b></div>
            {run.known && run.known.total > 0 && (
              <div className="card"><span className="muted">Planted defects found</span><b>{run.known.found} of {run.known.total}</b></div>
            )}
          </div>
          {run.rejected.length > 0 && (
            <div className="note">{run.rejected.length} more removed by the check: {run.rejected.map((r) => r.reason).join('; ')}</div>
          )}
          {!current && <div className="card"><h2>No defects found</h2><p>The model has no remarks on this change.</p></div>}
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
                <p className="muted">{current.finding.location.file}, line {lines(current.finding.location)} · {current.finding.type} · model confidence {current.finding.confidence}</p>
                {file && <FileView file={file} location={current.finding.location} />}
                <p><b>Why:</b> {current.finding.explanation}</p>
                {current.finding.suggestion && <><p><b>Suggested fix:</b></p><p className="fix">{current.finding.suggestion}</p></>}
                <div className="actions" role="group" aria-label="Your decision">
                  {LABELS.map(([label, name]) => {
                    const on = current.finding.label === label;
                    return <button key={label} className="btn ghost" aria-pressed={on} onClick={() => setLabel(current.index, on ? null : label)}>{name}</button>;
                  })}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </>
  );
}
