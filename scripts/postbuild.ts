import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "out");
const basePath = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

function readHtml(relative: string): string {
  const file = path.join(OUT, relative);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

function collectNextAssets(html: string): string[] {
  const assets = new Set<string>();
  const regex = /(?:src|href)="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html))) {
    let value = match[1].replace(/&amp;/g, "&");
    if (!value.includes("/_next/static/")) continue;
    value = value.split("?")[0];
    if (value.startsWith("http")) {
      try {
        value = new URL(value).pathname;
      } catch {
        continue;
      }
    }
    if (basePath && value.startsWith("/_next/")) value = `${basePath}${value}`;
    assets.add(value);
  }
  return [...assets];
}

function main() {
  if (!existsSync(OUT)) {
    throw new Error("Папка out не найдена — сначала выполните next build");
  }

  const precache = new Set<string>();
  const add = (url: string) => precache.add(url);
  add(`${basePath}/`);
  add(`${basePath}/offline/`);
  add(`${basePath}/manifest.webmanifest`);
  add(`${basePath}/favicon.svg`);
  add(`${basePath}/favicon.ico`);
  add(`${basePath}/icons/icon-192.png`);
  add(`${basePath}/icons/icon-512.png`);
  add(`${basePath}/icons/icon-maskable-512.png`);
  add(`${basePath}/icons/apple-touch-icon.png`);

  for (const htmlFile of ["index.html", "offline/index.html"]) {
    for (const asset of collectNextAssets(readHtml(htmlFile))) add(asset);
  }

  const version = `${Date.now().toString(36)}`;
  const template = readFileSync(path.join(ROOT, "scripts", "sw.template.js"), "utf8");
  const sw = template
    .replace("__VERSION__", version)
    .replace("__BASE__", basePath)
    .replace("__PRECACHE__", JSON.stringify([...precache].sort(), null, 2));

  writeFileSync(path.join(OUT, "sw.js"), sw, "utf8");
  console.log(
    `[postbuild] sw.js: version=${version}, base="${basePath}", precache=${precache.size} URLs`,
  );
}

main();
