import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "runner");
const PGLITE_SRC = path.join(ROOT, "node_modules", "@electric-sql", "pglite", "dist");
const PGLITE_OUT = path.join(OUT_DIR, "pglite");

async function copyIfExists(from: string, to: string) {
  await copyFile(from, to);
}

async function buildReactVendor() {
  await build({
    stdin: {
      contents: `
        import * as React from "react";
        import * as ReactDOM from "react-dom";
        import * as ReactDOMClient from "react-dom/client";
        globalThis.React = React;
        globalThis.ReactDOM = ReactDOM;
        globalThis.ReactDOMClient = ReactDOMClient;
      `,
      resolveDir: ROOT,
      loader: "js",
    },
    bundle: true,
    format: "iife",
    platform: "browser",
    target: ["es2020"],
    minify: true,
    define: { "process.env.NODE_ENV": '"development"' },
    outfile: path.join(OUT_DIR, "react-vendor.js"),
    logLevel: "silent",
  });
}

async function copyPglite() {
  await mkdir(PGLITE_OUT, { recursive: true });
  const entries = await readdir(PGLITE_SRC);
  const wanted = entries.filter(
    (name) =>
      name === "index.js" ||
      name === "pglite.wasm" ||
      name === "pglite.data" ||
      name === "initdb.wasm" ||
      (name.startsWith("chunk-") && name.endsWith(".js")),
  );
  await Promise.all(wanted.map((name) => copyIfExists(path.join(PGLITE_SRC, name), path.join(PGLITE_OUT, name))));
  return wanted.length;
}

async function main() {
  await mkdir(OUT_DIR, { recursive: true });

  await buildReactVendor();
  await copyIfExists(
    path.join(ROOT, "node_modules", "esbuild-wasm", "esbuild.wasm"),
    path.join(OUT_DIR, "esbuild.wasm"),
  );
  await copyIfExists(
    path.join(ROOT, "node_modules", "@tailwindcss", "browser", "dist", "index.global.js"),
    path.join(OUT_DIR, "tailwind.js"),
  );
  const pgliteFiles = await copyPglite();

  const files = ["esbuild.wasm", "react-vendor.js", "tailwind.js", "js-worker.js", "sql-worker.js"];
  let total = 0;
  for (const name of files) {
    try {
      const info = await stat(path.join(OUT_DIR, name));
      total += info.size;
    } catch {
      // ignore
    }
  }
  console.log(
    `[runner] assets: ${files.join(", ")}, pglite files: ${pgliteFiles}, total runner root: ${(total / 1024 / 1024).toFixed(1)} MB`,
  );
}

void main();
