import { useEffect, useRef } from 'react';
import type { DiffFile, Finding } from './api.ts';

const MARK = { add: '+', del: '-', context: ' ' } as const;

/** Raw text of a diff, before a review. */
export function DiffView({ text }: { text: string }) {
  const body = text.trimEnd().split('\n');
  const start = Math.max(body.findIndex((l) => l.startsWith('+++')), 0);
  return (
    <pre className="diff">
      {body.slice(start).map((line, i) => {
        const kind = i === 0 || line.startsWith('@@') ? 'meta' : line[0] === '+' ? 'add' : line[0] === '-' ? 'del' : '';
        return <div key={i} className={kind}>{i === 0 ? line.replace(/^\+\+\+ (b\/)?/, '') : line || ' '}</div>;
      })}
    </pre>
  );
}

/** One file of a finished review; the lines of the chosen finding are marked. */
export function FileView({ file, location }: { file: DiffFile; location: Finding['location'] }) {
  const box = useRef<HTMLPreElement>(null);
  const isMarked = (n?: number) => n !== undefined && n >= location.startLine && n <= location.endLine;
  useEffect(() => {
    const first = box.current?.querySelector<HTMLElement>('.hl');
    if (box.current && first) box.current.scrollTop = first.offsetTop - box.current.clientHeight / 3;
  }, [file, location]);
  return (
    <pre className="diff" ref={box}>
      {file.hunks.map((hunk, h) => (
        <div key={h}>
          <div className="meta">{hunk.header}</div>
          {hunk.lines.map((line, i) => (
            <div key={i} className={`${line.kind}${isMarked(line.newLine) ? ' hl' : ''}`}>
              <span className="no">{line.newLine ?? ''}</span>{MARK[line.kind]} {line.text}
            </div>
          ))}
        </div>
      ))}
    </pre>
  );
}
