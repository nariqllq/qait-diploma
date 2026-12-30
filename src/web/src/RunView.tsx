import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Label, type Run } from './api.ts';
import { FileView } from './DiffView.tsx';
import { day, lines, seconds } from './format.ts';
import { count, lang, t } from './i18n.tsx';
import { Help, LABEL, SEVERITIES, SeverityPills, typeName } from './parts.tsx';

const LABELS: [Label, string][] = [['confirmed', t('Confirm')], ['false positive', t('False positive')], ['fixed', t('Fixed')]];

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
        <h2>{total === 0 ? t('No defects found') : `${t('Found:')} ${count(total, ['defect', 'defects'], ['дефект', 'дефекта', 'дефектов'])}`}</h2>
        <p>
          {total === 0 ? t('The model has no remarks on this change.')
            : open === 0 ? t('You have decided on every finding.')
            : `${t('Waiting for your decision:')} ${open}.`}
          {run.known && (run.known.total > 0
            ? ` ${t('Planted in this sample:')} ${run.known.total}, ${t('found by the model:')} ${run.known.found}.`
            : ` ${t(total ? 'This sample has no planted defect, so check for a false alarm.' : 'This sample has no planted defect.')}`)}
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
      <h2 role="status"><span className="spinner" />{t('The model is reading the change')}</h2>
      <b aria-hidden="true">{Math.round((now - start) / 1000)} {t('s')}</b>
      <p className="muted">{t('Then QAIT checks that every finding points to the shown lines. The page opens the result by itself. The limit is 3 minutes.')}</p>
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
          <div className="muted"><a href="#/runs">{t('Runs')}</a> / #{run.id}</div>
          <h1>{run.title}</h1>
          {run.url && <a href={run.url} target="_blank" rel="noreferrer">{t('Open on GitHub')}</a>}
        </div>
        <a className="btn ghost" href="#/new">{t('New review')}</a>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {run.mode === 'saved' && run.answerDate && (
        <div className="note">{t('This is a saved answer of a real run, the model was not called now:')} {run.model}, {day(run.answerDate)}.{lang === 'ru' && run.findings.length > 0 && ' Модель отвечала на английском, здесь перевод.'}</div>
      )}
      {run.status === 'running' && <Waiting />}
      {run.status === 'failed' && <div className="alert" role="alert"><b>{t('The review failed.')}</b> {run.error}</div>}
      {run.status === 'completed' && (
        <>
          <Verdict run={run} />
          {run.rejected.length > 0 && (
            <div className="note">{t('Removed by the check of lines:')} {run.rejected.length}. {run.rejected.map((r) => r.reason).join('; ')}</div>
          )}
          {current && (
            <div className="columns even">
              <section className="card list" aria-label={t('Findings')}>
                {findings.map(({ finding, index }) => (
                  <button key={index} aria-pressed={index === current.index} onClick={() => setSelected(index)}>
                    <span className={`pill ${finding.severity}`}>{t(finding.severity)}</span>
                    <span>{finding.title}<small>{finding.location.file}:{lines(finding.location)}{finding.label && ` · ${LABEL[finding.label].toLowerCase()}`}</small></span>
                  </button>
                ))}
              </section>
              <section className="card">
                <div className="title"><h2>{current.finding.title}</h2><span className={`pill ${current.finding.severity}`}>{t(current.finding.severity)}</span></div>
                <p className="muted">{current.finding.location.file}; {t('lines')}: {lines(current.finding.location)} · {typeName(current.finding.type)} · {t('confidence')} {Math.round(current.finding.confidence * 100)}%</p>
                <div className="why"><h3>{t('Why it matters')}</h3><p>{current.finding.explanation}</p></div>
                {file && <FileView file={file} location={current.finding.location} />}
                {current.finding.suggestion && <div className="why fix"><h3>{t('How to fix it')}</h3><p>{current.finding.suggestion}</p></div>}
                <h3>{t('Your decision')}</h3>
                <div className="actions" role="group" aria-label={t('Your decision')}>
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
            <span>{t('Changed:')} {count(run.files.length, ['file', 'files'], ['файл', 'файла', 'файлов'])}</span>
            <span>{t('Review time:')} {seconds(run.durationMs)}</span>
            <span>{t('Tokens:')} {run.inputTokens} {t('in')}, {run.outputTokens} {t('out')}</span>
          </p>
          {current && <Help />}
        </>
      )}
    </>
  );
}
