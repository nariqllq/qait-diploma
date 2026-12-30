import { ScanSearch } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, type Info } from './api.ts';
import { ConnectModel } from './ConnectModel.tsx';
import { DiffView } from './DiffView.tsx';
import { day } from './format.ts';
import { t } from './i18n.tsx';
import { PageTitle } from './parts.tsx';

type Source = 'sample' | 'pull' | 'diff';
const SOURCES: [Source, string][] = [['sample', t('Sample change')], ['pull', t('GitHub pull request')], ['diff', t('Paste a diff')]];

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
      <PageTitle Icon={ScanSearch} title={t('New review')} text={t('Choose a change. The model looks for defects, you decide which ones are real.')} />
      {error && <div className="alert" role="alert">{error}</div>}
      {info && (
        <div className="columns">
          <section className="card">
            <div className="tabs" role="group" aria-label={t('Source of the change')}>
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
                {t('Pull request link')}
                <input type="url" value={pullUrl} onChange={(e) => setPullUrl(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
                <span className="muted">{t('Public repositories only.')}</span>
              </label>
            )}
            {source === 'diff' && (
              <label className="field">
                {t('Output of git diff')}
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
                  <span>{t('I am allowed to send this code to')} {info.live.provider}. {t('Known kinds of keys and tokens are removed first.')}</span>
                </label>
                <button className="btn" disabled={busy || !filled || !approved} onClick={() => start('live')}>
                  {busy ? t('Starting…') : t('Start review')}
                </button>
                <button className="link" onClick={() => api.disconnect().then(changed)}>{t('Disconnect the model')}</button>
              </>
            ) : (
              <ConnectModel onConnected={changed} />
            )}
            {source === 'sample' && sample?.savedDate && (
              <button className={info.live ? 'btn ghost' : 'btn'} disabled={busy} onClick={() => start('saved')}>
                {t('Show saved answer of')} {day(sample.savedDate)}
              </button>
            )}
          </section>
        </div>
      )}
    </>
  );
}
