import { Bug, CalendarDays, Flag, Search, Sparkles } from 'lucide-react';
import { useEffect, useState, type DragEvent } from 'react';
import { api, type Finding, type Label, type RunSummary } from './api.ts';
import { time } from './format.ts';
import { Empty, PageTitle, SEVERITIES, SEVERITY, typeName } from './parts.tsx';

const COLUMNS: { name: string; label: Label | null; tone: string }[] = [
  { name: 'Новые', label: null, tone: 'blue' },
  { name: 'Подтверждены', label: 'confirmed', tone: 'amber' },
  { name: 'Исправлены', label: 'fixed', tone: 'green' },
  { name: 'Ложные', label: 'false positive', tone: 'violet' },
];

interface Card { run: RunSummary; index: number; finding: Finding }

/** Findings of all reviews, sorted into columns by the decision a person made. */
export function Board() {
  const [runs, setRuns] = useState<RunSummary[]>();
  const [text, setText] = useState('');
  const [over, setOver] = useState<string>();
  const [error, setError] = useState('');
  useEffect(() => {
    api.runs().then(setRuns, (e: Error) => setError(e.message));
  }, []);

  const all: Card[] = (runs ?? []).flatMap((run) => run.findings.map((finding, index) => ({ run, index, finding })));
  const wanted = text.trim().toLowerCase();
  const cards = all
    .filter(({ run, finding }) => `${finding.title} ${typeName(finding.type)} ${finding.location.file} ${run.title}`.toLowerCase().includes(wanted))
    .sort((a, b) => SEVERITIES.indexOf(a.finding.severity) - SEVERITIES.indexOf(b.finding.severity));

  async function move(id: number, index: number, label: Label | null) {
    try {
      const updated = await api.label(id, index, label);
      setRuns((list) => list?.map((r) => (r.id === id ? { ...r, findings: r.findings.map((f, i) => (i === index ? updated : f)) } : r)));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  function drop(event: DragEvent, label: Label | null) {
    event.preventDefault();
    setOver(undefined);
    const [id, index] = event.dataTransfer.getData('text/plain').split(':').map(Number);
    if (all.some((c) => c.run.id === id && c.index === index)) void move(id!, index!, label);
  }

  return (
    <>
      <PageTitle Icon={Bug} title="Доска багов" count={all.length} text="Находки всех проверок. Перетащите карточку, чтобы записать решение, или откройте её, чтобы увидеть код.">
        <label className="search"><Search size={14} /><input aria-label="Поиск по находкам" placeholder="Поиск..." value={text} onChange={(e) => setText(e.target.value)} /></label>
      </PageTitle>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs && all.length === 0 && <Empty Icon={Bug} title="Находок пока нет">Когда проверка найдёт дефект, здесь появится его карточка.</Empty>}
      {all.length > 0 && (
        <div className="board">
          {COLUMNS.map(({ name, label, tone }) => {
            const own = cards.filter((c) => (c.finding.label ?? null) === label);
            return (
              <section key={name} aria-label={name} className={over === name ? 'over' : ''} onDragOver={(e) => { e.preventDefault(); setOver(name); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(undefined); }} onDrop={(e) => drop(e, label)}>
                <h2><span className={`tag ${tone}`}>{name}</span>{own.length}</h2>
                {own.map(({ run, index, finding }) => (
                  <a key={`${run.id}:${index}`} className="bug" href={`#/runs/${run.id}?finding=${index}`} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', `${run.id}:${index}`)}>
                    <span className="row"><span><CalendarDays size={12} />{time(run.createdAt)}</span><code>#{run.id}</code></span>
                    <b>{finding.title}</b>
                    <span className="snippet">{finding.explanation}</span>
                    <span className="row left"><span className="chip">{typeName(finding.type)}</span>{finding.location.file} · {Math.round(finding.confidence * 100)}%</span>
                    <span className="row foot"><span className={`flag ${finding.severity}`}><Flag size={12} />{SEVERITY[finding.severity]}</span><Sparkles size={13} aria-label="Найдено ИИ" /></span>
                  </a>
                ))}
                {own.length === 0 && <p className="muted">{wanted ? 'Ничего не найдено.' : 'Перетащите карточку сюда.'}</p>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
