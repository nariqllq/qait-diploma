import { ArrowRight, ArrowUp, Bug, ChevronDown, CircleCheck, Code, GitPullRequest, KeyRound, ListChecks, LockKeyhole, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Logo } from './Logo.tsx';

const CHECKS = [
  { Icon: ListChecks, title: 'Находки на реальных строках', text: 'Каждая находка должна указывать на строку показанного изменения. Остальные отбрасываются, и страница объясняет почему.' },
  { Icon: KeyRound, title: 'Секреты вырезаются', text: 'Известные виды ключей и токенов удаляются до отправки кода. Необычный секрет может остаться, поэтому проверьте код и сами.' },
  { Icon: LockKeyhole, title: 'Сначала ваше разрешение', text: 'Код уходит в модель, только когда вы подтвердите, что его можно отправить.' },
  { Icon: ShieldCheck, title: 'Последнее слово за вами', text: 'Проверка только советует. Человек подтверждает находку, отклоняет её или отмечает исправленной.' },
];

const FEATURES: { name: string; text: string; picture: ReactNode }[] = [
  {
    name: 'Одна ссылка и вся проверка',
    text: 'Вставьте ссылку на публичный pull request на GitHub. QAIT загрузит изменение и попросит модель найти дефекты. Можно вставить и сам diff.',
    picture: <>
      <span className="bubble"><GitPullRequest size={14} />github.com/owner/repo/pull/1</span>
      <ArrowRight className="down" size={16} />
      <span className="panel"><b>Изменено 2 файла</b><small>src/orders.ts</small><small>src/profile.ts</small></span>
    </>,
  },
  {
    name: 'Точные строки, причина и исправление',
    text: 'У находки есть важность, тип, номера строк, объяснение и вариант исправления.',
    picture: <>
      <pre><span>5</span>{'WHERE status = \'${status}\''}</pre>
      <span className="bubble red"><Bug size={14} />SQL-инъекция, критическая</span>
      <span className="panel"><b>Как исправить</b><small>Параметризованный запрос</small></span>
    </>,
  },
  {
    name: 'Вы решаете, что верно',
    text: 'Подтвердите находку, отметьте её ложной или исправленной. Доска покажет, что ещё ждёт решения.',
    picture: <span className="columns3">
      <span><b>Новые</b><i /><i /></span><span><b>Верные</b><i /></span><span><b>Готово</b><i /><i /></span>
    </span>,
  },
  {
    name: 'Результаты в цифрах',
    text: 'Обзор считает проверки, находки, время и сколько находок люди признали верными.',
    picture: <span className="chart"><i style={{ height: '45%' }} /><i style={{ height: '70%' }} /><i style={{ height: '55%' }} /><i style={{ height: '92%' }} /></span>,
  },
];

const QUESTIONS: [string, string][] = [
  ['Как работает проверка?', 'QAIT удаляет известные виды секретов, отправляет изменение языковой модели и просит найти дефекты в строгом формате. Затем проверяет, что каждая находка указывает на показанные строки.'],
  ['Может ли модель ошибиться?', 'Да. Она может пропустить дефект или придраться к верному коду. Поэтому каждая находка ждёт решения человека, а ложные мы считаем.'],
  ['Что происходит с моим кодом?', 'Он уходит поставщику модели только после вашего разрешения. Результат хранится в истории на этом сервере.'],
  ['Нужен ли ключ?', 'Для новой проверки нужен API-ключ Gemini. Без него можно открыть сохранённые ответы настоящего запуска модели на примерах.'],
  ['Какие языки поддерживаются?', 'Модель прочитает любое текстовое изменение. Качество пока проверено только на четырёх небольших примерах на TypeScript.'],
  ['Что будет дальше?', 'Комментарии прямо в pull request на GitHub, тесты интерфейса в браузере и общий отчёт.'],
];

const show = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

