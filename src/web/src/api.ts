import { lang, t } from './i18n.tsx';
export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Label = 'confirmed' | 'false positive' | 'fixed';

export interface Finding {
  type: string;
  severity: Severity;
  title: string;
  explanation: string;
  suggestion?: string;
  confidence: number;
  location: { file: string; startLine: number; endLine: number };
  label?: Label;
}

export interface DiffFile {
  path: string;
  status: string;
  hunks: { header: string; lines: { kind: 'add' | 'del' | 'context'; text: string; newLine?: number }[] }[];
}

/** One entry of the run list. */
export interface RunSummary {
  id: number;
  title: string;
  source: string;
  url?: string;
  mode: 'live' | 'saved';
  answerDate?: string;
  status: 'running' | 'completed' | 'failed';
  error?: string;
  createdAt: string;
  model: string;
  durationMs: number;
  inputTokens: number;
  outputTokens: number;
  findings: Finding[];
  known?: { total: number; found: number };
}

export interface Run extends RunSummary {
  files: DiffFile[];
  rejected: { reason: string }[];
}

export interface Info {
  live: { provider: string; model: string } | null;
  samples: { id: string; title: string; diff: string; savedDate: string | null }[];
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { 'Accept-Language': lang, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new Error(t('The QAIT server does not answer. Is it running?'));
  }
  const data = (await response.json().catch(() => ({ error: `HTTP ${response.status}` }))) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? `HTTP ${response.status}`);
  return data;
}

export const api = {
  info: () => call<Info>('GET', '/info'),
  connect: (key: string) => call<{ model: string }>('POST', '/key', { key }),
  disconnect: () => call<object>('DELETE', '/key'),
  runs: () => call<RunSummary[]>('GET', '/runs'),
  run: (id: number) => call<Run>('GET', `/runs/${id}`),
  start: (body: Record<string, unknown>) => call<Run>('POST', '/runs', body),
  label: (id: number, index: number, label: Label | null) =>
    call<Finding>('PATCH', `/runs/${id}/findings/${index}`, { label }),
};
