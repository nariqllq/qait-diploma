import { ArrowRight, ArrowUp, Bug, ChevronDown, CircleCheck, Code, GitPullRequest, KeyRound, ListChecks, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Logo } from './Logo.tsx';

const CHECKS = [
  { Icon: ListChecks, title: 'Findings on real lines', text: 'Every finding must point to a line of the shown change. The others are removed, and the page says why.' },
  { Icon: KeyRound, title: 'Known secrets removed', text: 'The usual kinds of keys and tokens are cut out before the code leaves the server. Unusual ones can still slip through.' },
  { Icon: LockKeyhole, title: 'Your permission first', text: 'Code goes to the model only after you confirm that you are allowed to send it.' },
  { Icon: ShieldCheck, title: 'You have the last word', text: 'The review only advises. A person confirms a finding, rejects it or marks it as fixed.' },
];

const FEATURES: { name: string; text: string; picture: ReactNode }[] = [
  {
    name: 'One link, full review',
    text: 'Paste a link to a public GitHub pull request. QAIT loads the change and asks the model to look for defects. A pasted diff works too.',
    picture: <>
      <span className="bubble"><GitPullRequest size={14} />github.com/owner/repo/pull/1</span>
      <ArrowRight className="down" size={16} />
      <span className="panel"><b>2 changed files</b><small>src/orders.ts</small><small>src/profile.ts</small></span>
    </>,
  },
  {
    name: 'The exact lines, the reason, the fix',
    text: 'A finding has a severity, a type, the lines it is about, an explanation and a suggested correction.',
    picture: <>
      <pre><span>5</span>{'WHERE status = \'${status}\''}</pre>
      <span className="bubble red"><Bug size={14} />SQL injection, critical</span>
      <span className="panel"><b>How to fix it</b><small>Use parameterized queries</small></span>
    </>,
  },
  {
    name: 'You decide what is real',
    text: 'Confirm a finding, mark it as a false positive or as fixed. The board shows what still waits for a decision.',
    picture: <span className="columns3">
      <span><b>New</b><i /><i /></span><span><b>Confirmed</b><i /></span><span><b>Fixed</b><i /><i /></span>
    </span>,
  },
  {
    name: 'Results you can count',
    text: 'The home page of the application counts reviews, findings, time and the share of findings that people accepted.',
    picture: <span className="chart"><i style={{ height: '45%' }} /><i style={{ height: '70%' }} /><i style={{ height: '55%' }} /><i style={{ height: '92%' }} /></span>,
  },
];

