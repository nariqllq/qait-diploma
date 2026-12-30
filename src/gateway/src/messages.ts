/** Messages of the review core are in English for the logs and tests; the page shows them in Russian. */
const KNOWN: [RegExp, string | ((m: RegExpExecArray) => string)][] = [
  [/not a unified diff|Malformed hunk|Diff ends inside|Unexpected line inside|does not match its header/, 'Не удалось прочитать изменение. Нужен вывод команды git diff целиком.'],
  [/has (\d+) characters, the limit is (\d+)/, (m) => `Изменение слишком большое: ${m[1]} символов, предел ${m[2]}.`],
  [/^Time limit reached/, 'Модель не ответила вовремя. Попробуйте ещё раз.'],
  [/HTTP 429/, 'Превышен лимит запросов к модели. Подождите немного и попробуйте ещё раз.'],
  [/HTTP (400|401|403)/, 'Сервис модели отклонил запрос. Проверьте ключ.'],
  [/HTTP 5\d\d/, 'Сервис модели сейчас перегружен или недоступен. Попробуйте ещё раз.'],
  [/^Request failed after/, 'Не удалось связаться с моделью. Попробуйте ещё раз.'],
  [/did not return valid findings/, 'Модель дважды ответила в неверном формате. Попробуйте ещё раз.'],
  [/^Response is /, 'Модель не закончила ответ. Попробуйте ещё раз.'],
  [/^file (.+) is not in the change$/, (m) => `файла ${m[1]} нет в изменении`],
  [/^endLine (\d+) is before startLine (\d+)$/, (m) => `неверный диапазон строк ${m[2]}–${m[1]}`],
  [/^lines (\d+)-(\d+) are not visible in the change to (.+)$/, (m) => `строк ${m[1]}–${m[2]} нет в показанном изменении файла ${m[3]}`],
];

/** An unknown message is returned as it is, so that nothing is hidden. */
export function inRussian(message: string): string {
  for (const [pattern, text] of KNOWN) {
    const match = pattern.exec(message);
    if (match) return typeof text === 'string' ? text : text(match);
  }
  return message;
}
