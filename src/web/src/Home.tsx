import { ArrowRight, ArrowUp, Bug, ChevronDown, CircleCheck, Code, GitPullRequest, KeyRound, ListChecks, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { LangSwitch, t } from './i18n.tsx';
import { Logo } from './Logo.tsx';

const CHECKS = [
  { Icon: ListChecks, title: t('Findings on real lines'), text: t('Every finding must point to a line of the shown change. The others are removed, and the page says why.') },
  { Icon: KeyRound, title: t('Known secrets removed'), text: t('The usual kinds of keys and tokens are cut out before the code leaves the server. Unusual ones can still slip through.') },
  { Icon: LockKeyhole, title: t('Your permission first'), text: t('Code goes to the model only after you confirm that you are allowed to send it.') },
  { Icon: ShieldCheck, title: t('You have the last word'), text: t('The review only advises. A person confirms a finding, rejects it or marks it as fixed.') },
];

const FEATURES: { name: string; text: string; picture: ReactNode }[] = [
  {
    name: t('One link, full review'),
    text: t('Paste a link to a public GitHub pull request. QAIT loads the change and asks the model to look for defects. A pasted diff works too.'),
    picture: <>
      <span className="bubble"><GitPullRequest size={14} />github.com/owner/repo/pull/1</span>
      <ArrowRight className="down" size={16} />
      <span className="panel"><b>{t('2 changed files')}</b><small>src/orders.ts</small><small>src/profile.ts</small></span>
    </>,
  },
  {
    name: t('The exact lines, the reason, the fix'),
    text: t('A finding has a severity, a type, the lines it is about, an explanation and a suggested correction.'),
    picture: <>
      <pre><span>5</span>{'WHERE status = \'${status}\''}</pre>
      <span className="bubble red"><Bug size={14} />{t('SQL injection, critical')}</span>
      <span className="panel"><b>{t('How to fix it')}</b><small>{t('Use parameterized queries')}</small></span>
    </>,
  },
  {
    name: t('You decide what is real'),
    text: t('Confirm a finding, mark it as a false positive or as fixed. The board shows what still waits for a decision.'),
    picture: <span className="columns3">
      <span><b>{t('New')}</b><i /><i /></span><span><b>{t('Confirmed')}</b><i /></span><span><b>{t('Fixed')}</b><i /><i /></span>
    </span>,
  },
  {
    name: t('Results you can count'),
    text: t('The home page of the application counts reviews, findings, time and the share of findings that people accepted.'),
    picture: <span className="chart"><i style={{ height: '45%' }} /><i style={{ height: '70%' }} /><i style={{ height: '55%' }} /><i style={{ height: '92%' }} /></span>,
  },
];

const QUESTIONS: [string, string][] = [
  [t('How does the review work?'), t('QAIT removes known kinds of secrets, sends the change to a language model and asks for defects in a fixed format. Then it checks that every finding points to the shown lines.')],
  [t('Can the model be wrong?'), t('Yes. It can miss a defect or report correct code. That is why every finding waits for the decision of a person, and the wrong ones are counted.')],
  [t('What happens to my code?'), t('It is sent to the model provider only after you give permission. The result is kept in the run history of this server.')],
  [t('Do I need a key?'), t('A new review needs a Gemini API key. Without a key you can open the saved answers of a real model run on the sample changes.')],
  [t('Which languages are supported?'), t('The model reads any text change. The quality was tried only on four small TypeScript samples so far.')],
  [t('What comes next?'), t('Comments right in the pull request on GitHub, UI tests in a browser and one report for both.')],
];

const show = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function Home() {
  const [link, setLink] = useState('');
  const [feature, setFeature] = useState(0);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (link.trim()) location.hash = `#/new?pull=${encodeURIComponent(link.trim())}`;
  }
  return (
    <div className="home">
      <div className="bar">
        <Logo />
        <nav aria-label={t('Main')}>
          <button onClick={() => show('how')}>{t('How it works')}</button>
          <button onClick={() => show('features')}>{t('Features')}</button>
          <button onClick={() => show('faq')}>{t('FAQ')}</button>
          <LangSwitch />
          <a className="cta small" href="#/dashboard">{t('Dashboard')}</a>
        </nav>
      </div>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1><span>{t('Ship faster.')}</span> <span>{t('Miss less.')}</span> <span>{t('Delegate code review to AI.')}</span></h1>
            <p>{t('Give QAIT a pull request. It reads the change, finds defects and shows the exact lines, the reason and a fix.')}</p>
            <p className="second">{t('The model advises, your team decides.')}</p>
            <form className="prompt" onSubmit={submit}>
              <input aria-label={t('Pull request link')} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
              <div>
                <span><i><GitPullRequest size={12} />{t('Public PR')}</i><a href="#/new">{t('Sample or diff')}</a></span>
                <button aria-label={t('Continue with this pull request')} disabled={!link.trim()}><ArrowUp size={15} /></button>
              </div>
            </form>
            <div className="ctas">
              <a className="cta" href="#/dashboard">{t('Open QAIT')} <ArrowRight size={14} /></a>
              <a className="plain" href="#/new">{t('Try a sample')} <ArrowRight size={14} /></a>
            </div>
          </div>
          <Preview />
        </div>
      </section>

      <section className="dark" id="how">
        <div className="wrap">
          <h2>{t('Stop hunting for defects line by line.')}</h2>
          <p className="lead">{t('A code change goes in, findings with an explanation come out. QAIT prepares the change, asks the model, checks the answer and keeps your decisions.')}</p>
          <div className="flow">
            <div><span className="sign blue"><Code size={20} /></span><small>{t('Input')}</small><b>{t('Code change')}</b><span className="chips"><i>Pull request</i><i>Diff</i><i>{t('Sample')}</i></span></div>
            <ArrowRight size={18} />
            <div className="core"><img src="/logo.png" alt="" width="40" height="40" /><small>{t('QAIT review')}</small><b>{t('Prepare, ask, check, explain')}</b><span className="chips"><i>{t('Security')}</i><i>{t('Logic')}</i><i>{t('Null handling')}</i></span></div>
            <ArrowRight size={18} />
            <div><span className="sign amber"><Bug size={20} /></span><small>{t('Output')}</small><b>{t('Findings to decide on')}</b><p>{t('Lines, reason, suggested fix')}</p></div>
          </div>
          <div className="hood"><span>{t('Under the hood')}</span></div>
          <h3>{t('Checked, not just generated.')}</h3>
          <div className="cards">
            {CHECKS.map(({ Icon, title, text }) => <div key={title}><Icon size={20} /><b>{title}</b><p>{text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="wrap">
          <div>
            <h2>{t('Code review end to end.')}<br />{t('One change at a time.')}</h2>
            <p className="lead">{t('From the link to the decision, on one page.')}</p>
            <ol>
              {FEATURES.map(({ name, text }, i) => (
                <li key={name} className={i === feature ? 'on' : ''}>
                  <button aria-expanded={i === feature} onClick={() => setFeature(i)}><small>0{i + 1}</small>{name}</button>
                  {i === feature && <p>{text}</p>}
                </li>
              ))}
            </ol>
          </div>
          <div className="picture" aria-hidden="true"><em>0{feature + 1}</em>{FEATURES[feature]!.picture}</div>
        </div>
      </section>

      <section className="faq" id="faq">
        <div className="wrap">
          <h2>{t('Got questions?')}<span>{t("We've got answers.")}</span></h2>
          <div>{QUESTIONS.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={15} /></summary><p>{answer}</p></details>)}</div>
        </div>
      </section>

      <footer>
        <div>
          <Logo />
          <nav aria-label={t('Footer')}><a href="#/new">{t('New review')}</a><a href="#/runs">{t('Runs')}</a><a href="#/board">{t('Bug board')}</a><a href="https://github.com/nariqllq/qait-diploma" target="_blank" rel="noreferrer">GitHub</a></nav>
          <p>{t('Diploma project. Astana IT University, SE-2406, 2026–2027. The visual style comes from QAIT.dev, earlier work of the team.')}</p>
        </div>
      </footer>
    </div>
  );
}

/** Picture of a result: the SQL sample as gemini-3.5-flash-lite answered it on 27 December 2026. */
function Preview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="window back"><div className="dots"><i /><i /><i /><span>{t('Bug board')}</span></div></div>
      <div className="window">
        <div className="dots"><i /><i /><i /><span>{t('QAIT, example result')}</span></div>
        <div className="mini">
          <div className="side"><img src="/logo.png" alt="" width="16" height="16" /><span>{t('Home')}</span><span>{t('New review')}</span><span className="on">{t('Runs')}</span><span>{t('Bug board')}</span></div>
          <div className="inside">
            <div className="title"><b>{t('SQL Injection vulnerability')}</b><span className="pill critical">{t('critical')}</span></div>
            <small>src/orders.ts, {t('lines')}: 4–7 · {t('security')}</small>
            <pre className="diff">
              <div className="del">- return db.query('SELECT * FROM orders</div>
              <div className="del">-   WHERE user_id = $1 AND status = $2', [</div>
              <div className="add hl">+ return db.query(</div>
              <div className="add hl">+   `… AND status = '${'{'}status{'}'}'`,</div>
              <div className="add hl">+   [userId],</div>
            </pre>
            <div className="why fix"><h3>{t('How to fix it')}</h3><p>{t('Use parameterized queries for all dynamic values.')}</p></div>
            <div className="actions"><span className="btn"><CircleCheck size={13} />{t('Confirm')}</span><span className="btn ghost">{t('False positive')}</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
