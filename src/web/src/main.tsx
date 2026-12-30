import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Dashboard } from './Dashboard.tsx';
import { NewReview } from './NewReview.tsx';
import { RunList } from './RunList.tsx';
import { RunView } from './RunView.tsx';
import './style.css';

const PLANNED = ['UI test scenarios', 'Unified report'];

function useHash(): string {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => setHash(location.hash);
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return hash;
}

function App() {
  const hash = useHash();
  const run = /^#\/runs\/(\d+)$/.exec(hash);
  const history = hash === '#/runs';
  const dashboard = hash === '#/dashboard';
  return (
    <div className="screen">
      <aside>
        <a className="logo" href="#/"><i />QAIT</a>
        <nav>
          <a href="#/" className={!run && !history && !dashboard ? 'on' : ''}>New review</a>
          <a href="#/runs" className={run || history ? 'on' : ''}>Runs</a>
          <a href="#/dashboard" className={dashboard ? 'on' : ''}>Dashboard</a>
        </nav>
        <div className="planned">
          <span>Planned</span>
          {PLANNED.map((name) => <div key={name}>{name}</div>)}
        </div>
      </aside>
      <main>{run ? <RunView key={run[1]} id={Number(run[1])} /> : history ? <RunList /> : dashboard ? <Dashboard /> : <NewReview />}</main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
