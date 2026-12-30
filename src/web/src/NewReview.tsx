import { ScanSearch } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Info } from './api.ts';
import { ConnectModel } from './ConnectModel.tsx';
import { DiffView } from './DiffView.tsx';
import { day } from './format.ts';
import { PageTitle } from './parts.tsx';

type Source = 'sample' | 'pull' | 'diff';
const SOURCES: [Source, string][] = [['sample', 'Пример'], ['pull', 'Pull request на GitHub'], ['diff', 'Вставить diff']];

/** `linked` is the pull request link typed on the home page; `onModel` is called when the model is connected or disconnected. */
export function NewReview({ linked, onModel }: { linked: string; onModel: () => void }) {
  const [info, setInfo] = useState<Info>();
  const [source, setSource] = useState<Source>(linked ? 'pull' : 'sample');
  const [sampleId, setSampleId] = useState('sql-injection');
  const [pullUrl, setPullUrl] = useState(linked);
  const [diff, setDiff] = useState('');
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = () => api.info().then(setInfo, (e: Error) => setError(e.message));
  useEffect(() => { void load(); }, []);

  const changed = () => { void load(); onModel(); };
  const sample = info?.samples.find((s) => s.id === sampleId);
  const filled = source === 'sample' ? !!sample : source === 'pull' ? !!pullUrl.trim() : !!diff.trim();

  async function start(mode: 'live' | 'saved') {
    setBusy(true);
    setError('');
    const input = source === 'sample' ? { sample: sampleId } : source === 'pull' ? { pullUrl } : { diff };
    try {
      const run = await api.start({ ...input, mode, approved });
      location.hash = `#/runs/${run.id}`;
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageTitle Icon={ScanSearch} title="Новая проверка" text="Выберите изменение. Модель ищет дефекты, а вы решаете, какие из них настоящие." />
      {error && <div className="alert" role="alert">{error}</div>}
      {info && (
        <div className="columns">
          <section className="card">
            <div className="tabs" role="group" aria-label="Откуда взять изменение">
              {SOURCES.map(([id, name]) => (
                <button key={id} aria-pressed={source === id} onClick={() => { setSource(id); setError(''); }}>{name}</button>
              ))}
            </div>
            {source === 'sample' && (
              <>
                <div className="samples">
                  {info.samples.map((s) => (
                    <label key={s.id} className={s.id === sampleId ? 'on' : ''}>
                      <input type="radio" name="sample" checked={s.id === sampleId} onChange={() => setSampleId(s.id)} />
                      {s.title}
                    </label>
                  ))}
                </div>
                {sample && <DiffView text={sample.diff} />}
              </>
            )}
            {source === 'pull' && (
              <label className="field">
                Ссылка на pull request
                <input type="url" value={pullUrl} onChange={(e) => setPullUrl(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
                <span className="muted">Только публичные репозитории.</span>
              </label>
            )}
            {source === 'diff' && (
              <label className="field">
                Вывод команды git diff
                <textarea rows={14} spellCheck={false} value={diff} onChange={(e) => setDiff(e.target.value)} placeholder="diff --git a/src/file.ts b/src/file.ts" />
              </label>
            )}
          </section>

          <section className="card side">
            {info.live ? (
              <>
                <h2><span className="dot" />{info.live.model}</h2>
                <label className="check">
                  <input type="checkbox" checked={approved} onChange={(e) => setApproved(e.target.checked)} />
                  <span>Мне можно отправить этот код в {info.live.provider}. Известные виды ключей и токенов удаляются заранее.</span>
                </label>
                <button className="btn" disabled={busy || !filled || !approved} onClick={() => start('live')}>
                  {busy ? 'Запускаем…' : 'Начать проверку'}
                </button>
                <button className="link" onClick={() => api.disconnect().then(changed)}>Отключить модель</button>
              </>
            ) : (
              <ConnectModel onConnected={changed} />
            )}
            {source === 'sample' && sample?.savedDate && (
              <button className={info.live ? 'btn ghost' : 'btn'} disabled={busy} onClick={() => start('saved')}>
                Показать сохранённый ответ от {day(sample.savedDate)}
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}
