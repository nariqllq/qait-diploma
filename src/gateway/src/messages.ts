import type { Run } from './store.ts';

export type Lang = 'ru' | 'en';

/** The server works and stores its texts in English; they are translated when they are sent to a Russian page. */
const EXACT: Record<string, string> = {
  'Password required': 'Нужен пароль',
  'Open the application on localhost': 'Откройте приложение по адресу localhost',
  'This server does not accept keys': 'Этот сервер не принимает ключи',
  'This does not look like an API key': 'Это не похоже на API-ключ',
  'Run not found': 'Проверка не найдена',
  'Finding not found': 'Находка не найдена',
  'Not found': 'Не найдено',
  'Saved answers exist only for the samples': 'Сохранённые ответы есть только у примеров',
  'Connect a model first': 'Сначала подключите модель',
  'Choose a sample, paste a diff or enter a pull request link': 'Выберите пример, вставьте diff или укажите ссылку на pull request',
  'No changed text lines found. Paste the output of "git diff".': 'Изменённых строк не найдено. Вставьте вывод команды git diff.',
  'Internal error, see the server log': 'Внутренняя ошибка сервера',
  'request entity too large': 'Изменение слишком большое',
  'Google does not answer. Check the internet connection and try again.': 'Google не отвечает. Проверьте интернет и попробуйте ещё раз.',
  'Google did not accept this key. Copy it again from Google AI Studio.': 'Google не принял этот ключ. Скопируйте его ещё раз из Google AI Studio.',
  'Enter a link like https://github.com/owner/repo/pull/1': 'Нужна ссылка вида https://github.com/owner/repo/pull/1',
  'GitHub did not find this pull request. Only public repositories work for now.': 'GitHub не нашёл этот pull request. Пока работают только публичные репозитории.',
  'This pull request is too large': 'Этот pull request слишком большой',
  'The server was restarted during the review': 'Сервер перезапустился во время проверки',
  'Pasted diff': 'Вставленный diff',
  'Order search by status': 'Поиск заказов по статусу',
  'Simplify display name': 'Упрощение имени профиля',
  'Refactor pagination': 'Переделка постраничного вывода',
  'Rename variables in total()': 'Переименование переменных в total()',
};

const PATTERNS: [RegExp, string][] = [
  [/^Allow sending this code to (.+) first$/, 'Сначала разрешите отправку кода в $1'],
  [/^Google does not offer the model (.+) for this key$/, 'Модель $1 недоступна для этого ключа'],
  [/^Google answered with (HTTP \d+)\. Try again in a minute\.$/, 'Google ответил ошибкой $1. Попробуйте через минуту.'],
  [/^GitHub answered with (HTTP \d+)$/, 'GitHub ответил ошибкой $1'],
  [/^(The input is not a unified diff|Malformed hunk|Diff ends inside|Unexpected line inside|Hunk of .+ does not match its header)[^]*$/, 'Не удалось прочитать изменение. Нужен вывод команды git diff целиком.'],
  [/^The change has (\d+) characters, the limit is (\d+)$/, 'Изменение слишком большое: $1 символов, предел $2.'],
  [/^Time limit reached[^]*$/, 'Модель не ответила вовремя. Попробуйте ещё раз.'],
  [/^Request failed after[^]*HTTP 429[^]*$/, 'Превышен лимит запросов к модели. Подождите немного и попробуйте ещё раз.'],
  [/^Request failed after[^]*HTTP 40[013][^]*$/, 'Сервис модели отклонил запрос. Проверьте ключ.'],
  [/^Request failed after[^]*HTTP 5\d\d[^]*$/, 'Сервис модели сейчас перегружен или недоступен. Попробуйте ещё раз.'],
  [/^Request failed after[^]*$/, 'Не удалось связаться с моделью. Попробуйте ещё раз.'],
  [/^The model did not return valid findings[^]*$/, 'Модель дважды ответила в неверном формате. Попробуйте ещё раз.'],
  [/^Response is [^]*$/, 'Модель не закончила ответ. Попробуйте ещё раз.'],
  [/^file (.+) is not in the change$/, 'файла $1 нет в изменении'],
  [/^endLine (\d+) is before startLine (\d+)$/, 'неверный диапазон строк $2–$1'],
  [/^lines (\d+)-(\d+) are not visible in the change to (.+)$/, 'строк $1–$2 нет в показанном изменении файла $3'],
];

/** Translations of the saved answers, by the English title of the finding. The original stays in the results file. */
const FINDINGS: Record<string, { title: string; explanation: string; suggestion: string }> = {
  'SQL Injection vulnerability': {
    title: 'Уязвимость: SQL-инъекция',
    explanation: 'Параметр status подставляется прямо в текст SQL-запроса через шаблонную строку, без очистки и параметризации. Злоумышленник может выполнить SQL-инъекцию.',
    suggestion: "Используйте параметризованные запросы для всех динамических значений, например: `db.query('SELECT * FROM orders WHERE user_id = $1 AND status = $2', [userId, status])`.",
  },
  'Missing null check for user': {
    title: 'Нет проверки user на null',
    explanation: 'Функция findUser может вернуть null, если пользователя не существует. Без проверки на null или undefined обращение к user.name вызовет TypeError.',
    suggestion: "if (!user) { return 'Unknown user'; }",
  },
  'Incorrect slice end index causes off-by-one error': {
    title: 'Неверная граница slice: ошибка на единицу',
    explanation: 'Array.prototype.slice не включает конечный индекс. Если задать end = start + size - 1 и вызвать all.slice(start, end), теряется последний элемент страницы и возвращается меньше элементов, чем указано в size.',
    suggestion: 'Замените строку 11 на items: all.slice(start, start + size) или задайте end = start + size.',
  },
};

/** An unknown text is returned as it is, so that nothing is hidden. */
export function translate(text: string, lang: Lang): string {
  if (lang === 'en') return text;
  if (Object.hasOwn(EXACT, text)) return EXACT[text]!;
  const found = PATTERNS.find(([pattern]) => pattern.test(text));
  return found ? text.replace(found[0], found[1]) : text;
}

/** A run as the page shows it. Live answers stay in the language they were written in. */
export function translateRun(run: Run, lang: Lang): Run {
  if (lang === 'en') return run;
  return {
    ...run,
    title: run.source === 'pull request' ? run.title : translate(run.title, lang),
    ...(run.error ? { error: translate(run.error, lang) } : {}),
    findings: run.mode === 'saved' ? run.findings.map((f) => ({ ...f, ...FINDINGS[f.title] })) : run.findings,
    rejected: run.rejected.map((r) => ({ ...r, reason: translate(r.reason, lang) })),
  };
}
