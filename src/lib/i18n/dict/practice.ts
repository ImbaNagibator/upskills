/** Строки практики, паттернов, настроек и аккаунта. */
export const practice: Record<string, string> = {
  // ——— Практика: каталог задач ————————————————————————————————————————
  "Задачи для собеседования": "Interview tasks",
  "Короткие задачи, которые просят на технических интервью: написать утилиту, разобраться с асинхронностью, собрать компонент или запрос. JS, React и SQL проверяются автоматически, HTML и Node — по чек-листу.":
    "Short tasks you get asked in technical interviews: write a utility, handle async logic, build a component or a query. JS, React and SQL are checked automatically; HTML and Node — against a checklist.",
  "задач решено": "tasks solved",
  "Поиск задач: debounce, EventEmitter, SQL JOIN, модальное окно…":
    "Search tasks: debounce, EventEmitter, SQL JOIN, modal dialog…",
  "Поиск по задачам": "Search tasks",
  "Очистить поиск": "Clear search",
  "Все": "All",
  "Важное": "Important",
  "К решению": "To solve",
  "Решённые": "Solved",
  "Задачи ещё добавляются": "Tasks are still being added",
  "Ничего не нашлось": "Nothing found",
  "Сборка пока без практических задач.": "This build has no practice tasks yet.",
  "Попробуйте изменить запрос или сбросить фильтры.": "Try changing your query or resetting the filters.",
  "≈ {minutes} мин": "≈ {minutes} min",
  "Решено": "Solved",
  "Повторить": "Review again",
  "Продолжить": "Continue",
  "Решать": "Solve",
  "Самопроверка": "Self-check",

  // ——— Паттерны ————————————————————————————————————————————————————————
  "Справочник": "Reference",
  "Не список терминов для заучивания, а карточки «задача → решение → когда применять → когда не стоит». GoF-паттерны и прикладные архитектурные приёмы для frontend и backend.":
    "Not a list of terms to memorize, but cards: “problem → solution → when to use → when not to”. GoF patterns and practical architecture techniques for frontend and backend.",
  "Справочник паттернов ещё наполняется.": "The pattern reference is still being filled in.",
  "Найти паттерн: Strategy, декоратор, circuit breaker, когда не нужен singleton…":
    "Find a pattern: Strategy, decorator, circuit breaker, when you don't need a singleton…",
  "Поиск по паттернам": "Search patterns",
  "Порождающие": "Creational",
  "Структурные": "Structural",
  "Поведенческие": "Behavioral",
  "Архитектурные": "Architectural",
  "Только важные": "Important only",
  "Нажмите на карточку, чтобы раскрыть разбор и код":
    "Click a card to expand the explanation and code",
  "Попробуйте другое название или сбросьте категорию.": "Try another name or reset the category.",
  "Проблема": "Problem",
  "Трудно даётся или хотите вернуться? Отметьте паттерн как важный — его можно отфильтровать.":
    "Hard to grasp or want to revisit? Mark the pattern as important to filter by it.",
  "Когда применять": "When to use",
  "Когда не стоит": "When not to use",
  "Пример": "Example",
  "Связанные:": "Related:",

  // ——— Настройки: цели, оформление, данные, офлайн ——————————————————————
  "Конфигурация": "Configuration",
  "Учебный ритм, оформление, синхронизация между телефоном и ноутбуком, резервные копии и офлайн-доступ.":
    "Study rhythm, appearance, sync between phone and laptop, backups, and offline access.",
  "Учёба": "Study",
  "Практическая задача": "Practical task",
  "Цель и грейды": "Goals and grades",
  "Повторений в день": "Reviews per day",
  "Сколько карточек из очереди брать за сессию":
    "How many cards from the queue to take per session",
  "Новых вопросов в день": "New questions per day",
  "Чтобы не перегружаться новыми темами": "So new topics don't overwhelm you",
  "Какие грейды учить": "Which grades to study",
  "Влияет на дневной план и подбор вопросов на главной. Например, «Начинаю с нуля» оставит только Junior, «Джуниор → мидл» — Junior и Middle. Любую комбинацию можно собрать вручную.":
    "Affects your daily plan and question selection on the home page. For example, “Starting from scratch” keeps only Junior; “Junior → Middle” keeps Junior and Middle. You can combine any grades manually.",
  "Цель — ориентир, а не дедлайн. Лучше 15 минут каждый день, чем три часа раз в неделю.":
    "A goal is a guide, not a deadline. Better 15 minutes every day than three hours once a week.",
  "Интерфейс": "Interface",
  "Оформление": "Appearance",
  "«Система» следует настройке телефона или ноутбука и автоматически переключает светлую и тёмную темы. Выбор хранится локально на устройстве.":
    "“System” follows your phone or laptop setting and switches between light and dark themes automatically. Your choice is stored locally on the device.",
  "upskills — PWA: приложение можно добавить на домашний экран телефона. В Safari: «Поделиться → На экран Домой», в Chrome: меню → «Установить приложение».":
    "upskills is a PWA: you can add the app to your phone's home screen. In Safari: “Share → Add to Home Screen”; in Chrome: menu → “Install app”.",
  "Данные": "Data",
  "Резервные копии и сброс": "Backups and reset",
  "Прогресс, заметки, черновики кода, английский и диагностика хранятся в браузере. Экспорт в JSON пригодится для переноса без облака или дополнительной страховки.":
    "Progress, notes, code drafts, English, and diagnostics are stored in your browser. JSON export is handy for moving without the cloud or as an extra backup.",
  "Экспортировать JSON": "Export JSON",
  "Импортировать JSON": "Import JSON",
  "Сбросить локальные данные": "Reset local data",
  "Импорт мягкий: для каждой записи побеждает более свежая версия. Сброс очищает только это устройство — если включена синхронизация, облачные данные вернутся при следующем входе.":
    "Import is non-destructive: for each record, the newer version wins. Reset clears only this device — if sync is enabled, cloud data will return on the next sign-in.",
  "Офлайн": "Offline",
  "Скачать треки на устройство": "Download tracks to this device",
  "Страницы трека кешируются в service worker и открываются без сети. Приложение и так работает офлайн после первого визита; загрузка трека полезна перед поездкой или в метро.":
    "Track pages are cached by the service worker and open without a network. The app already works offline after your first visit; downloading a track is useful before a trip or on the subway.",
  "Сейчас service worker не активен (dev-режим или первый визит). Загрузка треков станет доступна в опубликованной версии после первого открытия.":
    "The service worker is not active right now (dev mode or first visit). Track downloads will be available in the published version after the first visit.",
  "Скачано · {count} {pages}": "Downloaded · {count} {pages}",
  "{count} вопросов": "{count} questions",
  "Обновить": "Update",
  "Скачать": "Download",
  "Уменьшить: {label}": "Decrease: {label}",
  "Увеличить: {label}": "Increase: {label}",
  "Резервная копия сохранена в файл.": "Backup saved to a file.",
  "Не удалось экспортировать данные": "Failed to export data",
  "Импорт завершён. В хранилище {count} {records}; более свежие локальные данные сохранены.":
    "Import complete. {count} {records} stored; newer local data was kept.",
  "Не удалось импортировать файл": "Failed to import the file",
  "Сбросить весь локальный прогресс, заметки и черновики на этом устройстве? Действие необратимо.":
    "Reset all local progress, notes, and drafts on this device? This action is irreversible.",
  "Не удалось сбросить данные": "Failed to reset data",
  "Трек сохранён для офлайна: {count} {pages}.": "Track saved for offline use: {count} {pages}.",
  "Не удалось скачать трек": "Failed to download the track",

  // ——— Синхронизация ————————————————————————————————————————————————————
  "Не настроена": "Not configured",
  "Вход не выполнен": "Signed out",
  "Готово к синхронизации": "Ready to sync",
  "Синхронизация…": "Syncing…",
  "Синхронизировано": "Synced",
  "Ошибка синхронизации": "Sync error",
  "Не удалось начать вход через GitHub": "Could not start GitHub sign-in",
  "Устройства": "Devices",
  "Синхронизация": "Sync",
  "В этой сборке облачная синхронизация не подключена — всё работает локально на устройстве, а перенести прогресс можно через экспорт и импорт JSON. Чтобы включить Supabase, задайте":
    "Cloud sync is not connected in this build — everything works locally on the device, and you can transfer progress via JSON export and import. To enable Supabase, set",
  "и": "and",
  "при сборке и примените миграцию из": "at build time and apply the migration from",
  "Вы вошли как {name}": "Signed in as {name}",
  "Последняя синхронизация: {date}": "Last sync: {date}",
  "Последняя синхронизация: ещё не было": "Last sync: never",
  "Синхронизируем…": "Syncing…",
  "Синхронизировать": "Sync now",
  "Выйти из аккаунта и очистить данные на этом устройстве? Облачный прогресс сохранится — при следующем входе он вернётся.":
    "Sign out and clear data on this device? Cloud progress is kept and will come back on the next sign-in.",
  "Выйти": "Sign out",
  "Слияние идёт по последнему изменению каждого элемента. Прогресс, заметки, черновики, English, mock-сессии и диагностика синхронизируются автоматически после изменений, при возврате во вкладку и раз в две минуты.":
    "Merge uses the latest change for each item. Progress, notes, drafts, English, mock sessions, and diagnostics sync automatically after changes, when you return to the tab, and every two minutes.",
  "Войдите, чтобы прогресс с телефона и ноутбука был общим. Гостевой прогресс на этом устройстве сохранится и сольётся с облачным после входа.":
    "Sign in to share progress between your phone and laptop. Guest progress on this device is kept and merged with the cloud after sign-in.",
  "Войти через GitHub": "Sign in with GitHub",
  "Потребуется подтвердить доступ на GitHub. Пароль от GitHub приложению не передаётся.":
    "You'll need to confirm access on GitHub. Your GitHub password is never shared with the app.",
  "Или войти по email": "Or sign in with email",
  "Получить ссылку": "Get link",
  "Пришлём одноразовую ссылку для входа. В Supabase должен быть включён Email-провайдер.":
    "We'll send a one-time sign-in link. The Email provider must be enabled in Supabase.",
  "Аккаунт": "Account",

  // ——— Рабочее место задачи ————————————————————————————————————————————
  "Загружаем редактор…": "Loading editor…",
  "Не удалось собрать превью": "Failed to build preview",
  "Не удалось выполнить проверку": "Failed to run the check",
  "Вернуть стартовый код? Текущее решение в редакторе будет заменено.":
    "Restore starter code? Your current solution in the editor will be replaced.",
  "В процессе": "In progress",
  "Не начато": "Not started",
  "попыток {count}": "{count} attempts",
  "Подсказки": "Hints",
  "Показать первую": "Show first hint",
  "Ещё подсказка ({current}/{total})": "Next hint ({current}/{total})",
  "Чек-лист для самопроверки": "Self-check checklist",
  "Задача отмечена решённой": "Task marked as solved",
  "Отметить решённой": "Mark as solved",
  "Отметьте все пункты чек-листа, чтобы завершить задачу.":
    "Check every checklist item to complete the task.",
  "После своей попытки": "After your attempt",
  "Эталонное решение": "Reference solution",
  "Показать эталонное решение": "Show reference solution",
  "Решение": "Solution",
  "PostgreSQL в браузере": "PostgreSQL in the browser",
  "JS · запуск в изолированном worker": "JS · runs in an isolated worker",
  "Сохраняем…": "Saving…",
  "Черновик сохранён": "Draft saved",
  "Сбросить код": "Reset code",
  "Сбросить": "Reset",
  "К превью": "Jump to preview",
  "Превью": "Preview",
  "Выполняем…": "Running…",
  "Проверяем…": "Checking…",
  "Выполнить запрос": "Run query",
  "Запустить тесты": "Run tests",
  "Редактор решения": "Solution editor",
  "Ctrl/⌘ + Enter — выполнить. Первый запуск загружает PostgreSQL WASM (несколько секунд).":
    "Ctrl/⌘ + Enter — run. The first run loads PostgreSQL WASM (a few seconds).",
  "Ctrl/⌘ + Enter — запустить тесты": "Ctrl/⌘ + Enter — run tests",
  "Пишите решение и сверяйтесь с чек-листом и эталоном":
    "Write your solution and check it against the checklist and reference",
  "Черновик хранится в этом браузере": "Draft is stored in this browser",
  "обновляем…": "updating…",
  "Превью результата": "Result preview",
  "Результат выполнения": "Run results",
  "Тесты": "Tests",
  "обновляем превью…": "updating preview…",
  "Превью компонента": "Component preview",
  "Задача без автопроверки": "Task without auto-checking",
  "Напишите решение в редакторе, сверьтесь с чек-листом и откройте эталон слева. Когда будете довольны результатом, отметьте задачу решённой — она попадёт в прогресс и серию активности.":
    "Write your solution in the editor, check it against the checklist, and open the reference solution on the left. When you're happy with the result, mark the task as solved — it will count toward your progress and activity streak.",
  "Собираем превью…": "Building preview…",
  "Выполняем тесты…": "Running tests…",
  "Первый запуск может занять пару секунд: загружается компилятор. Код выполняется изолированно и не имеет доступа к странице.":
    "The first run may take a couple of seconds while the compiler loads. Code runs in isolation and has no access to the page.",
  "Тесты ещё не запускались": "Tests haven't been run yet",
  "Нажмите «Запустить тесты» или Ctrl/⌘ + Enter. Результаты появятся здесь, а исходный код — во вкладке «Превью».":
    "Click “Run tests” or press Ctrl/⌘ + Enter. Results will appear here, and the rendered code in the “Preview” tab.",
  "Для этой задачи тесты не заданы.": "No tests are defined for this task.",
  "Все тесты прошли — отличная работа.": "All tests passed — great job.",
  "Есть над чем поработать.": "Some work left to do.",
  "Пройдено {passed} из {total} · {seconds} с": "Passed {passed} of {total} · {seconds} s",
  "Проверьте синтаксис и условие задачи.": "Check the syntax and the task statement.",
  "{ms} мс": "{ms} ms",
  "Вывод console ({count})": "Console output ({count})",
  "Выполняем запрос в PostgreSQL…": "Running query in PostgreSQL…",
  "При первом запуске загружается настоящий PostgreSQL, скомпилированный в WebAssembly. Это может занять несколько секунд; дальше запросы идут быстрее.":
    "The first run loads a real PostgreSQL compiled to WebAssembly. This may take a few seconds; later queries are faster.",
  "Запрос ещё не выполнялся": "Query hasn't been run yet",
  "Напишите SQL-запрос и нажмите «Выполнить запрос». Он выполнится на настоящем PostgreSQL в вашем браузере, а результат сравним с эталонным.":
    "Write a SQL query and click “Run query”. It runs on a real PostgreSQL in your browser, and the result is compared with the reference.",
  "PostgreSQL вернул ошибку": "PostgreSQL returned an error",
  "Проверьте синтаксис запроса.": "Check the query syntax.",
  "Запрос вернул ожидаемый результат.": "The query returned the expected result.",
  "Результат пока не совпадает с эталонным.": "The result doesn't match the reference yet.",
  "{count} строк, порядок и значения совпали · {seconds} с":
    "{count} rows; order and values match · {seconds} s",
  "{count} строк, состав и значения совпали · {seconds} с":
    "{count} rows; composition and values match · {seconds} s",
  "Ваш запрос вернул {count} строк, ожидается {expected}. Сравните колонки, значения и порядок строк.":
    "Your query returned {count} rows; expected {expected}. Compare columns, values, and row order.",
  "Ваш запрос вернул {count} строк, ожидается {expected}. Сравните колонки, значения и состав строк.":
    "Your query returned {count} rows; expected {expected}. Compare columns, values, and row set.",
  "Результат вашего запроса": "Your query result",
  "(показаны первые 200 строк)": "(first 200 rows shown)",
  "Запрос не вернул строк.": "The query returned no rows.",
  "DOM и браузер": "DOM and browser",

  // ——— Редактор кода ————————————————————————————————————————————————————
  "Редактор кода": "Code editor",

  // ——— Сообщения раннера кода ——————————————————————————————————————————
  "(строка {line}, колонка {column})": "(line {line}, column {column})",
  "Не удалось скомпилировать код": "Failed to compile code",
  "Ошибка компиляции: {message}": "Compilation error: {message}",
  "Превышено время выполнения ({seconds} с). Проверьте бесконечные циклы и незавершённые промисы.":
    "Execution timed out ({seconds} s). Check for infinite loops and unresolved promises.",
  "Ошибка worker: {message}": "Worker error: {message}",
  "неизвестная ошибка": "unknown error",
  "Ошибка выполнения:": "Runtime error:",
  "Определите компонент <code>App</code> — здесь появится живое превью.":
    "Define an <code>App</code> component — a live preview will appear here.",
  "НЕ ": "NOT ",
  "ожидалось {expected}, получено {actual}": "expected {expected}, received {actual}",
  "ожидалось глубокое равенство с {expected}, получено {actual}":
    "expected deep equality with {expected}, received {actual}",
  "ожидалось truthy-значение, получено {actual}": "expected a truthy value, received {actual}",
  "ожидалось falsy-значение, получено {actual}": "expected a falsy value, received {actual}",
  "ожидалось null, получено {actual}": "expected null, received {actual}",
  "ожидалось undefined, получено {actual}": "expected undefined, received {actual}",
  "ожидалось определённое значение, получено undefined":
    "expected a defined value, received undefined",
  "ожидалась длина {length}, получено {actual}": "expected length {length}, received {actual}",
  "ожидалось, что {actual} содержит {expected}": "expected {actual} to contain {expected}",
  "ожидалось совпадение {actual} с {expected}": "expected {actual} to match {expected}",
  "expect(fn).toThrow() требует функцию": "expect(fn).toThrow() requires a function",
  "ожидалось, что функция выбросит ошибку": "expected the function to throw",
  "ожидалось сообщение с {expected}, получено {actual}":
    "expected a message containing {expected}, received {actual}",
  "ожидалось сообщение по {expected}, получено {actual}":
    "expected a message matching {expected}, received {actual}",
  "ожидалось значение больше {expected}, получено {actual}":
    "expected a value greater than {expected}, received {actual}",
  "ожидалось значение меньше {expected}, получено {actual}":
    "expected a value less than {expected}, received {actual}",
  "ожидалось {expected} ± {delta}, получено {actual}":
    "expected {expected} ± {delta}, received {actual}",
  "click: элемент не найден": "click: element not found",
  "type: поле ввода не найдено": "type: input field not found",
  "fireEvent: элемент не найден": "fireEvent: element not found",
  "mount доступен только в React-задачах": "mount is only available in React tasks",
  'test("{name}") требует функцию': 'test("{name}") requires a function',
  "Загрузка решения": "Loading solution",
  "Проверка тестов": "Checking tests",
  "В задаче не зарегистрировано ни одного теста": "No tests are registered in this task",
  "Тест не завершился за {timeout} мс": "Test did not finish within {timeout} ms",
  "Выполнение тестов": "Running tests",
  "Ошибка компиляции решения: {message}": "Solution compilation error: {message}",
  "Ошибка в тестах: {message}": "Test compilation error: {message}",
  "Превышено время выполнения ({seconds} с). Возможно, в коде бесконечный цикл или незавершённый промис.":
    "Execution timed out ({seconds} s). There may be an infinite loop or an unresolved promise in your code.",
  "Web Worker недоступен в этом браузере": "Web Worker is not available in this browser",
  "Ошибка SQL-движка: {message}": "SQL engine error: {message}",
  "не удалось загрузить PostgreSQL WASM": "failed to load PostgreSQL WASM",
  "Запрос выполнялся слишком долго и был остановлен. Проверьте рекурсию и декартовы произведения.":
    "The query ran for too long and was stopped. Check for recursion and Cartesian products.",
  "SQL-движок остановлен": "SQL engine stopped",
};
