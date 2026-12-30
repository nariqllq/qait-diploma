import { useState, type FormEvent } from 'react';
import { api } from './api.ts';
import { t } from './i18n.tsx';

export function ConnectModel({ onConnected }: { onConnected: () => void }) {
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.connect(key);
      onConnected();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form className="connect" onSubmit={submit}>
      <h2>{t('Connect the model')}</h2>
      <p>{t('To review new code, add a Gemini key. Create one in')} <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</p>
      <label className="field">
        {t('Gemini API key')}
        <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <span className="muted">{t('Kept only until the server stops.')}</span>
      </label>
      {error && <div className="alert" role="alert">{error}</div>}
      <button className="btn" disabled={busy || !key.trim()}>{busy ? t('Checking…') : t('Connect')}</button>
    </form>
  );
}
