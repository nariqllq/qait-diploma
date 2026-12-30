export const day = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
export const time = (iso: string): string =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)} s`;
export const lines = (l: { startLine: number; endLine: number }): string =>
  l.startLine === l.endLine ? `${l.startLine}` : `${l.startLine}–${l.endLine}`;
