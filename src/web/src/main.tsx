import { Bug, ChevronDown, FileText, Home as HomeIcon, ListChecks, MousePointerClick, PanelLeft, ScanSearch } from 'lucide-react';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { api, type Info } from './api.ts';
import { Board } from './Board.tsx';
import { Dashboard } from './Dashboard.tsx';
import { Home } from './Home.tsx';
import { LangSwitch, lang, t } from './i18n.tsx';
import { Logo } from './Logo.tsx';
import { NewReview } from './NewReview.tsx';
import { RunList } from './RunList.tsx';
import { RunView } from './RunView.tsx';
import './style.css';
import './home.css';

const GROUPS = [
  { name: '', links: [{ href: '#/dashboard', name: t('Home'), Icon: HomeIcon }] },
  { name: t('Code review'), links: [{ href: '#/new', name: t('New review'), Icon: ScanSearch }, { href: '#/runs', name: t('Runs'), Icon: ListChecks }] },
  { name: t('Insights'), links: [{ href: '#/board', name: t('Bug board'), Icon: Bug }] },
];
const LINKS = GROUPS.flatMap((g) => g.links.map((l) => l.href));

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
  const [narrow, setNarrow] = useState(false);
  const [info, setInfo] = useState<Info>();
  const [path = '', query] = hash.split('?');
  const params = new URLSearchParams(query);
  const run = /^#\/runs\/(\d+)$/.exec(path);
  const inside = !!run || LINKS.includes(path);
  const loadInfo = () => api.info().then(setInfo, () => setInfo(undefined));
  useEffect(() => { if (inside) void loadInfo(); }, [inside, path]);

  if (!inside) return <Home />;
  return (
    <div className={`screen${narrow ? ' narrow' : ''}`}>
      <aside>
        <div className="brand">
          <Logo />
          <button className="icon" aria-label={narrow ? t('Show the menu names') : t('Hide the menu names')} aria-expanded={!narrow} onClick={() => setNarrow(!narrow)}><PanelLeft size={15} /></button>
        </div>
        <nav aria-label={t('Main')}>
          {GROUPS.map((group) => (
            <div key={group.name}>
              {group.name && <span className="group">{group.name}</span>}
              {group.links.map(({ href, name, Icon }) => (
                <a key={href} href={href} title={name} aria-current={path === href || (run && href === '#/runs') ? 'page' : undefined}><Icon size={15} /><span>{name}</span></a>
              ))}
            </div>
          ))}
        </nav>
        <details className="planned" open>
          <summary className="group">{t('Coming features')} <ChevronDown size={12} /></summary>
          <div title={t('UI test scenarios')}><MousePointerClick size={15} /><span>{t('UI test scenarios')}</span></div>
          <div title={t('Unified report')}><FileText size={15} /><span>{t('Unified report')}</span></div>
        </details>
      </aside>
      <div className="page">
        <div className="topbar">
          <LangSwitch />
          {info && (info.live
            ? <span className="status on"><i />{info.live.model}</span>
            : <a className="status" href="#/new"><i />{t('No model connected')}</a>)}
        </div>
        <main>
          {run ? <RunView key={hash} id={Number(run[1])} finding={params.has('finding') ? Number(params.get('finding')) : undefined} />
            : path === '#/runs' ? <RunList />
            : path === '#/dashboard' ? <Dashboard />
            : path === '#/board' ? <Board />
            : <NewReview key={hash} linked={params.get('pull') ?? ''} onModel={loadInfo} />}
        </main>
      </div>
    </div>
  );
}

document.documentElement.lang = lang;
document.title = t('QAIT: AI code review');
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
