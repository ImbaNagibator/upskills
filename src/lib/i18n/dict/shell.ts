/** Строки оболочки и общих компонентов. */
export const shell: Record<string, string> = {
  // account-badge
  "Синхронизация не настроена": "Sync is not configured",
  "Вход не выполнен": "Not signed in",
  "Ожидает синхронизации": "Waiting to sync",
  "Синхронизация…": "Syncing…",
  "Синхронизировано": "Synced",
  "Ошибка синхронизации": "Sync error",
  "Войти в аккаунт": "Sign in",
  "синхронизация устройств": "device sync",
  "{account} — {status}. Открыть настройки синхронизации":
    "{account} — {status}. Open sync settings",
  "Вы вошли как {name}. {status}. Открыть настройки синхронизации":
    "Signed in as {name}. {status}. Open sync settings",

  // sync-provider
  "Не удалось синхронизировать данные": "Could not sync data",
  "Supabase не настроен": "Supabase is not configured",
  "Отправили ссылку для входа. Проверьте почту и откройте её на этом устройстве.":
    "We've sent a sign-in link. Check your email and open it on this device.",

  // question-actions
  "Убрать из избранного": "Remove bookmark",
  "Добавить в избранное": "Add bookmark",
  "В избранном": "Bookmarked",
  "В избранное": "Bookmark",
  "Не знаю": "I don't know",
  "Вернём через 10 минут": "We'll bring it back in 10 minutes",
  "Повторить": "Again",
  "Сократим интервал": "Shorten the interval",
  "Знаю": "I know it",
  "Увеличим интервал": "Lengthen the interval",
  "Проверьте себя": "Test yourself",
  "Насколько уверенно вы ответили?": "How confident are you in your answer?",
  "Освоено": "Mastered",
  "В процессе": "In progress",
  "серия {count}": "streak {count}",
  "Пора повторить сейчас": "Time to review now",
  "Следующее повторение — {when}": "Next review — {when}",
  "Сохраняем…": "Saving…",
  "интервал {interval}": "interval {interval}",
  "Отметьте честно: алгоритм сам подберёт следующий интервал повторения.":
    "Be honest: the algorithm will pick the next review interval for you.",
  "Личная заметка": "Personal note",
  "сохранена": "saved",
  "пока пусто": "empty",
  "Своими словами, пример из проекта, что запомнить…":
    "In your own words, a project example, what to remember…",
  "Сохранить заметку": "Save note",
  "Сохранено": "Saved",
  "Заметки синхронизируются вместе с прогрессом":
    "Notes are synced along with your progress",

  // important-button
  "Убрать из важного": "Remove from important",
  "Отметить важным": "Mark as important",
  "Отметить как важное или трудное для себя":
    "Mark as important or challenging for you",
  "Важное": "Important",

  // grade-filter
  "Грейды вопросов": "Question levels",
  "Грейд:": "Level:",
  "Готовые наборы грейдов": "Grade presets",
  "Начинаю с нуля": "Starting from scratch",
  "Только Junior": "Junior only",
  "Джуниор → мидл": "Junior → Middle",
  "Junior + Middle": "Junior + Middle",
  "Уровень Middle": "Middle level",
  "Только Middle": "Middle only",
  "Мидл → сеньор": "Middle → Senior",
  "Middle + Senior": "Middle + Senior",
  "Уровень Senior": "Senior level",
  "Только Senior": "Senior only",
  "Все уровни": "All levels",
  "Junior + Middle + Senior": "Junior + Middle + Senior",

  // pwa-manager
  "Доступна новая версия upskills": "A new version of upskills is available",
  "Обновить": "Update",
  "Скрыть уведомление": "Dismiss notification",

  // pwa-client
  "Офлайн-загрузка доступна в опубликованной версии или production-сборке после первого открытия.":
    "Offline downloads are available in the published version or a production build after the first visit.",
  "Service worker ещё не активирован. Обновите страницу и попробуйте снова.":
    "The service worker isn't active yet. Reload the page and try again.",
  "Сервис-воркер не ответил вовремя. Попробуйте ещё раз.":
    "The service worker didn't respond in time. Please try again.",
  "Пустой ответ от service worker": "Empty response from the service worker",

  // auth callback
  "Завершаем вход…": "Finishing sign-in…",
  "Синхронизация не настроена в этой сборке.": "Sync is not configured in this build.",
  "Не удалось войти: {error}": "Sign-in failed: {error}",
  "Не удалось завершить вход": "Could not complete sign-in",
  "Ссылка для входа не сработала или устарела. Вернитесь в настройки и запросите новую.":
    "The sign-in link didn't work or has expired. Go back to Settings and request a new one.",
  "Вход в upskills": "Sign in to upskills",
  "На главную": "Go home",
  "В настройки": "Settings",

  // not-found
  "Такой страницы нет": "Page not found",
  "Возможно, ссылка устарела или в адресе опечатка. Попробуйте вернуться на главную или открыть базу вопросов.":
    "The link may be outdated or the address has a typo. Try going back home or opening the question bank.",

  // offline
  "Нет сети": "Offline",
  "Офлайн": "Offline",
  "Нет подключения к сети": "No internet connection",
  "Эта страница ещё не сохранена на устройстве. Уже открытые вопросы, изученные карточки и скачанные треки доступны без интернета. Когда сеть появится, всё синхронизируется автоматически.":
    "This page isn't saved on your device yet. Questions you've already opened, reviewed cards, and downloaded tracks are available offline. Once you're back online, everything will sync automatically.",

  // more
  "Навигация": "Navigation",
  "Диагностика, mock-интервью, английский, паттерны и настройки — всё, что не поместилось в нижнюю панель.":
    "Diagnostic, mock interviews, English, patterns, and settings — everything that didn't fit in the bottom bar.",
  "Стартовая диагностика": "Initial diagnostic",
  "39 вопросов по всем трекам и English с выбором грейдов Junior / Middle / Senior. Покажет сильные стороны и пробелы, с которых стоит начать.":
    "39 questions across all tracks and English, with Junior / Middle / Senior levels to choose from. Shows your strengths and the gaps worth starting with.",
  "Случайные вопросы с таймером и самооценкой. Проверьте себя в условиях, близких к реальному интервью.":
    "Random questions with a timer and self-assessment. Test yourself under conditions close to a real interview.",
  "IT-лексика и фразы для собеседований, дейликов и code review. Карточки с озвучкой и повторением.":
    "IT vocabulary and phrases for interviews, standups, and code reviews. Flashcards with audio and spaced repetition.",
  "Сквозные подборки по грейдам: Event Loop и асинхронность, React и Next.js, CI/CD, SQL, безопасность, архитектура.":
    "Cross-cutting collections by level: Event Loop and async, React and Next.js, CI/CD, SQL, security, architecture.",
  "GoF и прикладные паттерны: задача, решение, когда применять и когда не стоит.":
    "GoF and practical patterns: the problem, the solution, and when to use them — or not.",
  "Освоение треков, календарь активности, слабые места и результаты диагностики.":
    "Track mastery, activity calendar, weak spots, and diagnostic results.",
  "Дневная цель, тема оформления, синхронизация между устройствами, экспорт и офлайн-доступ.":
    "Daily goal, color theme, sync across devices, export, and offline access.",
};
