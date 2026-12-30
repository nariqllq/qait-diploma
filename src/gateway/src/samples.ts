import { readdirSync, readFileSync } from 'node:fs';
import type { ExpectedDefect } from '../../review-service/src/match.ts';
import type { ReviewResult } from '../../review-service/src/types.ts';

const FIXTURES = new URL('../../review-service/test/fixtures/', import.meta.url);
/** Answers of a real model run, shown when no key is available. */
const SAVED_RUN = new URL('../../review-service/results/2026-12-27T18-38-57-gemini-3.5-flash-lite.json', import.meta.url);

const TITLES: Record<string, string> = {
  'sql-injection': 'Поиск заказов по статусу',
  'missing-null-check': 'Упрощение имени профиля',
  'off-by-one': 'Переделка постраничного вывода',
  'clean-rename': 'Переименование переменных в total()',
};

/** Translation of the texts in SAVED_RUN by the sample; the file itself keeps the original answer. */
const TRANSLATED: Record<string, { title: string; explanation: string; suggestion: string }[]> = {
  'sql-injection': [{
    title: 'Уязвимость: SQL-инъекция',
    explanation: 'Параметр status подставляется прямо в текст SQL-запроса через шаблонную строку, без очистки и параметризации. Злоумышленник может выполнить SQL-инъекцию.',
    suggestion: "Используйте параметризованные запросы для всех динамических значений, например: `db.query('SELECT * FROM orders WHERE user_id = $1 AND status = $2', [userId, status])`.",
  }],
  'missing-null-check': [{
    title: 'Нет проверки user на null',
    explanation: 'Функция findUser может вернуть null, если пользователя не существует. Без проверки на null или undefined обращение к user.name вызовет TypeError.',
    suggestion: "if (!user) { return 'Unknown user'; }",
  }],
  'off-by-one': [{
    title: 'Неверная граница slice: ошибка на единицу',
    explanation: 'Array.prototype.slice не включает конечный индекс. Если задать end = start + size - 1 и вызвать all.slice(start, end), теряется последний элемент страницы и возвращается меньше элементов, чем указано в size.',
    suggestion: 'Замените строку 11 на items: all.slice(start, start + size) или задайте end = start + size.',
  }],
};

export interface Sample {
  id: string;
  title: string;
  diff: string;
  expected: ExpectedDefect[];
  saved?: { date: string; result: Omit<ReviewResult, 'calls'> };
}

interface SavedRun {
  started: string;
  rows: { example: string; result?: Omit<ReviewResult, 'calls'> }[];
}

type Saved = Omit<ReviewResult, 'calls'>;
const translate = (sample: string, result: Saved): Saved =>
  ({ ...result, findings: result.findings.map((f, i) => ({ ...f, ...TRANSLATED[sample]?.[i] })) });

export function loadSamples(): Sample[] {
  const run = JSON.parse(readFileSync(SAVED_RUN, 'utf8')) as SavedRun;
  const order = Object.keys(TITLES);
  return readdirSync(FIXTURES, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map(({ name }) => {
      const read = (file: string): string => readFileSync(new URL(`${name}/${file}`, FIXTURES), 'utf8');
      const result = run.rows.find((r) => r.example === name)?.result;
      return {
        id: name,
        title: TITLES[name] ?? name,
        diff: read('change.diff'),
        expected: (JSON.parse(read('expected.json')) as { defects: ExpectedDefect[] }).defects,
        ...(result ? { saved: { date: run.started, result: translate(name, result) } } : {}),
      };
    })
    .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