export function Home() {
  const [link, setLink] = useState('');
  const [feature, setFeature] = useState(0);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (link.trim()) location.hash = `#/new?pull=${encodeURIComponent(link.trim())}`;
  }
  return (
    <div className="home">
      <div className="bar">
        <Logo />
        <nav aria-label="Главное меню">
          <button onClick={() => show('how')}>Как это работает</button>
          <button onClick={() => show('features')}>Возможности</button>
          <button onClick={() => show('faq')}>Вопросы</button>
          <a className="cta small" href="#/dashboard">Открыть</a>
        </nav>
      </div>

      <section className="hero">
        <div className="wrap">
          <div>
            <h1><span>Быстрее в релиз.</span> <span>Меньше ошибок.</span> <span>Доверьте проверку кода ИИ.</span></h1>
            <p>Дайте QAIT ссылку на pull request. Он прочитает изменение, найдёт дефекты и покажет точные строки, причину и исправление.</p>
            <p className="second">Модель советует, решает команда.</p>
            <form className="prompt" onSubmit={submit}>
              <input aria-label="Ссылка на pull request" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://github.com/owner/repo/pull/1" />
              <div>
                <span><i><GitPullRequest size={12} />Публичный PR</i><a href="#/new">Пример или diff</a></span>
                <button aria-label="Продолжить с этим pull request" disabled={!link.trim()}><ArrowUp size={15} /></button>
              </div>
            </form>
            <div className="ctas">
              <a className="cta" href="#/dashboard">Открыть QAIT <ArrowRight size={14} /></a>
              <a className="plain" href="#/new">Попробовать пример <ArrowRight size={14} /></a>
            </div>
          </div>
          <Preview />
        </div>
      </section>

      <section className="dark" id="how">
        <div className="wrap">
          <h2>Хватит искать дефекты строка за строкой.</h2>
          <p className="lead">На входе изменение кода, на выходе находки с объяснением. QAIT готовит изменение, спрашивает модель, проверяет ответ и хранит ваши решения.</p>
          <div className="flow">
            <div><span className="sign blue"><Code size={20} /></span><small>Вход</small><b>Изменение кода</b><span className="chips"><i>Pull request</i><i>Diff</i><i>Пример</i></span></div>
            <ArrowRight size={18} />
            <div className="core"><img src="/logo.png" alt="" width="40" height="40" /><small>Проверка QAIT</small><b>Подготовить, спросить, проверить, объяснить</b><span className="chips"><i>Безопасность</i><i>Логика</i><i>Работа с null</i></span></div>
            <ArrowRight size={18} />
            <div><span className="sign amber"><Bug size={20} /></span><small>Выход</small><b>Находки для решения</b><p>Строки, причина, исправление</p></div>
          </div>
          <div className="hood"><span>Что внутри</span></div>
          <h3>Ответ не просто получен, а проверен.</h3>
          <div className="cards">
            {CHECKS.map(({ Icon, title, text }) => <div key={title}><Icon size={20} /><b>{title}</b><p>{text}</p></div>)}
          </div>
        </div>
      </section>

      <section className="features" id="features">
        <div className="wrap">
          <div>
            <h2>Вся проверка кода.<br />По одному изменению.</h2>
            <p className="lead">От ссылки до решения в одном месте.</p>
            <ol>
              {FEATURES.map(({ name, text }, i) => (
                <li key={name} className={i === feature ? 'on' : ''}>
                  <button aria-expanded={i === feature} onClick={() => setFeature(i)}><small>0{i + 1}</small>{name}</button>
                  {i === feature && <p>{text}</p>}
                </li>
              ))}
            </ol>
          </div>
          <div className="picture" aria-hidden="true"><em>0{feature + 1}</em>{FEATURES[feature]!.picture}</div>
        </div>
      </section>

      <section className="faq" id="faq">
        <div className="wrap">
          <h2>Есть вопросы?<span>Есть ответы.</span></h2>
          <div>{QUESTIONS.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={15} /></summary><p>{answer}</p></details>)}</div>
        </div>
      </section>

      <footer>
        <div>
          <Logo />
          <nav aria-label="Нижнее меню"><a href="#/new">Новая проверка</a><a href="#/runs">История</a><a href="#/board">Доска багов</a><a href="https://github.com/nariqllq/qait-diploma" target="_blank" rel="noreferrer">GitHub</a></nav>
          <p>Дипломный проект. Astana IT University, SE-2406, 2026–2027. Внешний вид взят из QAIT.dev, прежней работы команды.</p>
        </div>
      </footer>
    </div>
  );
}

/** Picture of a result: the SQL sample as gemini-3.5-flash-lite answered it on 27 December 2026, translated. */
function Preview() {
  return (
    <div className="preview" aria-hidden="true">
      <div className="window back"><div className="dots"><i /><i /><i /><span>Доска багов</span></div></div>
      <div className="window">
        <div className="dots"><i /><i /><i /><span>QAIT, пример результата</span></div>
        <div className="mini">
          <div className="side"><img src="/logo.png" alt="" width="16" height="16" /><span>Обзор</span><span>Новая проверка</span><span className="on">История</span><span>Доска багов</span></div>
          <div className="inside">
            <div className="title"><b>Уязвимость: SQL-инъекция</b><span className="pill critical">критическая</span></div>
            <small>src/orders.ts, строки 4–7 · безопасность</small>
            <pre className="diff">
              <div className="del">- return db.query('SELECT * FROM orders</div>
              <div className="del">-   WHERE user_id = $1 AND status = $2', [</div>
              <div className="add hl">+ return db.query(</div>
              <div className="add hl">+   `… AND status = '${'{'}status{'}'}'`,</div>
              <div className="add hl">+   [userId],</div>
            </pre>
            <div className="why fix"><h3>Как исправить</h3><p>Используйте параметризованные запросы для всех динамических значений.</p></div>
            <div className="actions"><span className="btn"><CircleCheck size={13} />Подтвердить</span><span className="btn ghost">Ложная</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}
