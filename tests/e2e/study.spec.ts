import { expect, test } from "@playwright/test";
import { appUrl, completeDiagnostic, isMobileProject } from "./helpers";

test.describe("Учёба: главная, база, вопрос, повторение", () => {
  test("главная показывает дневной план, диагностику и треки", async ({ page }) => {
    await page.goto(appUrl("/"));
    await expect(page.getByRole("heading", { level: 1, name: "Сегодня" })).toBeVisible();
    await expect(page.getByText(/Стартовая диагностика: 26 вопросов/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Треки подготовки" })).toBeVisible();
    await expect(page.getByRole("link", { name: /JavaScript и event loop/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /English for IT/ }).first()).toBeVisible();
  });

  test("каталог ищет по запросу и фильтрует по треку", async ({ page }) => {
    await page.goto(appUrl("/catalog/?track=javascript"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "База вопросов" })).toBeVisible();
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

  test("стартовая диагностика: 26 вопросов, результат и карта пробелов", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Полный сценарий диагностики проверяем на десктопе");
    await page.goto(appUrl("/assessment/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Поймите, с чего начать" })).toBeVisible();
    await expect(page.getByText("26 вопросов").first()).toBeVisible();
    await completeDiagnostic(page);
    await expect(page.getByRole("heading", { level: 2, name: "Результат по трекам" })).toBeVisible();

    await page.goto(appUrl("/progress/"));
    await expect(page.getByRole("heading", { level: 1, name: "Прогресс" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Диагностика пробелов" })).toBeVisible();
    await expect(page.getByText(/из 26 верно/)).toBeVisible();
    await page.locator("#diagnostics").scrollIntoViewIfNeeded();
    await expect(page.locator("#diagnostics")).toBeVisible();
  });
});
