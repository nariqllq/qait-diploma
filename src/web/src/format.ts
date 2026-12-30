import { lang } from './i18n.tsx';

const locale = lang === 'ru' ? 'ru-RU' : 'en-GB';
export const day = (iso: string): string =>
  new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
export const time = (iso: string): string =>
  new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const tenths = (n: number): string => n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const seconds = (ms: number): string => `${tenths(ms / 1000)} ${lang === 'ru' ? 'с' : 's'}`;
export const percent = (part: number): string => `${tenths(part * 100)}%`;
export const lines = (l: { startLine: number; endLine: number }): string =>
  l.startLine === l.endLine ? `${l.startLine}` : `${l.startLine}–${l.endLine}`;
