import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Finding, Label, RunSummary, Severity } from './api.ts';
import { count, t } from './i18n.tsx';

const COUNTED: Record<Severity, [[string, string], [string, string, string]]> = {
  critical: [['critical', 'critical'], ['критическая', 'критические', 'критических']],
  high: [['high', 'high'], ['высокая', 'высокие', 'высоких']],
  medium: [['medium', 'medium'], ['средняя', 'средние', 'средних']],
  low: [['low', 'low'], ['низкая', 'низкие', 'низких']],
};
const TYPES = { logic: 'logic', 'null-handling': 'null handling', security: 'security', performance: 'performance', 'error-handling': 'error handling', concurrency: 'concurrency', 'api-contract': 'API contract', other: 'other' } as const;
export const typeName = (type: string): string => (type in TYPES ? t(TYPES[type as keyof typeof TYPES]) : type);
export const LABEL: Record<Label, string> = { confirmed: t('Confirmed'), 'false positive': t('False positive'), fixed: t('Fixed') };

export const SEVERITIES: Severity[] = ['critical', 'high', 'medium', 'low'];

/** Heading of a page in the application: icon, name, number of items and tools on the right. */
export function PageTitle({ Icon, title, total, text, children }: { Icon: LucideIcon; title: string; total?: number; text?: string; children?: ReactNode }) {
  return (
    <header>
      <div className="named">
        <span className="glyph"><Icon size={17} /></span>
        <div><h1>{title}{total !== undefined && <small> ({total})</small>}</h1>{text && <p className="muted">{text}</p>}</div>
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
      <a className="btn" href="#/new">{t('Start a review')}</a>
    </div>
  );
}

/** How many findings of each severity a review has. */
export function SeverityPills({ findings }: { findings: Finding[] }) {
  return (
    <span className="pills">
      {SEVERITIES.map((s) => {
        const n = findings.filter((f) => f.severity === s).length;
        return n > 0 && <span key={s} className={`pill ${s}`}>{count(n, ...COUNTED[s])}</span>;
      })}
    </span>
  );
}

/** Short result of a review for the lists. */
export function Outcome({ run }: { run: RunSummary }) {
  if (run.status !== 'completed') return <span className={`pill ${run.status}`}>{t(run.status === 'failed' ? 'failed' : 'running')}</span>;
  return run.findings.length ? <SeverityPills findings={run.findings} /> : <span className="pill completed">{t('no defects')}</span>;
}

export function Help() {
  return (
    <details className="help">
      <summary>{t('What do these words mean?')}</summary>
      <dl>
        <dt>{t('Severity')}</dt><dd>{t('How much harm the defect can do, from low to critical. The model estimates it.')}</dd>
        <dt>{t('Confidence')}</dt><dd>{t('How sure the model is of its own finding. A high number is not a proof, so check the code.')}</dd>
        <dt>{t('Confirm')}</dt><dd>{t('The defect is real.')}</dd>
        <dt>{t('False positive')}</dt><dd>{t('The code is correct and the model is wrong.')}</dd>
        <dt>{t('Fixed')}</dt><dd>{t('The defect was real and is already corrected.')}</dd>
      </dl>
    </details>
  );
}
