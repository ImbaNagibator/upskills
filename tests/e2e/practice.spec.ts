import { expect, test, type Page } from "@playwright/test";
import { appUrl, findTask, isMobileProject, replaceEditorContent } from "./helpers";

async function solveAutoTask(
  page: Page,
  slug: string,
  runButton: RegExp,
  successText: string,
): Promise<void> {
  const task = findTask(slug);
  await page.goto(appUrl(`/practice/${slug}/`), { waitUntil: "networkidle" });
  await replaceEditorContent(page, task.solution);
  if (task.kind === "browser" || task.kind === "react") {
    await page.waitForTimeout(900);
  }
  await page.getByRole("button", { name: runButton }).click();
  await expect(page.getByText(successText)).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/Решено/).first()).toBeVisible();
}

test.describe("Практика: редактор, тесты и превью", () => {
  test("JS-задача: стартер падает, эталон проходит тесты", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Редактор и запуск проверяем на десктопе");
    const task = findTask("js-compose");
    await page.goto(appUrl("/practice/js-compose/"), { waitUntil: "networkidle" });
    await page.locator(".cm-content").first().waitFor({ state: "visible" });
    await expect(page.getByText("Тесты ещё не запускались")).toBeVisible();

    await page.getByRole("button", { name: /Запустить тесты/ }).click();
    await expect(page.getByText("Есть над чем поработать.")).toBeVisible({ timeout: 30_000 });

    await replaceEditorContent(page, task.solution);
    await page.getByRole("button", { name: /Запустить тесты/ }).click();
    await expect(page.getByText("Все тесты прошли — отличная работа.")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/Пройдено \d+ из \d+/)).toBeVisible();
    await expect(page.getByText(/Решено/).first()).toBeVisible();
  });

  test("DOM-задача выполняется в sandbox-iframe", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Редактор и запуск проверяем на десктопе");
    await solveAutoTask(page, "dom-event-delegation", /Запустить тесты/, "Все тесты прошли");
  });

  test("React-задача компилирует JSX, показывает превью и проходит тесты", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Редактор и запуск проверяем на десктопе");
    await solveAutoTask(page, "react-search-filter", /Запустить тесты/, "Все тесты прошли");
    await page.getByRole("tab", { name: /Превью/ }).click();
    const frame = page.frameLocator('iframe[title="Превью компонента"]');
    await frame.locator("body").waitFor({ state: "visible" });
    await expect(frame.locator("body")).toContainText(/Москва/);
  });

  test("SQL-задача выполняется в PostgreSQL WASM и сравнивается с эталоном", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Тяжёлый WASM-раннер проверяем на десктопе");
    await solveAutoTask(page, "sql-second-highest-salary", /Выполнить запрос/, "Запрос вернул ожидаемый результат");
    await expect(page.getByText(/состав и значения совпали/)).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("HTML/Tailwind-задача показывает живое превью и чек-лист", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Превью проверяем на десктопе");
    await page.goto(appUrl("/practice/html-pricing-card/"), { waitUntil: "networkidle" });
    await expect(page.getByText("Чек-лист для самопроверки")).toBeVisible();
    const frame = page.frameLocator('iframe[title="Превью результата"]');
    await frame.locator("body").waitFor({ state: "visible" });
    await expect(frame.locator("body")).toContainText(/тариф/i);
    const checklist = page.locator("section").filter({ hasText: "Чек-лист для самопроверки" }).locator('input[type="checkbox"]');
    expect(await checklist.count()).toBeGreaterThanOrEqual(3);
  });

  test("задача с самопроверкой завершается только после чек-листа", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Сценарий проверяем на десктопе");
    await page.goto(appUrl("/practice/node-stream-line-transform/"), { waitUntil: "networkidle" });
    await page.locator(".cm-content").first().waitFor({ state: "visible" });
    const section = page.locator("section").filter({ hasText: "Чек-лист для самопроверки" });
    const finish = section.getByRole("button", { name: /Отметить решённой/ });
    await expect(finish).toBeDisabled();
    const boxes = section.locator('input[type="checkbox"]');
    const count = await boxes.count();
    for (let index = 0; index < count; index += 1) await boxes.nth(index).check();
    await expect(finish).toBeEnabled();
    await finish.click();
    await expect(section.getByRole("button", { name: /Задача отмечена решённой/ })).toBeVisible();
  });
});
