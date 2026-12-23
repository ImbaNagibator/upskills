import { expect, test } from "@playwright/test";
import { appUrl, isMobileProject } from "./helpers";

test.describe("Личные отметки «Важное»", () => {
  test("вопрос: отметка сохраняется, фильтруется в каталоге и видна в прогрессе", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Сценарий проверяем на десктопе");
    await page.goto(appUrl("/questions/js-typeof-null/"), { waitUntil: "networkidle" });

    const mark = page.getByRole("button", { name: "Отметить важным" });
    await expect(mark).toHaveAttribute("aria-pressed", "false");
    await mark.click();
    await expect(page.getByRole("button", { name: "Убрать из важного" })).toHaveAttribute("aria-pressed", "true");

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: "Убрать из важного" })).toBeVisible();

    await page.goto(appUrl("/catalog/?track=javascript"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Важное", exact: true }).click();
    await expect(page.getByRole("button", { name: "Важное", exact: true })).toHaveAttribute("aria-pressed", "true");
    const resultLinks = page.locator('main a[href*="/questions/"]');
    await expect(resultLinks).toHaveCount(1);
    await expect(resultLinks.first()).toContainText("typeof null");

    await page.goto(appUrl("/progress/"), { waitUntil: "networkidle" });
    const section = page.locator("#important");
    await expect(section.getByRole("heading", { name: "Важное для себя" })).toBeVisible();
    await expect(section.locator('a[href*="/questions/js-typeof-null/"]')).toBeVisible();
    await expect(section.getByText("Вопросы, которые вы отметили как важные или трудные.")).toBeVisible();
  });

  test("задача и карточка English отмечаются важными и фильтруются", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Сценарий проверяем на десктопе");

    await page.goto(appUrl("/practice/js-compose/"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Отметить важным" }).click();
    await expect(page.getByRole("button", { name: "Убрать из важного" })).toBeVisible();

    await page.goto(appUrl("/practice/"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Важное", exact: true }).click();
    const taskCards = page.locator('main a[href*="/practice/"]');
    await expect(taskCards).toHaveCount(1);
    await expect(taskCards.first()).toContainText("Реализуйте compose");

    await page.goto(appUrl("/english/train/?deck=vocab"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Новые карточки/ }).click();
    await page.getByRole("button", { name: /Показать ответ/ }).waitFor({ timeout: 15_000 });
    await page.getByRole("button", { name: "Отметить важным" }).click();
    await expect(page.getByRole("button", { name: "Убрать из важного" })).toBeVisible();

    await page.getByRole("button", { name: /Выйти/ }).click();
    await expect(page.getByRole("button", { name: /Новые карточки/ })).toBeVisible();
    await page.getByRole("button", { name: /Только важное/ }).click();
    await expect(page.getByRole("button", { name: /Только важное/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/В выборке: 1\s+карточка/)).toBeVisible();
  });
});
