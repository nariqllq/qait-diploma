const PULL = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)(?:[/?#].*)?$/;
const MAX_BYTES = 2_000_000;

export interface PullRequest {
  title: string;
  url: string;
  diff: string;
}

/** Address of a pull request, rebuilt from its parts so that only github.com can be requested. */
export function parsePullUrl(input: string): { title: string; url: string } | undefined {
  const match = PULL.exec(input.trim());
  if (!match) return undefined;
  const [, owner, repo, number] = match;
  return { title: `${owner}/${repo} #${number}`, url: `https://github.com/${owner}/${repo}/pull/${number}` };
}

/** Reads the diff of a public pull request. Private repositories need the GitHub App (QAIT-14). */
export async function fetchPullRequest(input: string, doFetch: typeof fetch = fetch): Promise<PullRequest> {
  const pull = parsePullUrl(input);
  if (!pull) throw new Error('Нужна ссылка вида https://github.com/owner/repo/pull/1');
  const response = await doFetch(`${pull.url}.diff`, { signal: AbortSignal.timeout(20_000) });
  if (response.status === 404) throw new Error('GitHub не нашёл этот pull request. Пока работают только публичные репозитории.');
  if (!response.ok) throw new Error(`GitHub ответил ошибкой HTTP ${response.status}`);
  const diff = await response.text();
  if (diff.length > MAX_BYTES) throw new Error('Этот pull request слишком большой');
  return { ...pull, diff };
}
