# Гайд по контенту upskills

Весь контент проверяется скриптом `npm run content:validate` (Zod-схема в `src/lib/content-schema.ts`).
Пишите ответы сами, не копируйте чужие статьи. Источники — официальная документация, спецификации, авторитетные инженерные блоги.

## Актуальность

Дата среза — **декабрь 2026**. Ориентиры по версиям:

- React 19.x (Server Components, Actions, `use`, `useOptimistic`, `useActionState`, `useEffectEvent`, `<Activity>`, React Compiler 1.0);
- Next.js 16.5.x (App Router, Turbopack по умолчанию, Cache Components, `proxy.ts` вместо `middleware.ts`, асинхронные `params`/`searchParams`, `updateTag`/`revalidateTag`);
- Node.js 26 LTS (актуальная LTS-линия; 24 — maintenance), встроенная поддержка TypeScript через type stripping, встроенный test runner;
- TypeScript 7.x (нативный компилятор, тот же язык типов);
- Tailwind CSS 4.x (CSS-first конфигурация, `@theme`, `@import "tailwindcss"`, движок Oxide);
- PostgreSQL 18+.

Не выдумывайте точные детали версий, в которых не уверены. Формулируйте ответ так, чтобы он был верен и без знания минорной версии, а версионно-зависимые вещи явно помечайте («в Next.js 16…»). Ссылки — только на реально существующие стабильные страницы (MDN, react.dev, nextjs.org/docs, nodejs.org/docs, postgresql.org/docs, redis.io/docs, mongodb.com/docs, web.dev, owasp.org, typescriptlang.org/docs, tailwindcss.com/docs, martinfowler.com).

## Вопросы (`content/questions/<track>.json`)

Файл — JSON-массив объектов:

```json
{
  "id": "js-event-loop-microtasks",
  "track": "javascript",
  "topic": "Event loop",
  "section": "js-event-loop",
  "topics": ["javascript-core", "async-event-loop"],
  "level": "senior",
  "type": "theory",
  "mustKnow": true,
  "question": "Чем микрозадачи отличаются от макрозадач и когда они выполняются?",
  "shortAnswer": "Краткий ответ на 30–60 секунд: 1–3 предложения по делу.",
  "answer": "Подробный ответ в Markdown: ### Заголовки, абзацы, списки, таблицы, блоки кода с указанием языка.",
  "pitfalls": [
    "Типичная ошибка или чего не хватает в слабом ответе.",
    "Ещё одна."
  ],
  "followUps": [
    { "q": "Дополнительный вопрос интервьюера", "a": "Короткий ответ на него." }
  ],
  "tags": ["event-loop", "promises"],
  "sources": [
    { "title": "MDN: JavaScript execution model", "url": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model" }
  ],
  "verifiedAt": "2026-12"
}
```

### Типы

- `theory` — обычный вопрос с развёрнутым ответом.
- `output` — «Что выведет код?». Обязательны `code` (строка с кодом) и блок выбора ответа.
- `quiz` — вопрос с вариантами ответа (например, «какой HTTP-статус корректнее»).
- `design` — проектирование или архитектурный кейс. В `answer` — структурированный разбор, в `rubric` — 4–7 пунктов, которые ждёт интервьюер.
- `behavioral` — поведенческий вопрос. В `answer` — как строить ответ по STAR + пример.
- `english` — английская грамматика/лексика для IT-собеседований.

Для `output`, `quiz`, `english` обязательны:

```json
"options": ["вариант 1", "вариант 2", "вариант 3", "вариант 4"],
"correctOption": 1
```

`correctOption` — индекс правильного варианта с нуля. Варианты должны быть правдоподобными, без очевидно шуточных.

### Требования к качеству

