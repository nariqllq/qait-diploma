export const day = (iso: string): string =>
  new Date(iso).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
export const time = (iso: string): string =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')} с`;
export const lines = (l: { startLine: number; endLine: number }): string =>
  l.startLine === l.endLine ? `${l.startLine}` : `${l.startLine}–${l.endLine}`;

const rules = new Intl.PluralRules('ru');
/** plural(2, 'находка', 'находки', 'находок') is "2 находки". */
export const plural = (n: number, one: string, few: string, many: string): string => {
  const form = rules.select(n);
  return `${n} ${form === 'one' ? one : form === 'few' ? few : many}`;
};
