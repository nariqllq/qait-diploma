import { useState, type FormEvent } from 'react';
import { api } from './api.ts';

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
      <h2>Подключите модель</h2>
      <p>Для проверки нового кода нужен ключ Gemini. Создать его можно в <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a>.</p>
      <label className="field">
        API-ключ Gemini
        <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
        <span className="muted">Хранится только до остановки сервера.</span>
      </label>
      {error && <div className="alert" role="alert">{error}</div>}
      <button className="btn" disabled={busy || !key.trim()}>{busy ? 'Проверяем…' : 'Подключить'}</button>
    </form>
  );
}
