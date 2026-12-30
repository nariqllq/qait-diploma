import { ArrowRight, ArrowUp, CircleCheck, GitPullRequest, ListChecks, ScanSearch, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Logo } from './Logo.tsx';

const STEPS = [
  { Icon: GitPullRequest, title: 'Choose a change', text: 'Enter a link to a public GitHub pull request, paste a diff or take a sample.' },
  { Icon: ScanSearch, title: 'The model reads it', text: 'A language model looks for defects and explains why each one matters.' },
  { Icon: ListChecks, title: 'You decide', text: 'Confirm a finding, mark it as a false positive or as fixed. The dashboard counts it.' },
];
const CHECKS = [
  { Icon: CircleCheck, title: 'Findings point to real lines', text: 'A finding outside the shown change is removed, and the page says why.' },
  { Icon: ShieldCheck, title: 'Your code stays under control', text: 'Nothing is sent without your permission. Known kinds of keys and tokens are removed first.' },
];

export function Home() {
  const [link, setLink] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    location.hash = link.trim() ? `#/new?pull=${encodeURIComponent(link.trim())}` : '#/new';
  }
  return (
    <div className="home">
      <div className="bar">
        <div className="wrap">
          <Logo />
          <nav aria-label="Main">
            <a href="#/runs">Runs</a>
            <a href="#/dashboard">Dashboard</a>
            <a className="btn" href="#/new">New review</a>
          </nav>
        </div>
      </div>

      <div className="hero">
        <div className="wrap">
          <div>
            <h1><span>Review faster.</span> <span>Miss less.</span> <span>Delegate code review to AI.</span></h1>
            <p>QAIT reads a code change, finds defects and shows the exact lines, the reason and a fix.</p>
            <form className="prompt" onSubmit={submit}>
              <input aria-label="Pull request link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
              <div>
                <span><GitPullRequest size={13} /> Public pull request</span>
                <button aria-label="Continue with this pull request" disabled={!link.trim()}><ArrowUp size={16} /></button>
              </div>
            </form>
            <a className="btn big" href="#/new">Try a sample <ArrowRight size={16} /></a>
          </div>
          <Preview />
        </div>
      </div>

      <section className="wrap band">
        <h2>How it works</h2>
        <div className="steps">
          {STEPS.map(({ Icon, title, text }) => <div key={title}><Icon size={22} /><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </section>
      <section className="wrap band">
        <h2>Checked, not just generated</h2>
        <div className="steps two">
          {CHECKS.map(({ Icon, title, text }) => <div key={title}><Icon size={22} /><h3>{title}</h3><p>{text}</p></div>)}
        </div>
      </section>
      <footer><div className="wrap">QAIT, diploma project. Astana IT University, SE-2406, 2026–2027.</div></footer>
    </div>
  );
}

/** Picture of a result: the SQL sample as gemini-3.5-flash-lite answered it on 27 December 2026. */
function Preview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="window back"><div className="dots"><i /><i /><i /></div></div>
      <div className="window">
        <div className="dots"><i /><i /><i /><span>Example result</span></div>
        <div className="inside">
          <div className="title"><b>SQL Injection vulnerability</b><span className="pill critical">critical</span></div>
          <small>src/orders.ts, line 4–7 · security</small>
          <pre className="diff">
            <div className="del">-   return db.query('SELECT * FROM orders</div>
            <div className="del">-     WHERE user_id = $1 AND status = $2', [</div>
            <div className="add hl">+   return db.query(</div>
            <div className="add hl">+     `… AND status = '${'{'}status{'}'}'`,</div>
            <div className="add hl">+     [userId],</div>
          </pre>
          <p><b>Suggested fix:</b> use parameterized queries for all dynamic values.</p>
          <div className="actions"><span className="btn">Confirm</span><span className="btn ghost">False positive</span></div>
        </div>
      </div>
    </div>
  );
}
