import { expect, test } from "@playwright/test";
import { appUrl } from "./helpers";

test.describe("Язык интерфейса RU/EN", () => {
  test("переключатель языка меняет интерфейс и сохраняется после перезагрузки", async ({ page }) => {
    await page.goto(appUrl("/settings/"), { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await expect(page.getByRole("heading", { level: 1, name: "Настройки" })).toBeVisible();

    await page.getByRole("button", { name: "English", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expect(page.getByText("Appearance").first()).toBeVisible();
    await expect(page.getByText("Interface language").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /^(Question bank|Bank)$/ }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Review" }).first()).toBeVisible();

    await page.reload({ waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^(Question bank|Bank)$/ }).first()).toBeVisible();

    await page.getByRole("link", { name: /^(Question bank|Bank)$/ }).first().click();
    await expect(page.getByRole("heading", { level: 1, name: "Question bank" })).toBeVisible();
    await expect(page.getByRole("searchbox", { name: "Search the question bank" })).toBeVisible();

    await page.goto(appUrl("/settings/"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Русский", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
    await expect(page.getByRole("heading", { level: 1, name: "Настройки" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^(База вопросов|База)$/ }).first()).toBeVisible();
  });

  test("английский контент: вопрос, задача и каталог", async ({ page }) => {
    await page.addInitScript(() => {
      window.localStorage.setItem("upskills-locale", "en");
    });
    await page.goto(appUrl("/questions/js-typeof-null/"), { waitUntil: "networkidle" });
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(
      page.getByRole("heading", { level: 1, name: /What data types exist in JavaScript/ }),
    ).toBeVisible();
    await page.getByText("Reference answer", { exact: true }).click();
    await expect(page.getByText("In short", { exact: true })).toBeVisible();
    await expect(page.getByText(/JavaScript has eight value types/).first()).toBeVisible();

    await page.goto(appUrl("/practice/js-debounce/"), { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", { level: 1, name: "Implement debounce with cancel and flush" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: /Practice/ }).first()).toBeVisible();

    await page.goto(appUrl("/catalog/"), { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1, name: "Question bank" })).toBeVisible();
    const search = page.getByRole("searchbox", { name: "Search the question bank" });
    await search.fill("typeof null");
    await expect(page.locator('main a[href*="/questions/"]').first()).toBeVisible();
  });

  test("быстрый переключатель языка в навигации", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile", "Проверяем десктопный сайдбар");
    await page.goto(appUrl("/catalog/"), { waitUntil: "networkidle" });
    await page.getByRole("button", { name: "Язык интерфейса" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1, name: "Question bank" })).toBeVisible();
    await page.getByRole("button", { name: "Language" }).first().click();
    await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  });
});
