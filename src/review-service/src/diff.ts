export interface DiffLine {
  kind: 'add' | 'del' | 'context';
  text: string;
  /** Line number in the new version; undefined for deleted lines. */
  newLine?: number;
}

export interface DiffHunk {
  header: string;
  lines: DiffLine[];
}

export interface DiffFile {
  /** Path in the new version, or the old path when the file is deleted. */
  path: string;
  status: 'added' | 'deleted' | 'modified';
  binary: boolean;
  hunks: DiffHunk[];
}

const HUNK = /^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

/** Git quotes paths with special characters and writes bytes as octal escapes. */
function parsePath(raw: string): string {
  let path = raw.replace(/\t.*$/, '');
  if (path.startsWith('"') && path.endsWith('"')) {
    const bytes: number[] = [];
    const body = path.slice(1, -1);
    const simple: Record<string, string> = { n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\' };
    for (let i = 0; i < body.length; ) {
      const octal = /^\\([0-7]{3})/.exec(body.slice(i));
      if (octal) {
        bytes.push(parseInt(octal[1]!, 8));
        i += 4;
      } else if (body[i] === '\\') {
        bytes.push(...Buffer.from(simple[body[i + 1] ?? ''] ?? body[i + 1] ?? ''));
        i += 2;
      } else {
        const char = String.fromCodePoint(body.codePointAt(i)!);
        bytes.push(...Buffer.from(char));
        i += char.length;
      }
    }
    path = Buffer.from(bytes).toString('utf8');
  }
  return path;
}

const stripPrefix = (path: string): string => path.replace(/^[ab]\//, '');

/** Parses the output of `git diff`. Throws when a hunk is cut off or malformed. */
export function parseDiff(input: string): DiffFile[] {
  const lines = input.split('\n').map((line) => line.replace(/\r$/, ''));
  const files: DiffFile[] = [];
  let file: DiffFile | undefined;
  let oldPath = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith('diff --git ')) {
      file = { path: '', status: 'modified', binary: false, hunks: [] };
      files.push(file);
      // Fallback for entries without ---/+++ lines (binary, mode change).
      const names = /^diff --git (?:"?a\/.*"?) ("?b\/.*"?)$/.exec(line);
      if (names) file.path = stripPrefix(parsePath(names[1]!));
    } else if (line.startsWith('--- ')) {
      oldPath = parsePath(line.slice(4));
      // Plain unified diffs have no "diff --git" line.
      if (!file || file.hunks.length > 0) {
        file = { path: '', status: 'modified', binary: false, hunks: [] };
        files.push(file);
      }
    } else if (line.startsWith('+++ ') && file) {
      const newPath = parsePath(line.slice(4));
      if (newPath === '/dev/null') {
        file.status = 'deleted';
        file.path = stripPrefix(oldPath);
      } else {
        if (oldPath === '/dev/null') file.status = 'added';
        file.path = stripPrefix(newPath);
      }
    } else if (file && (line.startsWith('Binary files ') || line === 'GIT binary patch')) {
      file.binary = true;
    } else if (line.startsWith('@@')) {
      const match = HUNK.exec(line);
      if (!match || !file) throw new Error(`Malformed hunk header at diff line ${i + 1}: ${line}`);
      let oldLeft = Number(match[1] ?? 1);
      let newLeft = Number(match[3] ?? 1);
      let newLine = Number(match[2]);
      const hunk: DiffHunk = { header: line, lines: [] };
      // Counting lines, not prefixes, keeps "--- x" inside a hunk from looking like a file header.
      while (oldLeft > 0 || newLeft > 0) {
        const body = lines[++i];
        if (body === undefined) throw new Error(`Diff ends inside a hunk of ${file.path}`);
        const mark = body[0];
        if (mark === '\\') continue;
        if (mark === '+') {
          hunk.lines.push({ kind: 'add', text: body.slice(1), newLine: newLine++ });
          newLeft--;
        } else if (mark === '-') {
          hunk.lines.push({ kind: 'del', text: body.slice(1) });
          oldLeft--;
        } else if (mark === ' ' || (body === '' && i < lines.length - 1)) {
          hunk.lines.push({ kind: 'context', text: body.slice(1), newLine: newLine++ });
          oldLeft--;
          newLeft--;
        } else {
          throw new Error(`Unexpected line inside a hunk of ${file.path} at diff line ${i + 1}`);
        }
      }
      if (oldLeft < 0 || newLeft < 0) throw new Error(`Hunk of ${file.path} does not match its header`);
      file.hunks.push(hunk);
    }
  }
  return files;
}

/** Files with text left to comment on. Deleted and binary files have none. */
export function reviewableFiles(files: DiffFile[]): DiffFile[] {
  return files.filter((f) => !f.binary && f.status !== 'deleted' && f.hunks.length > 0);
}

/** Text form for the prompt: every line that can be commented on carries its number. */
export function renderForPrompt(files: DiffFile[]): string {
  return files
    .map((f) => {
      const hunks = f.hunks.map((h) =>
        h.lines
          .map((l) => {
            const mark = l.kind === 'add' ? '+' : l.kind === 'del' ? '-' : ' ';
            return `${String(l.newLine ?? '').padStart(5)} ${mark} ${l.text}`;
          })
          .join('\n'),
      );
      return `FILE ${f.path} (${f.status})\n${hunks.join('\n  ...\n')}`;
    })
    .join('\n\n');
}

/** Line numbers of the new version that are visible in the diff. */
export function visibleLines(file: DiffFile): Set<number> {
  const visible = new Set<number>();
  for (const hunk of file.hunks) {
    for (const line of hunk.lines) if (line.newLine !== undefined) visible.add(line.newLine);
  }
  return visible;
}
