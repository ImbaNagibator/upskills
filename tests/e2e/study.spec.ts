import { expect, test } from "@playwright/test";
import { appUrl, completeDiagnostic, isMobileProject } from "./helpers";

test.describe("Учёба: главная, база, вопрос, повторение", () => {
  test("главная показывает дневной план, диагностику и треки", async ({ page }) => {
    await page.goto(appUrl("/"));
    await expect(page.getByRole("heading", { level: 1, name: "Сегодня" })).toBeVisible();
    await expect(page.getByText(/Стартовая диагностика: 39 вопросов/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Треки подготовки" })).toBeVisible();
    await expect(page.getByRole("link", { name: /JavaScript и event loop/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /English for IT/ }).first()).toBeVisible();
  });

  test("каталог ищет по запросу и фильтрует по треку", async ({ page }) => {
    await page.goto(appUrl("/catalog/?track=javascript"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "База вопросов" })).toBeVisible();
    const sectionChip = page.getByRole("button", { name: /Event loop и планирование/ });
    await expect(sectionChip).toBeVisible();
    await sectionChip.click();
    await expect(sectionChip).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator('main a[href*="/questions/"]').first()).toBeVisible();
    await page.getByRole("button", { name: "Все подтемы" }).click();
    const search = page.getByRole("searchbox", { name: /Поиск по базе вопросов/ });
    await search.fill("event loop");
    await expect(page.locator('a[href*="/questions/"]').first()).toBeVisible();
    const results = page.locator('main a[href*="/questions/"]');
    expect(await results.count()).toBeGreaterThan(0);
    for (const href of await results.evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""))) {
      expect(href).toContain("/questions/");
      expect(href.startsWith("/questions/") || href.includes("/upskills/questions/")).toBeTruthy();
    }
    await search.fill("несуществующий-запрос-xyz");
    await expect(page.getByRole("heading", { name: "Ничего не нашлось" })).toBeVisible();
    await page.getByRole("button", { name: /Сбросить/ }).first().click();
    await expect(page.getByRole("heading", { name: "Ничего не нашлось" })).toHaveCount(0);
  });

  test("страница вопроса: закладка, раскрытие ответа и оценка сохраняются", async ({ page }) => {
    await page.goto(appUrl("/questions/js-typeof-null/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("typeof null");

    const details = page.locator("details.reveal").first();
    await expect(details).not.toHaveAttribute("open", "");
    await details.locator(":scope > summary").click();
    await expect(details).toHaveAttribute("open", "");
    await expect(details.getByText("Коротко")).toBeVisible();

    const bookmark = page.getByRole("button", { name: /В избранное/ });
    await bookmark.click();
    await expect(page.getByRole("button", { name: /В избранном/ })).toBeVisible();

    await page.getByRole("button", { name: /^Знаю/ }).click();
    await expect(page.getByText(/Следующее повторение/)).toBeVisible();

    await page.reload();
    await expect(page.getByRole("button", { name: /В избранном/ })).toBeVisible();
    await expect(page.getByText("В процессе · серия 1")).toBeVisible();
  });

  test("вопрос с вариантами: выбор не проверяется до кнопки «Проверить ответ», есть «Не знаю»", async ({ page }) => {
    await page.goto(appUrl("/questions/js-nan-quiz/"), { waitUntil: "networkidle" });
    const article = page.locator("article").first();
    const options = article.locator("button[data-state]");
    await expect(options).toHaveCount(4);

    const check = article.getByRole("button", { name: /^Проверить ответ$/ });
    await expect(check).toBeDisabled();
    await expect(article.getByRole("button", { name: /^Не знаю$/ })).toBeEnabled();

    // Выбираем заведомо неверный вариант (B), но не проверяем его.
    await options.nth(1).click();
    await expect(options.nth(1)).toHaveAttribute("data-state", "selected");
    await expect(options.nth(0)).toHaveAttribute("data-state", "idle");
    await expect(check).toBeEnabled();
    await expect(article.getByText("Неверно. Правильный вариант — A.")).toHaveCount(0);
    await expect(article.getByText("Верно. Теперь проверьте, совпадает ли ваше объяснение с эталоном.")).toHaveCount(0);

    await check.click();
    await expect(article.getByText("Неверно. Правильный вариант — A.")).toBeVisible();
    await expect(options.nth(0)).toHaveAttribute("data-state", "answer");
    await expect(options.nth(1)).toHaveAttribute("data-state", "wrong");

    // Сброс и сценарий «Не знаю»: правильный ответ подсвечивается без выбора варианта.
    await article.getByRole("button", { name: /Пройти ещё раз/ }).click();
    await expect(check).toBeDisabled();
    await options.nth(2).click();
    await article.getByRole("button", { name: /^Не знаю$/ }).click();
    await expect(article.getByText(/Вы отметили/)).toBeVisible();
    await expect(options.nth(0)).toHaveAttribute("data-state", "answer");
    await expect(options.nth(2)).toHaveAttribute("data-state", "idle");
    await expect(article.getByText("Неверно. Правильный вариант — A.")).toHaveCount(0);
  });

  test("сессия повторения: активное припоминание и итоги", async ({ page }) => {
    await page.goto(appUrl("/review/?mode=new&limit=2"));
    const reveal = page.getByRole("button", { name: /Показать ответ/ });
    await reveal.waitFor({ timeout: 15_000 });
    await expect(page.getByText("1 / 2")).toBeVisible();

    await reveal.click();
    await expect(page.getByText("Коротко")).toBeVisible();
    await page.getByRole("button", { name: /^Знаю/ }).last().click();

    await expect(page.getByText("2 / 2")).toBeVisible();
    await page.getByRole("button", { name: /Показать ответ/ }).click();
    await page.getByRole("button", { name: /^Повторить/ }).last().click();

    await expect(page.getByText("Сессия завершена")).toBeVisible();
    await expect(page.getByText("Знаю", { exact: true }).last()).toBeVisible();
    await expect(page.getByText("Повторить", { exact: true }).last()).toBeVisible();
    await expect(page.getByText("Не знаю", { exact: true }).last()).toBeVisible();
  });

  test("стартовая диагностика: выбор грейда Junior, результат и карта пробелов", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Полный сценарий диагностики проверяем на десктопе");
    await page.goto(appUrl("/assessment/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Поймите, с чего начать" })).toBeVisible();
    await expect(page.getByText(/39 вопросов/).first()).toBeVisible();
    await expect(page.getByText("Какие грейды проверяем")).toBeVisible();
    const completed = await completeDiagnostic(page);
    expect(completed).toBe(13);
    await expect(page.getByRole("heading", { level: 2, name: "Результат по трекам" })).toBeVisible();
    await expect(page.getByText(/из 13 верно/)).toBeVisible();

    await page.goto(appUrl("/progress/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Прогресс" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Диагностика пробелов" })).toBeVisible();
    await expect(page.getByText(/из 13 верно/)).toBeVisible();
    await page.locator("#diagnostics").scrollIntoViewIfNeeded();
    await expect(page.locator("#diagnostics")).toBeVisible();
  });

  test("Темы: сквозная подборка, фильтр грейдов и запуск тренировки", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Сценарий проверяем на десктопе");
    await page.goto(appUrl("/topics/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Темы" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Грейды вопросов" }).first()).toBeVisible();
    const topicLink = page.getByRole("link", { name: /Event Loop и асинхронность/ }).first();
    await expect(topicLink).toBeVisible();
    await topicLink.click();

    await expect(page.getByRole("heading", { level: 1, name: "Event Loop и асинхронность" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Тренировать тему/ }).first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Готовые наборы грейдов" })).toBeVisible();
    const trainLink = page.getByRole("link", { name: /Тренировать тему/ }).first();
    const href = await trainLink.getAttribute("href");
    expect(href).toContain("/review/?topic=async-event-loop");
    expect(href).toContain("levels=");
    await trainLink.click();

    await expect(page.getByRole("heading", { name: "Выберите фокус сессии" })).toBeVisible();
    await expect(page.getByText(/Тема: Event Loop и асинхронность/)).toBeVisible();
    const selectedValues = await page.locator("select").evaluateAll((selects) =>
      selects.map((select) => (select as HTMLSelectElement).value),
    );
    expect(selectedValues).toContain("async-event-loop");
  });
});
