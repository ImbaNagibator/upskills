import fs from "node:fs";
import path from "node:path";
import { expect, type Page } from "@playwright/test";
import type { Task } from "../../src/lib/content-schema";

const basePath =
  process.env.NEXT_PUBLIC_BASE_PATH !== undefined
    ? process.env.NEXT_PUBLIC_BASE_PATH.replace(/\/+$/, "")
    : "/upskills";
const origin = process.env.E2E_ORIGIN || "http://127.0.0.1:4173";

/** Абсолютный URL с учётом basePath (как на GitHub Pages). */
export function appUrl(pathname = "/"): string {
  const clean = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${origin}${basePath}${clean}`;
}

export function isMobileProject(testInfo: { project: { name: string } }): boolean {
  return testInfo.project.name === "mobile";
}

let cachedTasks: Task[] | null = null;

export function allTasks(): Task[] {
  if (cachedTasks) return cachedTasks;
  const dir = path.join(process.cwd(), "content", "tasks");
  const tasks: Task[] = [];
  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const raw = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as Task | Task[];
    tasks.push(...(Array.isArray(raw) ? raw : [raw]));
  }
  cachedTasks = tasks;
  return tasks;
}

export function findTask(slug: string): Task {
  const task = allTasks().find((item) => item.slug === slug);
  if (!task) throw new Error(`Task not found in content: ${slug}`);
  return task;
}

export async function replaceEditorContent(page: Page, code: string): Promise<void> {
  const editor = page.locator(".cm-content").first();
  await editor.waitFor({ state: "visible", timeout: 20_000 });
  await editor.click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.insertText(code);
  await page.waitForTimeout(150);
}

export async function completeDiagnostic(
  page: Page,
  options: { preset?: string; count?: number } = {},
): Promise<number> {
  const preset = options.preset ?? "Начинаю с нуля";
  const count = options.count ?? 13;
  await page.getByRole("button", { name: preset, exact: true }).click();
  await page.getByRole("button", { name: /Начать диагностику|Пройти диагностику заново/ }).click();
  for (let index = 0; index < count; index += 1) {
    const option = page.locator("article button[data-state]").first();
    await option.waitFor({ state: "visible" });
    await option.click();
    // Выбор варианта сам по себе ничего не проверяет — нужна отдельная кнопка.
    const check = page.getByRole("button", { name: /Проверить ответ/ });
    await expect(check).toBeEnabled();
    await check.click();
    const next =
      index < count - 1
        ? page.getByRole("button", { name: /Следующий вопрос/ })
        : page.getByRole("button", { name: /Показать результат/ });
    await expect(next).toBeEnabled();
    await next.click();
  }
  await expect(page.getByText("Диагностика завершена").first()).toBeVisible({ timeout: 15_000 });
  return count;
}
