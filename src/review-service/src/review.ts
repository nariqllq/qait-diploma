import { parseDiff, renderForPrompt, reviewableFiles, visibleLines } from './diff.ts';
import { retryPrompt, SYSTEM_PROMPT, userPrompt } from './prompt.ts';
import { answerSchema, parseAnswer, validateDefect, type AnswerFinding } from './schema.ts';
import type { Finding, LLMProvider, ProviderCall, RejectedFinding, ReviewResult } from './types.ts';

export interface ReviewOptions {
  /** A larger change is refused, not cut silently. */
  maxDiffChars?: number;
  maxOutputTokens?: number;
  temperature?: number;
  /** Language of the texts in the answer. Not set in the evaluation, where the prompt stays as measured. */
  language?: string;
  /** Limit for the whole review, retries included. Below the 3 minutes of NFR-P1. */
  maxDurationMs?: number;
  /** Called after every provider request, also when the review fails later. */
  onCall?: (call: ProviderCall) => void;
}

const MAX_ATTEMPTS = 2;

function toFinding(a: AnswerFinding): Finding {
  return {
    source: 'code',
    type: a.type,
    severity: a.severity,
    title: a.title,
    explanation: a.explanation,
    ...(a.suggestion === null ? {} : { suggestion: a.suggestion }),
    confidence: a.confidence,
    location: { file: a.file, startLine: a.startLine, endLine: a.endLine },
  };
}

export async function reviewDiff(
  diff: string,
  provider: LLMProvider,
  options: ReviewOptions = {},
): Promise<ReviewResult> {
  const started = performance.now();
  const deadline = started + (options.maxDurationMs ?? 170_000);
  const parsed = parseDiff(diff);
  if (parsed.length === 0 && diff.trim() !== '') throw new Error('The input is not a unified diff');
  const files = reviewableFiles(parsed);

  const result: ReviewResult = {
    provider: provider.name,
    model: provider.model,
    attempts: 0,
    inputTokens: 0,
    outputTokens: 0,
    durationMs: 0,
    calls: [],
    findings: [],
    rejected: [],
  };
  if (files.length === 0) return result;

  const change = renderForPrompt(files);
  const limit = options.maxDiffChars ?? 100_000;
  if (change.length > limit) {
    throw new Error(`The change has ${change.length} characters, the limit is ${limit}`);
  }

  let answers: AnswerFinding[] | undefined;
  let errors: string[] = [];
  while (!answers) {
    if (result.attempts === MAX_ATTEMPTS) {
      throw new Error(`The model did not return valid findings in ${MAX_ATTEMPTS} attempts: ${errors.join('; ')}`);
    }
    result.attempts++;
    const response = await provider.generate({
      system: options.language ? `${SYSTEM_PROMPT}\n- Write title, explanation and suggestion in ${options.language}. Keep code and names from the code unchanged.` : SYSTEM_PROMPT,
      user: errors.length > 0 ? retryPrompt(change, errors) : userPrompt(change),
      schema: answerSchema,
      schemaName: 'review_findings',
      categories: ['code'],
      maxOutputTokens: options.maxOutputTokens ?? 8000,
      deadline,
      onCall: (call) => {
        result.calls.push(call);
        options.onCall?.(call);
      },
      ...(options.temperature === undefined ? {} : { temperature: options.temperature }),
    });
    result.inputTokens += response.inputTokens;
    result.outputTokens += response.outputTokens;
    const answer = parseAnswer(response.text);
    if ('findings' in answer) answers = answer.findings;
    else errors = answer.errors;
  }

  const visible = new Map(files.map((f) => [f.path, visibleLines(f)]));
  for (const answer of answers) {
    const reason = locationProblem(answer, visible);
    const finding = toFinding(answer);
    const problems = reason ? [reason] : validateDefect(finding);
    if (problems.length === 0) result.findings.push(finding);
    else result.rejected.push({ reason: problems.join('; '), finding: answer } satisfies RejectedFinding);
  }
  result.durationMs = Math.round(performance.now() - started);
  return result;
}

/** A finding must point at lines the model was shown; otherwise it cannot become a PR comment. */
function locationProblem(a: AnswerFinding, visible: Map<string, Set<number>>): string | undefined {
  const lines = visible.get(a.file);
  if (!lines) return `file ${a.file} is not in the change`;
  if (a.endLine < a.startLine) return `endLine ${a.endLine} is before startLine ${a.startLine}`;
  if (!lines.has(a.startLine) || !lines.has(a.endLine)) {
    return `lines ${a.startLine}-${a.endLine} are not visible in the change to ${a.file}`;
  }
  return undefined;
}
