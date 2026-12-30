import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { plural } from './format.ts';
import type { Finding, Label, RunSummary, Severity } from './api.ts';

export const SEVERITY: Record<Severity, string> = { critical: 'критическая', high: 'высокая', medium: 'средняя', low: 'низкая' };
export const LABEL: Record<Label, string> = { confirmed: 'подтверждена', 'false positive': 'ложная', fixed: 'исправлена' };
const COUNTED: Record<Severity, [string, string, string]> = {
  critical: ['критическая', 'критические', 'критических'], high: ['высокая', 'высокие', 'высоких'],
  medium: ['средняя', 'средние', 'средних'], low: ['низкая', 'низкие', 'низких'],
};
const TYPES: Record<string, string> = {
  logic: 'логика', 'null-handling': 'работа с null', security: 'безопасность', performance: 'производительность',
  'error-handling': 'обработка ошибок', concurrency: 'параллельность', 'api-contract': 'контракт API', other: 'другое',
};
export const typeName = (type: string): string => TYPES[type] ?? type;
const STATUS = { running: 'идёт проверка', failed: 'ошибка' };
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
      <a className="btn" href="#/new">Начать проверку</a>
    </div>
  );
}

/** How many findings of each severity a review has. */
export function SeverityPills({ findings }: { findings: Finding[] }) {
  return (
    <span className="pills">
      {SEVERITIES.map((s) => {
        const count = findings.filter((f) => f.severity === s).length;
        return count > 0 && <span key={s} className={`pill ${s}`}>{plural(count, ...COUNTED[s])}</span>;
      })}
    </span>
  );
}

/** Short result of a review for the lists. */
export function Outcome({ run }: { run: RunSummary }) {
  if (run.status !== 'completed') return <span className={`pill ${run.status}`}>{STATUS[run.status]}</span>;
  return run.findings.length ? <SeverityPills findings={run.findings} /> : <span className="pill completed">без дефектов</span>;
}

export function Help() {
  return (
    <details className="help">
      <summary>Что значат эти слова?</summary>
      <dl>
        <dt>Важность</dt><dd>Какой вред может принести дефект: от низкой до критической. Оценивает модель.</dd>
        <dt>Уверенность</dt><dd>Насколько модель уверена в своей находке. Большое число ничего не доказывает, проверьте код.</dd>
        <dt>Подтвердить</dt><dd>Дефект настоящий.</dd>
        <dt>Ложная</dt><dd>Код верный, ошиблась модель.</dd>
        <dt>Исправлена</dt><dd>Дефект был настоящим, его уже исправили.</dd>
      </dl>
    </details>
  );
}
