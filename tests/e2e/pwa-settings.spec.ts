import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { appUrl, isMobileProject } from "./helpers";

test.describe("PWA, офлайн и настройки", () => {
  test("экспорт резервной копии и статус синхронизации", async ({ page }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Скачивание файла проверяем на десктопе");
    await page.goto(appUrl("/settings/"));
    await expect(page.getByRole("heading", { level: 1, name: "Настройки" })).toBeVisible();
    await expect(page.getByText("Не настроена").first()).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 15_000 }),
      page.getByRole("button", { name: /Экспортировать JSON/ }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/^upskills-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const stream = await download.createReadStream();
    let text = "";
    for await (const chunk of stream) text += chunk.toString();
    const payload = JSON.parse(text) as { app: string; version: number };
    expect(payload.app).toBe("upskills");
    expect(payload.version).toBe(1);
  });

  test("service worker, скачивание трека и офлайн-открытие страниц", async ({ page, context }, testInfo) => {
    test.skip(isMobileProject(testInfo), "Офлайн-сценарий проверяем на десктопе");
    await page.goto(appUrl("/"));
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload({ waitUntil: "networkidle" });
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 15_000 })
      .toBe(true);

    await page.goto(appUrl("/settings/"));
    const downloadButtons = page.getByRole("button", { name: /^Скачать$/ });
    // Скачиваем трек Tailwind (100 вопросов) и проверяем офлайн-доступ к его страницам.
    const rows = page.locator("section").filter({ hasText: "Скачать треки на устройство" }).locator("div.rounded-xl.border");
    const count = await rows.count();
    let tailwindIndex = -1;
    for (let index = 0; index < count; index += 1) {
      if ((await rows.nth(index).innerText()).includes("Tailwind и CSS")) tailwindIndex = index;
    }
    expect(tailwindIndex).toBeGreaterThanOrEqual(0);
    expect(await downloadButtons.count()).toBe(count);
    await rows.nth(tailwindIndex).getByRole("button", { name: /Скачать/ }).click();
    await expect(page.getByText(/Трек сохранён для офлайна/)).toBeVisible({ timeout: 90_000 });
    await expect(rows.nth(tailwindIndex).getByText(/Скачано · 100 страниц/)).toBeVisible();

    const tailwind = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "content", "questions", "tailwind.json"), "utf8"),
    ) as Array<{ id: string }>;
    const cachedId = tailwind[0].id;

    await context.setOffline(true);
    await page.goto(appUrl(`/questions/${cachedId}/`), { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible({ timeout: 15_000 });

    await page.goto(appUrl("/"), { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1, name: "Сегодня" })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Нет сети|офлайн/).first()).toBeVisible();

    // Незакешированная страница в офлайне показывает понятную заглушку.
    await page.goto(appUrl("/questions/next-app-vs-pages-router/"), { waitUntil: "domcontentloaded" });
    await expect(page.getByText(/Нет подключения к сети|Нет сети/).first()).toBeVisible({ timeout: 15_000 });
  });
});