- `id`: kebab-case, уникальный, с префиксом трека (см. ниже). Например, `react-useeffect-cleanup`.
- `question` — так, как спросил бы интервьюер. Без воды.
- `shortAnswer` — 1–3 предложения, минимум 30 символов.
- `answer` — 600–1600 знаков (можно больше для сложных тем), минимум 180. Структура: суть → как работает/пример → trade-offs или частые ошибки. Не пересказывайте `shortAnswer` другими словами — углубляйте. Код в ```js / ```ts / ```tsx / ```sql / ```bash.
- `pitfalls` — 1–4 конкретных пункта, минимум 1.
- `followUps` — 1–3 пары вопрос-ответ, минимум 1.
- `tags` — 2–5 тегов.
- `sources` — 1–3 ссылки, минимум 1, только официальные/авторитетные.
- `level`: `junior`, `middle` или `senior`; junior — базовые определения и простые примеры, middle — уверенное применение и типичные ловушки, senior — внутренности, trade-offs и архитектурные последствия.
- `section`: подтема внутри трека из `TRACK_SECTIONS` (`src/lib/taxonomy.ts`), например `js-event-loop`.
- `topics`: 1–3 сквозные темы из `CURATED_TOPICS` (`src/lib/taxonomy.ts`). Удобная функция `topicsForQuestion(track, section)` подсказывает темы по умолчанию; можно добавить ещё одну уместную тему.
- `en`: обязательный английский блок перевода для переключателя RU/EN: `question`, `shortAnswer`, `answer`, `pitfalls`, `followUps`, `topic`, `tags`; для вопросов с вариантами — `options` (в том же порядке), для `rubric` — переведённый `rubric`. Проверка: `npx tsx scripts/validate-translations.ts`.
- `mustKnow`: `true` примерно у 40–55% вопросов трека.
- Разнообразие: не делайте 10 вопросов про одно и то же. Вопросы должны покрывать весь заявленный трек.
- Не дублируйте вопросы между треками. Смежную тему раскрывайте под своим углом (React — про рендер и хуки, Next.js — про фреймворк, Node.js — про серверный рантайм).
- Никаких вымышленных API и цифр. Если сомневаетесь — проверьте официальную документацию или сформулируйте без точной цифры.

### Префиксы ID и количество

| Файл | track | Префикс | Вопросов |
|---|---|---|---:|
| `javascript.a.json` + `javascript.b.json` | `javascript` | `js-` | 30 + 30 |
| `typescript.json` | `typescript` | `ts-` | 28 |
| `browser.json` | `browser` | `web-` | 32 |
| `react.a.json` + `react.b.json` | `react` | `react-` | 28 + 27 |
| `nextjs.json` | `nextjs` | `next-` | 36 |
| `tailwind.json` | `tailwind` | `css-` | 18 |
| `nodejs.a.json` + `nodejs.b.json` | `nodejs` | `node-` | 20 + 20 |
| `backend.a.json` + `backend.b.json` | `backend` | `api-` | 19 + 19 |
| `databases.a.json` + `databases.b.json` | `databases` | `db-` | 24 + 24 |
| `architecture.json` | `architecture` | `arch-` | 36 |
| `system-design.json` | `system-design` | `sd-` | 22 |
| `engineering.json` | `engineering` | `qa-` | 28 |
| `behavioral.json` | `behavioral` | `beh-` | 12 |
| `english.json` | `english` | `en-` | 24 |

Порядок вопросов внутри файла — от базы к более сложным темам, но уровень (`middle`/`senior`) ставьте по реальной сложности.

## Задачи (`content/tasks/<slug>.json`)

Схема в `src/lib/content-schema.ts` (`taskSchema`). Подробности — в отдельных инструкциях для задач.

## English for IT

### `content/english/vocabulary.json`

JSON-массив из 120 записей:

```json
{
  "id": "deployment",
  "term": "deployment",
  "translation": "развёртывание, деплой",
  "partOfSpeech": "noun",
  "definition": "The process of releasing a new version of an application to users.",
  "example": "We automated the deployment so that every merge to main ships to staging.",
  "exampleTranslation": "Мы автоматизировали деплой, чтобы каждый мерж в main попадал на staging.",
  "category": "Deploy & infrastructure",
  "level": "B1",
  "tags": ["deploy", "devops"]
}
```

Категории (примерно равные группы): `Interview & career`, `Code & architecture`, `Bugs & debugging`, `Performance`, `Deploy & infrastructure`, `Data & databases`, `Teamwork & process`, `Frontend & UI`. Уровни: A2 — 10%, B1 — 40%, B2 — 35%, C1 — 15%. `example` — естественное предложение из рабочей жизни разработчика.

### `content/english/phrases.json`

JSON-массив из 40 записей:

```json
{
  "id": "could-you-repeat",
  "phrase": "Could you repeat that, please?",
  "translation": "Не могли бы вы повторить?",
  "category": "clarification",
  "context": "Переспросить, если не расслышали вопрос на собеседовании.",
  "example": "Sorry, could you repeat that, please? I want to make sure I understand the question.",
  "exampleTranslation": "Извините, не могли бы вы повторить? Хочу убедиться, что правильно понял вопрос.",
  "level": "A2"
}
```

Категории: `interview` (12), `clarification` (6), `explaining` (6), `standup` (5), `code-review` (5), `smalltalk` (6). Фразы должны быть живыми и полезными именно на техническом собеседовании и в работе.

## Стартовая диагностика (`content/diagnostic.json`)

JSON-массив из 39 вопросов: по 3 вопроса на каждый трек, КРОМЕ `behavioral` (13 треков × 3): `javascript`, `typescript`, `browser`, `react`, `nextjs`, `tailwind`, `nodejs`, `backend`, `databases`, `architecture`, `system-design`, `engineering`, `english`. На каждый трек — один вопрос уровня `junior`, один `middle` и один `senior`.

```json
{
  "id": "diag-javascript-1",
  "track": "javascript",
  "topic": "Event loop",
  "level": "middle",
  "question": "Что выведет код?",
  "code": "console.log('A'); setTimeout(() => console.log('B'), 0); Promise.resolve().then(() => console.log('C')); console.log('D');",
  "options": ["A, D, B, C", "A, D, C, B", "A, B, C, D", "D, A, C, B"],
  "correctOption": 1,
  "explanation": "Почему правильный вариант верен и почему остальные неверны.",
  "verifiedAt": "2026-12"
}
```

Требования: одна правильная опция, 3–5 правдоподобных вариантов (без «все перечисленное» и шуток), `explanation` 1–3 предложения. Вопросы — базовый срез для определения пробелов: на каждый трек один `junior`, один `middle` и один `senior`, покрывающие разные темы трека. Без `behavioral`. ID: `diag-<track>-junior`, `diag-<track>-1` (middle) и `diag-<track>-2` (senior).

## Паттерны (`content/patterns.json`)

JSON-массив из 26 карточек:

```json
{
  "id": "strategy",
  "name": "Strategy",
  "ru": "Стратегия",
  "category": "behavioral",
  "essence": "Инкапсулирует взаимозаменяемые алгоритмы за общим интерфейсом и позволяет выбирать их во время выполнения.",
  "problem": "Какую проблему решает паттерн и когда он уместен.",
  "whenToUse": ["..."],
  "whenNotToUse": ["..."],
  "code": "type Strategy = ...",
  "language": "ts",
  "relatedIds": ["factory-method"],
  "tags": ["gof", "behavioral"],
  "sources": [{ "title": "Refactoring.Guru: Strategy", "url": "https://refactoring.guru/design-patterns/strategy" }],
  "verifiedAt": "2026-12"
}
```

`category`: `creational`, `structural`, `behavioral`, `architecture`. Состав: 5 creational (Factory Method, Abstract Factory, Builder, Prototype, Singleton), 6 structural (Adapter, Decorator, Facade, Proxy, Composite, Bridge), 8 behavioral (Strategy, Observer, Command, State, Chain of Responsibility, Template Method, Iterator, Visitor), 7 architecture (Repository, Middleware / Chain, Dependency Injection, State Machine, Retry with Backoff, Circuit Breaker, Transactional Outbox). Код на TypeScript (или `text`/`sql`, если так нагляднее), 8–25 строк, с комментариями по делу.
