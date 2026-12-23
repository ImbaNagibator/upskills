# upskills

**Открытый тренажёр для подготовки к собеседованиям Senior Fullstack.** Теория с активным припоминанием, практика кода с тестами, паттерны, system design, стартовая диагностика пробелов и English for IT — в одном приложении, которое работает на телефоне и ноутбуке, офлайн и без регистрации.

[![CI](https://github.com/ImbaNagibator/upskills/actions/workflows/ci.yml/badge.svg)](https://github.com/ImbaNagibator/upskills/actions/workflows/ci.yml)
[![Deploy](https://github.com/ImbaNagibator/upskills/actions/workflows/deploy.yml/badge.svg)](https://github.com/ImbaNagibator/upskills/actions/workflows/deploy.yml)

Демо после включения GitHub Pages: **https://imbanagibator.github.io/upskills/**

![Главная upskills](docs/screenshots/home.png)

## Что внутри

- **1340 вопросов** для Senior Fullstack: JavaScript и event loop, TypeScript, браузер и сети, React 19, Next.js 16, Tailwind и CSS, Node.js 26, backend и безопасность, базы данных, паттерны и архитектура, system design, тестирование/CI/CD, behavioral и English for IT.
- **50 практических задач**: 14 по JS/TS и async, 5 по DOM и браузеру, 9 по React, 4 по HTML/CSS/Tailwind, 10 по PostgreSQL, 8 задач для самопроверки по Node.js и архитектуре.
- **Настоящие раннеры в браузере**: JavaScript и TypeScript компилируются esbuild-wasm и выполняются в изолированном Web Worker; React и DOM — в sandbox-iframe с тестами; SQL — на настоящем PostgreSQL (PGlite/WASM); HTML и Tailwind — с живым превью.
- **Грейды вопросов**: Junior, Middle и Senior в любой комбинации; готовые пресеты «Начинаю с нуля», «Джуниор → мидл», «Мидл → сеньор» и другие. Выбранные грейды применяются в каталоге, темах, повторении, mock и диагностике; в Настройках можно задать свой уровень для дневного плана.
- **Темы и подтемы**: внутри каждого трека — подтемы (например, React → «Хуки», «Рендеринг», «Server Components»), а в разделе «Темы» — сквозные подборки (Event Loop и асинхронность, CI/CD и релизы, SQL и базы данных, observability и другие) с прогрессом и запуском тренировки по выбранной теме.
- **Стартовая диагностика**: 39 вопросов (Junior, Middle и Senior по каждому треку и English) с выбором грейдов, картой сильных сторон и пробелов и персональным планом на первые дни.
- **English for IT**: 120 IT-терминов, 40 фраз для собеседования, дейликов и code review, 100 вопросов по грамматике и употреблению. Карточки с озвучкой через голоса браузера и интервальным повторением. Карточки с озвучкой через голоса браузера и интервальным повторением.
- **Язык интерфейса и контента RU/EN**: переключатель в Настройках и в навигации переводит весь интерфейс, названия треков и подтем, вопросы с разборами, задачи, паттерны, диагностику и English for IT. Выбор языка сохраняется и синхронизируется между устройствами.
- **Повторение по SM-2-лайт**: «Не знаю» → возврат через 10 минут, «Повторить» → сокращение интервала, «Знаю» → лестница 1 → 3 → 7 → 16 → 35 → 90 дней.
- **Честная проверка ответа**: клик по варианту только выбирает его; результат появляется после кнопки «Проверить ответ». Кнопка «Не знаю» сразу показывает правильный вариант и разбор — в вопросах, повторении и диагностике.
- **Личные отметки «Важное»**: помечайте трудные вопросы, задачи, карточки English и паттерны; фильтруйте их в каталогах и возвращайтесь к разделу «Важное для себя» в прогрессе. Отметки синхронизируются вместе с остальным прогрессом.
- **Mock-интервью**: случайные вопросы из выбранных треков, таймер, честная самооценка и разбор ошибок.
- **Прогресс**: серия дней, календарь активности, освоение по трекам, слабые места, история mock-сессий и диагностик.
- **Аккаунт всегда на виду:** после входа в сайдбаре и в шапке телефона показываются GitHub-аватар или иконка почты, имя/email и статус синхронизации; клик ведёт в Настройки → Синхронизация. Если вход не выполнен, там же есть кнопка «Войти».
- **Local-first**: всё работает без аккаунта и без сети; прогресс хранится в IndexedDB. Опционально — синхронизация между устройствами через Supabase с RLS.
- **PWA**: установка на домашний экран, офлайн-оболочка, скачивание треков для офлайна и уведомление об обновлении.

| Каталог | Практика |
| --- | --- |
| ![Каталог вопросов](docs/screenshots/catalog.png) | ![Практика: React-задача](docs/screenshots/practice.png) |
| **English for IT** | **Паттерны** |
| ![English for IT](docs/screenshots/english.png) | ![Паттерны](docs/screenshots/patterns.png) |

<p align="left">
  <img src="docs/screenshots/home-mobile.png" alt="Главная на телефоне" width="320" />
</p>

## Контент

Срез актуальности — **декабрь 2026**: React 19.x, Next.js 16.5.x, Node.js 26 LTS, TypeScript 7.x (вопросы про язык, не про миграцию инструментов), Tailwind CSS 4.x, PostgreSQL 18+. У каждого вопроса есть короткий ответ, подробный разбор, частые ошибки, follow-up, источники и дата проверки.

| Трек | Вопросов |
| --- | ---: |
| JavaScript и event loop | 100 |
| TypeScript | 100 |
| Браузер, сети и безопасность | 100 |
| React | 100 |
| Next.js | 100 |
| Tailwind CSS и CSS | 100 |
| Node.js | 100 |
| Backend, API и auth | 100 |
| Базы данных | 100 |
| Паттерны и архитектура | 100 |
| System design | 100 |
| Тестирование, CI/CD и observability | 100 |
| Behavioral и разбор проекта | 40 |
| English for IT (грамматика и употребление) | 100 |
| **Итого** | **1340** |

Дополнительно: 26 карточек паттернов, 120 слов и 40 фраз в English for IT, 39 вопросов стартовой диагностики (по одному Junior, Middle и Senior на трек), 50 задач. План расширения базы выполнен: 12 технических треков и English доведены до 100 вопросов, Behavioral — до 40 ([`docs/expansion-plan.md`](docs/expansion-plan.md)). Каждый вопрос размечен подтемой (`section`) и сквозными темами (`topics`).

### Практика

| Тип | Задач | Проверка |
| --- | ---: | --- |
| JS / TS и async | 14 | Реальные тесты в Web Worker: debounce, throttle, deepClone, EventEmitter, curry, promiseAll, retry, limiter и др. |
| DOM и браузер | 5 | Тесты в sandbox-iframe: делегирование событий, live-фильтр, todo, валидация формы, клавиатурные вкладки |
| React | 9 | JSX-компиляция, живое превью и тесты взаимодействия: хуки, вкладки, аккордеон, форма, stopwatch, modal, async-state, сортируемая таблица |
| HTML / CSS / Tailwind | 4 | Живое превью с локальным Tailwind и чек-лист самопроверки |
| PostgreSQL | 10 | Запрос выполняется на настоящем PostgreSQL в WASM и сравнивается с эталоном; JOIN, агрегаты, окна, рекурсивный CTE, keyset-пагинация |
| Node.js и архитектура | 8 | Редактор, эталонное решение, разбор и чек-лист: потоки, graceful shutdown, AsyncLocalStorage, Redis-лок, идемпотентный worker, rate limiter, оптимизация SQL, resilient API-клиент |

## Стек

- **Next.js 16.5** (App Router, static export), **React 19.3**, **TypeScript**, **Tailwind CSS 4**.
- **Контент**: JSON + Zod-валидация, Markdown-разбор через `react-markdown` + `rehype-highlight`.
- **Локальные данные**: IndexedDB (Dexie), синхронизация — Supabase (опционально), слияние last-write-wins по элементу.
- **Раннеры**: `esbuild-wasm`, Web Worker, sandbox-iframe, `@electric-sql/pglite` (PostgreSQL WASM), `@tailwindcss/browser`.
- **Редактор**: CodeMirror 6.
- **PWA**: собственный service worker (генерируется при сборке), манифест, офлайн-кеш страниц и треков.
- **Деплой**: GitHub Actions → GitHub Pages. CI: валидация контента, типы, lint, тесты эталонных решений, статическая сборка и Playwright (десктоп + мобильный viewport).

## Быстрый старт

Нужен Node.js 22+ (рекомендуется 24 LTS) и npm.

```bash
npm ci
npm run dev
```

Откройте http://localhost:3000. При первом запуске `predev` соберёт данные контента и ассеты раннеров (PGlite, React vendor, Tailwind, esbuild.wasm) в `public/`.

Production-сборка и локальный просмотр:

```bash
npm run build
npm run preview
```

По умолчанию сборка идёт без `basePath` и открывается на http://localhost:4173/. Чтобы проверить именно путь GitHub Pages `/upskills/`:

```bash
NEXT_PUBLIC_BASE_PATH=/upskills npm run build
NEXT_PUBLIC_BASE_PATH=/upskills npm run preview
# http://localhost:4173/upskills/
```

### Скрипты

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Dev-сервер Next.js; перед ним собираются данные и ассеты раннеров |
| `npm run build` | Валидация контента → сборка ассетов раннеров → данные → `next build` → `postbuild` (service worker) |
| `npm run preview` | Статический сервер для `out/` с поддержкой `NEXT_PUBLIC_BASE_PATH` |
| `npm run content:validate` | Строгая проверка всего контента: количество, Zod-схемы, уникальность ID, источники |
| `npm run content:build` | Собирает `public/data/questions.json`, `english.json`, `diagnostic.json` |
| `npm run test:content` | Эталоны JS/SQL-задач, проверки аккаунта, таксономии и i18n |
| `npm run test:i18n` | Юнит-тесты перевода интерфейса, плюрализации и локализации контента |
| `npx tsx scripts/validate-translations.ts` | Проверка полноты и качества английских переводов (`en`) контента |
| `npm run test:e2e` | Playwright: учеба, повторение, диагностика, практика, English, mock, настройки, офлайн |
| `npm run typecheck`, `npm run lint` | TypeScript и ESLint |
| `npm run check` | Валидация контента + типы + lint + тесты эталонов |

## Синхронизация через Supabase (опционально)

Без Supabase приложение полностью работоспособно: прогресс остаётся в браузере, а перенести его можно через **Настройки → Экспортировать/Импортировать JSON**. Синхронизация нужна, чтобы телефон и ноутбук видели один прогресс.

1. Создайте бесплатный проект в [Supabase](https://supabase.com/).
2. В **SQL Editor** выполните миграцию [`supabase/migrations/0001_user_items.sql`](supabase/migrations/0001_user_items.sql). Она создаёт таблицу `user_items` и RLS-политики: каждый пользователь видит и меняет только свои строки (`auth.uid() = user_id`). Anon-ключ остаётся публичным, service-role ключ в клиенте не используется.
3. В **Authentication → Providers** включите **GitHub** (укажите Client ID/Secret вашего GitHub OAuth App; callback URL Supabase покажет в интерфейсе) и/или **Email** (magic link).
4. В **Authentication → URL Configuration** добавьте:
   - Site URL: `https://<ваш-логин>.github.io/upskills/`
   - Redirect URLs: `https://<ваш-логин>.github.io/upskills/auth/callback/` и `http://localhost:3000/auth/callback/`
5. Добавьте переменные окружения при сборке:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   ```

   Для GitHub Pages задайте их как **Repository variables** (`Settings → Secrets and variables → Actions → Variables`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` — и перезапустите workflow деплоя. Для локальной разработки положите их в `.env.local` (см. `.env.example`).
6. Откройте **Настройки → Синхронизация**, войдите через GitHub или по email. Гостевой прогресс на устройстве сольётся с облачным.

Как это работает: локальные изменения пишутся в IndexedDB с гибридной монотонной меткой времени; при синхронизации клиент забирает все строки пользователя, применяет более свежие записи и отправляет свои более новые. Конфликты решаются по последнему изменению элемента. История активности и mock-сессии хранятся как неизменяемые записи с уникальными ID. Бесплатный проект Supabase может засыпать при простое — приложение продолжит работать локально и синхронизируется, когда проект снова доступен.

## Деплой на GitHub Pages

1. Запушьте репозиторий на GitHub (публичный репозиторий обязателен для бесплатного Pages).
2. В **Settings → Pages → Build and deployment** выберите **Source: GitHub Actions**.
3. Каждый пуш в `main` запускает workflow **Deploy to GitHub Pages**: валидация контента → сборка → публикация `out/`.
4. `NEXT_PUBLIC_BASE_PATH` в workflow вычисляется из имени репозитория: для `upskills` это `/upskills`. Если подключите свой домен, замените значение в `.github/workflows/deploy.yml` на пустую строку.
5. Для синхронизации добавьте Repository variables из раздела выше (необязательно).

Pull requests и пуши в `main` также проходят **CI**: контент, типы, lint, тесты эталонов, сборка и Playwright. Для локального запуска E2E после production-сборки:

```bash
NEXT_PUBLIC_BASE_PATH=/upskills npm run build
npm run test:e2e
```

## Архитектура

```text
content/                  вопросы, задачи, паттерны, English, диагностика (JSON)
scripts/                  валидация/сборка контента, ассеты раннеров, postbuild (SW), preview
public/runner/            worker-скрипты и генерируемые ассеты раннеров
src/app/                  маршруты App Router (static export)
src/components/           UI, тренажёры, редактор, обёртки раннеров
src/lib/                  контент, SRS, IndexedDB, синхронизация, раннеры, темы, поиск
supabase/migrations/      RLS-схема синхронизации
tests/e2e/                Playwright-сценарии
docs/                     гайды по контенту и задачам, скриншоты
```

- **Статический экспорт.** Сайт собирается в `out/` и не требует собственного сервера. Все страницы вопросов и задач генерируются на этапе сборки, контент читается из файлов.
- **Контент как данные.** Вопросы и задачи лежат в JSON и проверяются Zod при каждом `content:validate` и сборке; `test:content` проверяет эталонные решения JS и SQL. Английские переводы хранятся в поле `en` и проверяются валидатором переводов; язык интерфейса — словари в `src/lib/i18n/dict/*`.
- **Прогресс.** `src/lib/db.ts` — таблицы Dexie для прогресса, закладок, заметок, задач, активности, mock-сессий, настроек, английского и диагностики. `src/lib/srs.ts` — алгоритм интервалов. `src/lib/sync.ts` — LWW-слияние с Supabase.
- **Раннеры.** `src/lib/code-runner.ts` компилирует JS/TS/JSX через esbuild-wasm и запускает код только в Worker или sandbox-iframe (без доступа к хранилищу и DOM приложения). SQL-запросы исполняет PGlite в Web Worker. Тяжёлые WASM-ассеты грузятся лениво и кешируются service worker'ом после первого использования.
- **PWA.** `scripts/sw.template.js` + `scripts/postbuild.ts`: precache оболочки, network-first для навигаций и RSC, stale-while-revalidate для данных, cache-first для статики и раннеров, отдельное сообщение `CACHE_TRACK` для скачивания трека. В dev-режиме service worker не регистрируется.
- **Безопасность.** Контент и эталонные решения — доверенные данные репозитория; пользовательский код исполняется изолированно, без same-origin. Supabase-доступ ограничен RLS; в клиенте только anon key. Секреты в репозиторий не коммитятся.

## Добавление контента

- Вопросы: [`docs/content-guide.md`](docs/content-guide.md). Файлы — `content/questions/<track>.json` или `content/questions/<track>/<section>.json`; ID с префиксом трека, обязательные источники, `verifiedAt`, подтема `section`, темы `topics` и английский блок `en`.
- Задачи: [`docs/tasks-guide.md`](docs/tasks-guide.md). Файлы — `content/tasks/*.json`. Для JS/React/DOM-задач обязательны тесты, проходящие на эталоне; для SQL — `seed` и `solution`.
- Английский: `content/english/vocabulary.json`, `phrases.json`, вопросы — `content/questions/english.json`.
- После изменений: `npm run content:validate && npm run test:content && npm run build`.

## Лицензии и благодарности

- Код — [MIT](LICENSE).
- Контент (тексты вопросов, ответов, задач, карточки) — [CC BY-SA 4.0](content/LICENSE.md).
- Спасибо авторам открытых проектов, на которых стоит upskills: Next.js, React, Tailwind CSS, CodeMirror, Dexie, Supabase, PGlite (PostgreSQL в WASM), esbuild, Lucide, unified/remark/rehype.
