import { RU } from './ru.ts';

export type Text = keyof typeof RU;
export type Lang = 'ru' | 'en';

const saved = localStorage.getItem('qait-lang');
export const lang: Lang = saved === 'en' ? 'en' : 'ru';

/** Text of the page in the chosen language. English is the key, Russian is in ru.ts. */
export const t = (text: Text): string => (lang === 'ru' ? RU[text] : text);

const rules = new Intl.PluralRules('ru');
/** Number with a noun: count(2, ['file', 'files'], ['файл', 'файла', 'файлов']) is "2 файла". */
export function count(n: number, en: [string, string], ru: [string, string, string]): string {
  if (lang === 'en') return `${n} ${n === 1 ? en[0] : en[1]}`;
  const form = rules.select(n);
  return `${n} ${form === 'one' ? ru[0] : form === 'few' ? ru[1] : ru[2]}`;
}

/** The page is loaded again, so every text, date and server message changes at once. */
function choose(next: Lang) {
  if (next === lang) return;
  localStorage.setItem('qait-lang', next);
  location.reload();
}

export function LangSwitch() {
  return (
    <span className="lang" role="group" aria-label={t('Language')}>
      <button lang="ru" title="Русский" aria-pressed={lang === 'ru'} onClick={() => choose('ru')}>RU</button>
      <button lang="en" title="English" aria-pressed={lang === 'en'} onClick={() => choose('en')}>EN</button>
    </span>
  );
}
