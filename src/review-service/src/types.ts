/** Kinds of project data that may leave the platform (FR-P5). */
export type DataCategory = 'code' | 'dom' | 'screenshot' | 'log';

/** One HTTP request to a provider. Retries are separate entries. */
export interface ProviderCall {
  durationMs: number;
  /** Absent when the provider answered. */
  error?: string;
}

export interface LLMRequest {
  system: string;
  user: string;
  /** JSON schema the answer must follow. */
  schema: Record<string, unknown>;
  schemaName: string;
  /** What the prompt contains. Checked against the project policy. */
  categories: DataCategory[];
  maxOutputTokens: number;
  temperature?: number;
  /** Point on the performance.now() clock after which nothing more is sent. */
  deadline?: number;
  onCall?: (call: ProviderCall) => void;
}

export interface LLMResponse {
  text: string;
  inputTokens: number;
  outputTokens: number;
}

export interface LLMProvider {
  readonly name: string;
  readonly model: string;
  /** True when a call sends data outside the platform. */
  readonly external: boolean;
  generate(request: LLMRequest): Promise<LLMResponse>;
}

/** A code finding in the shared defect schema (FR-D1). */
export interface Finding {
  source: 'code';
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  explanation: string;
  suggestion?: string;
  confidence: number;
  location: { file: string; startLine: number; endLine: number };
}

export interface RejectedFinding {
  reason: string;
  finding: unknown;
}

export interface ReviewResult {
  provider: string;
  model: string;
  attempts: number;
  inputTokens: number;
  outputTokens: number;
  durationMs: number;
  calls: ProviderCall[];
  findings: Finding[];
  /** Findings dropped because they point outside the diff or break the schema. */
  rejected: RejectedFinding[];
}
