import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Finding, RunSummary, Severity } from './api.ts';

export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low'];

/** Heading of a page in the application: icon, name, number of items and tools on the right. */
export function PageTitle({ Icon, title, count, text, children }: { Icon: LucideIcon; title: string; count?: number; text?: string; children?: ReactNode }) {
  return (
    <header>
      <div className="named">
        <span className="glyph"><Icon size={17} /></span>
        <div><h1>{title}{count !== undefined && <small> ({count})</small>}</h1>{text && <p className="muted">{text}</p>}</div>
      </div>
      {children}
    </header>
  );
}

/** What to do on a page that has nothing to show yet. */
export function Empty({ Icon, title, children }: { Icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="card empty">
      <Icon size={30} />
      <h2>{title}</h2>
      <p className="muted">{children}</p>
      <a className="btn" href="#/new">Start a review</a>
    </div>
  );
}

/** How many findings of each severity a review has. */
export function SeverityPills({ findings }: { findings: Finding[] }) {
  return (
    <span className="pills">
      {SEVERITIES.map((s) => {
        const count = findings.filter((f) => f.severity === s).length;
        return count > 0 && <span key={s} className={`pill ${s}`}>{count} {s}</span>;
      })}
    </span>
  );
}

/** Short result of a review for the lists. */
export function Outcome({ run }: { run: RunSummary }) {
  if (run.status !== 'completed') return <span className={`pill ${run.status}`}>{run.status}</span>;
  return run.findings.length ? <SeverityPills findings={run.findings} /> : <span className="pill completed">no defects</span>;
}

export function Help() {
  return (
    <details className="help">
      <summary>What do these words mean?</summary>
      <dl>
        <dt>Severity</dt><dd>How much harm the defect can do, from low to critical. The model estimates it.</dd>
        <dt>Confidence</dt><dd>How sure the model is of its own finding. A high number is not a proof, so check the code.</dd>
        <dt>Confirm</dt><dd>The defect is real.</dd>
        <dt>False positive</dt><dd>The code is correct and the model is wrong.</dd>
        <dt>Fixed</dt><dd>The defect was real and is already corrected.</dd>
      </dl>
    </details>
  );
}