const QUESTIONS: [string, string][] = [
  ['How does the review work?', 'QAIT removes known kinds of secrets, sends the change to a language model and asks for defects in a fixed format. Then it checks that every finding points to the shown lines.'],
  ['Can the model be wrong?', 'Yes. It can miss a defect or report correct code. That is why every finding waits for the decision of a person, and the wrong ones are counted.'],
  ['What happens to my code?', 'It is sent to the model provider only after you give permission. The result is kept in the run history of this server.'],
  ['Do I need a key?', 'A new review needs a Gemini API key. Without a key you can open the saved answers of a real model run on the sample changes.'],
  ['Which languages are supported?', 'The model reads any text change. The quality was tried only on four small TypeScript samples so far.'],
  ['What comes next?', 'Comments right in the pull request on GitHub, UI tests in a browser and one report for both.'],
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
        <nav aria-label="Main">
          <button onClick={() => show('how')}>How it works</button>
          <button onClick={() => show('features')}>Features</button>
          <button onClick={() => show('faq')}>FAQ</button>
          <a className="cta small" href="#/dashboard">Dashboard</a>
        </nav>
      </div>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1><span>Ship faster.</span> <span>Miss less.</span> <span>Delegate code review to AI.</span></h1>
            <p>Give QAIT a pull request. It reads the change, finds defects and shows the exact lines, the reason and a fix.</p>
            <p className="second">The model advises, your team decides.</p>
            <form className="prompt" onSubmit={submit}>
              <input aria-label="Pull request link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
              <div>
                <span><i><GitPullRequest size={12} />Public pull request</i><a href="#/new">Sample or diff</a></span>
                <button aria-label="Continue with this pull request" disabled={!link.trim()}><ArrowUp size={15} /></button>
              </div>
            </form>
            <div className="ctas">
              <a className="cta" href="#/dashboard">Dashboard <ArrowRight size={14} /></a>
              <a className="plain" href="#/new">Try a sample <ArrowRight size={14} /></a>
            </div>
          </div>
          <Preview />
        </div>
      </section>

      <section className="dark" id="how">
        <div className="wrap">
          <h2>Stop hunting for defects line by line.</h2>
          <p className="lead">A code change goes in, findings with an explanation come out. QAIT prepares the change, asks the model, checks the answer and keeps your decisions.</p>
          <div className="flow">
            <div><span className="sign blue"><Code size={20} /></span><small>Input</small><b>Code change</b><span className="chips"><i>Pull request</i><i>Diff</i><i>Sample</i></span></div>
            <ArrowRight size={18} />
            <div className="core"><img src="/logo.png" alt="" width="40" height="40" /><small>QAIT review</small><b>Prepare, ask, check, explain</b><span className="chips"><i>Security</i><i>Logic</i><i>Null handling</i></span></div>
            <ArrowRight size={18} />
            <div><span className="sign amber"><Bug size={20} /></span><small>Output</small><b>Findings to decide on</b><p>Lines, reason, suggested fix</p></div>
          </div>
          <div className="hood"><span>Under the hood</span></div>
          <h3>Checked, not just generated.</h3>
          <div className="cards">
            {CHECKS.map(({ Icon, title, text }) => <div key={title}><Icon size={20} /><b>{title}</b><p>{text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="wrap">
          <div>
            <h2>Code review end to end. One change at a time.</h2>
            <p className="lead">From the link to the decision, on one page.</p>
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
          <h2>Got questions?<span>We've got answers.</span></h2>
          <div>{QUESTIONS.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={15} /></summary><p>{answer}</p></details>)}</div>
        </div>
      </section>

      <footer>
        <div>
          <Logo />
          <nav aria-label="Footer"><a href="#/new">New review</a><a href="#/runs">Runs</a><a href="#/board">Bug board</a><a href="https://github.com/nariqllq/qait-diploma" target="_blank" rel="noreferrer">GitHub</a></nav>
          <p>Diploma project. Astana IT University, SE-2406, 2026–2027. The visual style comes from QAIT.dev, earlier work of the team.</p>
        </div>
      </footer>
    </div>
  );
}

/** Picture of a result: the SQL sample as gemini-3.5-flash-lite answered it on 27 December 2026. */
function Preview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="window back"><div className="dots"><i /><i /><i /><span>Bug board</span></div></div>
      <div className="window">
        <div className="dots"><i /><i /><i /><span>QAIT, example result</span></div>
        <div className="mini">
          <div className="side"><img src="/logo.png" alt="" width="16" height="16" /><span>Home</span><span>New review</span><span className="on">Runs</span><span>Bug board</span></div>
          <div className="inside">
            <div className="title"><b>SQL Injection vulnerability</b><span className="pill critical">critical</span></div>
            <small>src/orders.ts, line 4–7 · security</small>
            <pre className="diff">
              <div className="del">- return db.query('SELECT * FROM orders</div>
              <div className="del">-   WHERE user_id = $1 AND status = $2', [</div>
              <div className="add hl">+ return db.query(</div>
              <div className="add hl">+   `… AND status = '${'{'}status{'}'}'`,</div>
              <div className="add hl">+   [userId],</div>
            </pre>
            <div className="why fix"><h3>How to fix it</h3><p>Use parameterized queries for all dynamic values.</p></div>
            <div className="actions"><span className="btn"><CircleCheck size={13} />Confirm</span><span className="btn ghost">False positive</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
