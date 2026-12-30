import '@fontsource/poppins/latin-300.css';
import '@fontsource/poppins/latin-400.css';
import '@fontsource/poppins/latin-500.css';
import '@fontsource/poppins/latin-600.css';
import { FileText, LayoutDashboard, ListChecks, MousePointerClick, ScanSearch } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Dashboard } from './Dashboard.tsx';
import { Home } from './Home.tsx';
import { Logo } from './Logo.tsx';
import { NewReview } from './NewReview.tsx';
import { RunList } from './RunList.tsx';
import { RunView } from './RunView.tsx';
import './style.css';

const LINKS = [
  { href: '#/new', name: 'New review', Icon: ScanSearch },
  { href: '#/runs', name: 'Runs', Icon: ListChecks },
  { href: '#/dashboard', name: 'Dashboard', Icon: LayoutDashboard },
];
const PLANNED = [
  { name: 'UI test scenarios', Icon: MousePointerClick },
  { name: 'Unified report', Icon: FileText },
];

function useHash(): string {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return hash;
}

function App() {
  const hash = useHash();
  const [path = '', query] = hash.split('?');
  const run = /^#\/runs\/(\d+)$/.exec(path);
  if (!run && !LINKS.some((l) => l.href === path)) return <Home />;
  return (
    <div className="screen">
      <aside>
        <Logo />
        <nav aria-label="Main">
          <span className="group">Code review</span>
          {LINKS.map(({ href, name, Icon }) => (
            <a key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}><Icon size={16} />{name}</a>
          ))}
        </nav>
        <div className="planned">
          <span className="group">Planned</span>
          {PLANNED.map(({ name, Icon }) => <div key={name}><Icon size={16} />{name}</div>)}
        </div>
      </aside>
      <main>
        {run ? <RunView key={run[1]} id={Number(run[1])} />
          : path === '#/runs' ? <RunList />
          : path === '#/dashboard' ? <Dashboard />
          : <NewReview linked={new URLSearchParams(query).get('pull') ?? ''} />}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
