import { expect, test } from "@playwright/test";
import { appUrl, isMobileProject } from "./helpers";

test.describe("English for IT и mock-интервью", () => {
  test("English for IT: карточки с переводом, оценка и прогресс на хабе", async ({ page }) => {
    await page.goto(appUrl("/english/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Английский для разработчика" })).toBeVisible();
    await expect(page.getByText("Слов в базе")).toBeVisible();
    await expect(page.locator("section").first().getByText("120", { exact: true })).toBeVisible();

    await page.getByRole("link", { name: /Тренировать слова/ }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Тренировка английского" })).toBeVisible();
    await page.getByRole("button", { name: /Новые карточки/ }).click();

    const reveal = page.getByRole("button", { name: /Показать ответ/ });
    await reveal.waitFor({ timeout: 15_000 });
    await expect(page.getByText("1 / 10")).toBeVisible();
    await reveal.click();
    await expect(page.getByText("Перевод", { exact: true })).toBeVisible();
    await expect(page.getByText("Пример", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /^Знаю/ }).last().click();

    await expect(page.getByText("2 / 10")).toBeVisible();
    await page.goto(appUrl("/english/"), { waitUntil: "networkidle" });
    await expect(page.getByText(/начато 1 · освоено 0/).first()).toBeVisible();
  });

  test("mock-интервью: выбор количества, таймер, оценка и итоговый экран", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Длинный сценарий проверяем на десктопе");
    await page.goto(appUrl("/mock/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Mock-интервью" })).toBeVisible();
    const countButton = page.getByRole("button", { name: "10", exact: true });
    await countButton.click();
    await expect(countButton).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: /Начать mock-интервью/ }).click();

    const reveal = page.getByRole("button", { name: /Показать эталон/ });
    await reveal.waitFor({ timeout: 15_000 });
    await expect(page.getByText("1 / 10")).toBeVisible();

    for (let index = 0; index < 10; index += 1) {
      await page.getByRole("button", { name: /Показать эталон/ }).click();
      await expect(page.getByRole("button", { name: /Ответил верно/ })).toBeVisible();
      await page.getByRole("button", { name: /Ответил верно/ }).click();
      if (index < 9) {
        await expect(page.getByText(`${index + 2} / 10`)).toBeVisible();
      }
    }

    await expect(page.getByText("Mock-интервью завершено")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("10 из 10 ответов верные")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "100%" })).toBeVisible();
  });
});
