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
