import { ListChecks, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type RunSummary } from './api.ts';
import { time } from './format.ts';
import { Empty, Outcome, PageTitle } from './parts.tsx';

const FILTERS: [string, (run: RunSummary) => boolean][] = [
  ['Все', () => true],
  ['С дефектами', (r) => r.status === 'completed' && r.findings.length > 0],
  ['Без дефектов', (r) => r.status === 'completed' && r.findings.length === 0],
  ['С ошибкой', (r) => r.status === 'failed'],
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
      <PageTitle Icon={ListChecks} title="История проверок" count={runs?.length}><a className="btn" href="#/new"><Plus size={15} />Новая проверка</a></PageTitle>
      {error && <div className="alert" role="alert">{error}</div>}
      {runs?.length === 0 && <Empty Icon={ListChecks} title="Проверок пока нет">Здесь хранятся все проверки с находками и вашими решениями. Проще всего начать с примера.</Empty>}
      {runs && runs.length > 0 && (
        <>
          <div className="filters">
            <div className="tabs" role="group" aria-label="Фильтр">
              {FILTERS.map(([name, test], i) => (
                <button key={name} aria-pressed={i === filter} onClick={() => setFilter(i)}>{name} <span className="muted">{runs.filter(test).length}</span></button>
              ))}
            </div>
            <label className="search"><Search size={14} /><input aria-label="Поиск по проверкам" placeholder="Поиск..." value={text} onChange={(e) => setText(e.target.value)} /></label>
          </div>
          <div className="card scroll">
            {shown.length === 0 ? <span className="muted">Ничего не найдено.</span> : (
              <table>
                <thead><tr><th>#</th><th>Изменение</th><th>Результат</th><th>Ждут решения</th><th>Модель</th><th>Начало</th></tr></thead>
                <tbody>
                  {shown.map((run) => (
                    <tr key={run.id}>
                      <td>{run.id}</td>
                      <td><a href={`#/runs/${run.id}`}>{run.title}</a></td>
                      <td><Outcome run={run} /></td>
                      <td>{run.findings.filter((f) => !f.label).length || '–'}</td>
                      <td>{run.model}{run.mode === 'saved' && <span className="muted"> (сохранённый ответ)</span>}</td>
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
