import { CircleCheck, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Label, type Run } from './api.ts';
import { FileView } from './DiffView.tsx';
import { day, lines, plural, seconds } from './format.ts';
import { Help, LABEL, SEVERITIES, SEVERITY, SeverityPills, typeName } from './parts.tsx';

const LABELS: [Label, string][] = [['confirmed', 'Подтвердить'], ['false positive', 'Ложная'], ['fixed', 'Исправлена']];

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
        <h2>{total === 0 ? 'Дефектов не найдено' : `Найдено: ${plural(total, 'дефект', 'дефекта', 'дефектов')}`}</h2>
        <p>
          {total === 0 ? 'У модели нет замечаний к этому изменению.'
            : open === 0 ? 'Вы приняли решение по всем находкам.'
            : `Ждут вашего решения: ${open}.`}
          {run.known && (run.known.total > 0
            ? ` Заложено в примере: ${run.known.total}, модель нашла: ${run.known.found}.`
            : ` В этом примере нет заложенных дефектов${total ? ', проверьте, не ложная ли это тревога' : ''}.`)}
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
      <h2 role="status"><span className="spinner" />Модель читает изменение</h2>
      <b aria-hidden="true">{Math.round((now - start) / 1000)} с</b>
      <p className="muted">Затем QAIT проверит, что каждая находка указывает на показанные строки. Результат откроется сам. Предел: 3 минуты.</p>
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
          <div className="muted"><a href="#/runs">История</a> / #{run.id}</div>
          <h1>{run.title}</h1>
          {run.url && <a href={run.url} target="_blank" rel="noreferrer">Открыть на GitHub</a>}
        </div>
        <a className="btn ghost" href="#/new">Новая проверка</a>
      </header>
      {error && <div className="alert" role="alert">{error}</div>}
      {run.mode === 'saved' && run.answerDate && (
        <div className="note">Это сохранённый ответ настоящего запуска {run.model} от {day(run.answerDate)}, сейчас модель не вызывалась.{run.findings.length > 0 && ' Модель отвечала на английском, здесь перевод.'}</div>
      )}
      {run.status === 'running' && <Waiting />}
      {run.status === 'failed' && <div className="alert" role="alert"><b>Проверка не удалась.</b> {run.error}</div>}
      {run.status === 'completed' && (
        <>
          <Verdict run={run} />
          {run.rejected.length > 0 && (
            <div className="note">Отброшено проверкой строк: {run.rejected.length}. {run.rejected.map((r) => r.reason).join('; ')}</div>
          )}
          {current && (
            <div className="columns even">
              <section className="card list" aria-label="Находки">
                {findings.map(({ finding, index }) => (
                  <button key={index} aria-pressed={index === current.index} onClick={() => setSelected(index)}>
                    <span className={`pill ${finding.severity}`}>{SEVERITY[finding.severity]}</span>
                    <span>{finding.title}<small>{finding.location.file}:{lines(finding.location)}{finding.label && ` · ${LABEL[finding.label]}`}</small></span>
                  </button>
                ))}
              </section>
              <section className="card">
                <div className="title"><h2>{current.finding.title}</h2><span className={`pill ${current.finding.severity}`}>{SEVERITY[current.finding.severity]}</span></div>
                <p className="muted">{current.finding.location.file}, {current.finding.location.startLine === current.finding.location.endLine ? 'строка' : 'строки'} {lines(current.finding.location)} · {typeName(current.finding.type)} · уверенность {Math.round(current.finding.confidence * 100)}%</p>
                <div className="why"><h3>Почему это важно</h3><p>{current.finding.explanation}</p></div>
                {file && <FileView file={file} location={current.finding.location} />}
                {current.finding.suggestion && <div className="why fix"><h3>Как исправить</h3><p>{current.finding.suggestion}</p></div>}
                <h3>Ваше решение</h3>
                <div className="actions" role="group" aria-label="Ваше решение">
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
            <span>Изменено: {plural(run.files.length, 'файл', 'файла', 'файлов')}</span>
            <span>Время проверки: {seconds(run.durationMs)}</span>
            <span>Токены: {run.inputTokens} на входе, {run.outputTokens} на выходе</span>
          </p>
          {current && <Help />}
        </>
      )}
    </>
  );
}
