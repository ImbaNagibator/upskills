"use client";

import { withBase } from "./base-path";
import { translate, type Locale } from "./i18n";

export type TestResult = {
  name: string;
  passed: boolean;
  error?: string;
  durationMs?: number;
};

export type RunResult = {
  ok: boolean;
  passed: boolean;
  tests: TestResult[];
  logs?: string[];
  error?: string;
  durationMs: number;
};

export type SqlRunResult = {
  ok: boolean;
  passed: boolean;
  error?: string;
  internalError?: string;
  columns?: string[];
  rows?: Array<Record<string, unknown>>;
  rowCount?: number;
  expectedRowCount?: number;
  truncated?: boolean;
  ordered?: boolean;
  durationMs: number;
};

type EsbuildModule = typeof import("esbuild-wasm");
type Loader = "ts" | "jsx" | "js";

// ——— esbuild-wasm ————————————————————————————————————————————————

let esbuildPromise: Promise<EsbuildModule> | null = null;

async function getEsbuild(): Promise<EsbuildModule> {
  if (!esbuildPromise) {
    esbuildPromise = import("esbuild-wasm").then(async (esbuild) => {
      await esbuild.initialize({ wasmURL: withBase("/runner/esbuild.wasm"), worker: false });
      return esbuild;
    });
  }
  return esbuildPromise;
}

function formatEsbuildError(error: unknown, locale: Locale): string {
  const candidate = error as {
    errors?: Array<{ text?: string; location?: { line?: number; column?: number } | null }>;
    message?: string;
  };
  const first = candidate?.errors?.[0];
  if (first?.text) {
    const location = first.location
      ? ` ${translate(locale, "(строка {line}, колонка {column})", {
          line: first.location.line ?? "?",
          column: (first.location.column ?? 0) + 1,
        })}`
      : "";
    return `${first.text}${location}`;
  }
  return candidate?.message ?? translate(locale, "Не удалось скомпилировать код");
}

async function transformCode(code: string, loader: Loader, locale: Locale = "ru"): Promise<string> {
  const esbuild = await getEsbuild();
  try {
    const result = await esbuild.transform(code, {
      loader,
      target: "es2020",
      jsx: loader === "jsx" ? "transform" : undefined,
      jsxFactory: "React.createElement",
      jsxFragment: "React.Fragment",
      sourcefile: loader === "jsx" ? "solution.jsx" : "solution.ts",
      logLevel: "silent",
    });
    return result.code;
  } catch (error) {
    throw new Error(formatEsbuildError(error, locale));
  }
}

// ——— JS / TS: Web Worker ————————————————————————————————————————

export async function runJsTask(
  userCode: string,
  tests: string,
  mainTimeoutMs = 8000,
  locale: Locale = "ru",
): Promise<RunResult> {
  const startedAt = performance.now();
  let compiled: string;
  try {
    compiled = await transformCode(userCode, "ts", locale);
  } catch (error) {
    return {
      ok: false,
      passed: false,
      tests: [],
      error: translate(locale, "Ошибка компиляции: {message}", {
        message: error instanceof Error ? error.message : String(error),
      }),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }

  return new Promise<RunResult>((resolve) => {
    const worker = new Worker(withBase("/runner/js-worker.js"));
    const runId = makeRunId();
    let settled = false;
    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      worker.terminate();
      resolve(result);
    };
    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        passed: false,
        tests: [],
        error: translate(
          locale,
          "Превышено время выполнения ({seconds} с). Проверьте бесконечные циклы и незавершённые промисы.",
          { seconds: (mainTimeoutMs / 1000).toFixed(0) },
        ),
        durationMs: Math.round(performance.now() - startedAt),
      });
    }, mainTimeoutMs);

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        runId?: string;
        results?: TestResult[];
        logs?: string[];
        durationMs?: number;
      };
      if (data?.type !== "done" || data.runId !== runId) return;
      const results = data.results ?? [];
      const passed = results.length > 0 && results.every((test) => test.passed);
      finish({
        ok: true,
        passed,
        tests: results,
        logs: data.logs ?? [],
        durationMs: data.durationMs ?? Math.round(performance.now() - startedAt),
      });
    };
    worker.onerror = (event) => {
      finish({
        ok: false,
        passed: false,
        tests: [],
        error: translate(locale, "Ошибка worker: {message}", {
          message: event.message || translate(locale, "неизвестная ошибка"),
        }),
        durationMs: Math.round(performance.now() - startedAt),
      });
    };
    worker.postMessage({
      runId,
      userCode: compiled,
      tests,
      perTestTimeoutMs: 2500,
    });
  });
}

// ——— Browser / React sandbox ————————————————————————————————————

function makeRunId(): string {
  return `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function jsonForScript(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, "<\\/script");
}

const PREVIEW_CSS = `
*{box-sizing:border-box}
body{margin:0;padding:16px;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;font-size:14px;line-height:1.5;color:#1c1d1a;background:#ffffff}
button,input,select,textarea{font:inherit}
button{cursor:pointer}
.preview-error{margin:0;padding:12px;border-radius:10px;background:#fbe3e0;color:#9b2c25;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
`;

const REACT_VENDOR_URL = () => {
  if (typeof window === "undefined") return "/runner/react-vendor.js";
  return `${window.location.origin}${withBase("/runner/react-vendor.js")}`;
};

const TAILWIND_URL = () => {
  if (typeof window === "undefined") return "/runner/tailwind.js";
  return `${window.location.origin}${withBase("/runner/tailwind.js")}`;
};

function previewBaseStyle(): string {
  return `<style>${PREVIEW_CSS}</style>`;
}

function errorOverlayScript(locale: Locale = "ru"): string {
  return `
window.__upskillsShowError = function (error) {
  var message = error && (error.stack || error.message) ? String(error.stack || error.message) : String(error);
  var box = document.createElement("pre");
  box.className = "preview-error";
  box.textContent = ${jsonForScript(`${translate(locale, "Ошибка выполнения:")}\n`)} + message;
  document.body.innerHTML = "";
  document.body.appendChild(box);
};
`;
}

export type PreviewInput = {
  kind: "react" | "browser" | "html";
  userCode: string;
  fixture?: string;
  locale?: Locale;
};

/** Собирает srcdoc для живого превью (без тестов). */
export async function buildPreviewDoc(input: PreviewInput): Promise<{ html: string; error?: string }> {
  const { kind, userCode, fixture } = input;
  const locale = input.locale ?? "ru";

  if (kind === "html") {
    return {
      html: `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="${TAILWIND_URL()}"></script>${previewBaseStyle()}</head><body>${userCode}</body></html>`,
    };
  }

  let compiled: string;
  try {
    compiled = await transformCode(userCode, kind === "react" ? "jsx" : "ts", locale);
  } catch (error) {
    return {
      html: "",
      error: translate(locale, "Ошибка компиляции: {message}", {
        message: error instanceof Error ? error.message : String(error),
      }),
    };
  }

  if (kind === "browser") {
    const body = fixture ?? "";
    return {
      html: `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${previewBaseStyle()}</head><body>${body}${errorOverlayScript(locale)}<script>(function(){try{var run=new Function(${jsonForScript(compiled)});run();}catch(error){window.__upskillsShowError(error);}})();</script></body></html>`,
    };
  }

  const reactPlaceholder = `<div style="padding:18px;border:1px dashed #d5d0c3;border-radius:12px;color:#777;font-size:13px">${translate(locale, "Определите компонент <code>App</code> — здесь появится живое превью.")}</div>`;
  const boot = `
${errorOverlayScript(locale)}
(function () {
  window.IS_REACT_ACT_ENVIRONMENT = true;
  try {
    var React = window.React;
    var run = new Function("React", ${jsonForScript(compiled)} + "\\n; return typeof App !== 'undefined' ? React.createElement(App) : null;");
    var element = run(React);
    var rootNode = document.getElementById("root");
    if (!element) {
      rootNode.innerHTML = ${jsonForScript(reactPlaceholder)};
      return;
    }
    var root = window.ReactDOMClient.createRoot(rootNode);
    if (React.act) { React.act(function () { root.render(element); }); } else { root.render(element); }
  } catch (error) {
    window.__upskillsShowError(error);
  }
})();
`;
  return {
    html: `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${previewBaseStyle()}</head><body><div id="root"></div><script src="${REACT_VENDOR_URL()}"></script><script>${escapeInlineScript(boot)}</script></body></html>`,
  };
}

function testHarnessScript(params: {
  react: boolean;
  userCode: string;
  testsCode: string;
  runId: string;
  perTestTimeoutMs: number;
  locale: Locale;
}): string {
  const { react, userCode, testsCode, runId, perTestTimeoutMs, locale } = params;
  const messages = {
    not: translate(locale, "НЕ "),
    toBe: translate(locale, "ожидалось {expected}, получено {actual}"),
    toEqual: translate(locale, "ожидалось глубокое равенство с {expected}, получено {actual}"),
    toBeTruthy: translate(locale, "ожидалось truthy-значение, получено {actual}"),
    toBeFalsy: translate(locale, "ожидалось falsy-значение, получено {actual}"),
    toBeNull: translate(locale, "ожидалось null, получено {actual}"),
    toBeUndefined: translate(locale, "ожидалось undefined, получено {actual}"),
    toBeDefined: translate(locale, "ожидалось определённое значение, получено undefined"),
    toHaveLength: translate(locale, "ожидалась длина {length}, получено {actual}"),
    toContain: translate(locale, "ожидалось, что {actual} содержит {expected}"),
    toMatch: translate(locale, "ожидалось совпадение {actual} с {expected}"),
    toThrowNeedsFunction: translate(locale, "expect(fn).toThrow() требует функцию"),
    toThrowThrew: translate(locale, "ожидалось, что функция выбросит ошибку"),
    toThrowMessageString: translate(locale, "ожидалось сообщение с {expected}, получено {actual}"),
    toThrowMessageRegExp: translate(locale, "ожидалось сообщение по {expected}, получено {actual}"),
    toBeGreaterThan: translate(locale, "ожидалось значение больше {expected}, получено {actual}"),
    toBeLessThan: translate(locale, "ожидалось значение меньше {expected}, получено {actual}"),
    toBeCloseTo: translate(locale, "ожидалось {expected} ± {delta}, получено {actual}"),
    clickNotFound: translate(locale, "click: элемент не найден"),
    typeNotFound: translate(locale, "type: поле ввода не найдено"),
    fireEventNotFound: translate(locale, "fireEvent: элемент не найден"),
    mountOnlyReact: translate(locale, "mount доступен только в React-задачах"),
    testNeedsFunction: translate(locale, 'test("{name}") требует функцию'),
    loadingSolution: translate(locale, "Загрузка решения"),
    checkingTests: translate(locale, "Проверка тестов"),
    noTestsRegistered: translate(locale, "В задаче не зарегистрировано ни одного теста"),
    testTimeout: translate(locale, "Тест не завершился за {timeout} мс"),
    runningTests: translate(locale, "Выполнение тестов"),
  };
  return `
(function () {
  var IS_REACT = ${react ? "true" : "false"};
  if (IS_REACT && window.React) window.IS_REACT_ACT_ENVIRONMENT = true;
  var React = window.React || null;
  var act = React && React.act ? React.act : null;
  var runId = ${jsonForScript(runId)};
  var perTestTimeoutMs = ${perTestTimeoutMs};
  var results = [];
  var L = ${jsonForScript(messages)};

  function msg(key, vars) {
    var text = L[key];
    if (vars) {
      for (var name in vars) {
        if (Object.prototype.hasOwnProperty.call(vars, name)) {
          text = text.split("{" + name + "}").join(String(vars[name]));
        }
      }
    }
    return text;
  }

  function formatValue(value) {
    try {
      if (typeof value === "string") return JSON.stringify(value);
      if (typeof value === "undefined") return "undefined";
      if (typeof value === "function") return "[Function " + (value.name || "anonymous") + "]";
      if (typeof value === "bigint") return value + "n";
      var json = JSON.stringify(value);
      if (json === undefined) return String(value);
      return json.length > 300 ? json.slice(0, 300) + "…" : json;
    } catch (e) { return String(value); }
  }

  function deepEqual(a, b, seen) {
    seen = seen || new WeakMap();
    if (Object.is(a, b)) return true;
    if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
    if (seen.get(a) === b) return true;
    seen.set(a, b);
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;
    if (Array.isArray(a) !== Array.isArray(b)) return false;
    if (Array.isArray(a)) return a.length === b.length && a.every(function (item, index) { return deepEqual(item, b[index], seen); });
    if (a instanceof Map && b instanceof Map) {
      if (a.size !== b.size) return false;
      var mapOk = true;
      a.forEach(function (value, key) { if (!b.has(key) || !deepEqual(value, b.get(key), seen)) mapOk = false; });
      return mapOk;
    }
    if (a instanceof Set && b instanceof Set) {
      if (a.size !== b.size) return false;
      var setOk = true;
      a.forEach(function (value) { if (!b.has(value)) setOk = false; });
      return setOk;
    }
    var keysA = Object.keys(a), keysB = Object.keys(b);
    if (keysA.length !== keysB.length) return false;
    return keysA.every(function (key) { return Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key], seen); });
  }

  function makeMatchers(actual, negated) {
    function verify(pass, message) {
      if (negated ? pass : !pass) throw new Error((negated ? L.not : "") + message);
    }
    var matchers = {
      toBe: function (expected) { verify(Object.is(actual, expected), msg("toBe", { expected: formatValue(expected), actual: formatValue(actual) })); },
      toEqual: function (expected) { verify(deepEqual(actual, expected), msg("toEqual", { expected: formatValue(expected), actual: formatValue(actual) })); },
      toBeTruthy: function () { verify(Boolean(actual), msg("toBeTruthy", { actual: formatValue(actual) })); },
      toBeFalsy: function () { verify(!actual, msg("toBeFalsy", { actual: formatValue(actual) })); },
      toBeNull: function () { verify(actual === null, msg("toBeNull", { actual: formatValue(actual) })); },
      toBeUndefined: function () { verify(actual === undefined, msg("toBeUndefined", { actual: formatValue(actual) })); },
      toBeDefined: function () { verify(actual !== undefined, L.toBeDefined); },
      toHaveLength: function (length) {
        var actualLength = actual == null ? undefined : actual.length;
        verify(actualLength === length, msg("toHaveLength", { length: length, actual: formatValue(actualLength) }));
      },
      toContain: function (expected) {
        var pass = false;
        if (typeof actual === "string") pass = actual.indexOf(String(expected)) !== -1;
        else if (actual && typeof actual[Symbol.iterator] === "function") { for (var item of actual) { if (deepEqual(item, expected) || Object.is(item, expected)) { pass = true; break; } } }
        verify(pass, msg("toContain", { actual: formatValue(actual), expected: formatValue(expected) }));
      },
      toMatch: function (pattern) {
        var text = String(actual);
        var pass = pattern instanceof RegExp ? pattern.test(text) : text.indexOf(String(pattern)) !== -1;
        verify(pass, msg("toMatch", { actual: formatValue(actual), expected: formatValue(pattern) }));
      },
      toThrow: function (expected) {
        if (typeof actual !== "function") throw new Error(L.toThrowNeedsFunction);
        var threw = false, thrown;
        try { actual(); } catch (error) { threw = true; thrown = error; }
        var pass = threw;
        var message = L.toThrowThrew;
        if (threw && expected !== undefined) {
          var text = thrown instanceof Error ? thrown.message : String(thrown);
          if (typeof expected === "string") { pass = text.indexOf(expected) !== -1; message = msg("toThrowMessageString", { expected: formatValue(expected), actual: formatValue(text) }); }
          else if (expected instanceof RegExp) { pass = expected.test(text); message = msg("toThrowMessageRegExp", { expected: String(expected), actual: formatValue(text) }); }
        }
        verify(pass, message);
      },
      toBeGreaterThan: function (expected) { verify(actual > expected, msg("toBeGreaterThan", { expected: formatValue(expected), actual: formatValue(actual) })); },
      toBeLessThan: function (expected) { verify(actual < expected, msg("toBeLessThan", { expected: formatValue(expected), actual: formatValue(actual) })); },
      toBeCloseTo: function (expected, digits) {
        if (digits === undefined) digits = 2;
        var delta = Math.pow(10, -digits) / 2;
        verify(Math.abs(actual - expected) < delta, msg("toBeCloseTo", { expected: formatValue(expected), delta: delta, actual: formatValue(actual) }));
      }
    };
    Object.defineProperty(matchers, "not", { get: function () { return makeMatchers(actual, !negated); } });
    return matchers;
  }
  function expect(actual) { return makeMatchers(actual, false); }

  function setNativeValue(el, value) {
    var proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    var descriptor = Object.getOwnPropertyDescriptor(proto, "value");
    if (descriptor && descriptor.set) descriptor.set.call(el, value); else el.value = value;
  }

  function click(el) {
    if (!el) throw new Error(L.clickNotFound);
    var run = function () { el.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window })); };
    if (act) act(run); else run();
  }

  function type(el, value) {
    if (!el) throw new Error(L.typeNotFound);
    var run = function () {
      setNativeValue(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    if (act) act(run); else run();
  }

  function fireEvent(el, eventType, init) {
    if (!el) throw new Error(L.fireEventNotFound);
    init = init || {};
    var run = function () {
      var event;
      if (eventType === "click") event = new MouseEvent("click", Object.assign({ bubbles: true, cancelable: true, view: window }, init));
      else if (eventType.indexOf("key") === 0) event = new KeyboardEvent(eventType, Object.assign({ bubbles: true, cancelable: true }, init));
      else if (eventType === "input" || eventType === "change") {
        if (init.target && init.target.value !== undefined) setNativeValue(init.target, init.target.value);
        event = new Event(eventType, { bubbles: true, cancelable: true });
      } else event = new Event(eventType, { bubbles: true, cancelable: true });
      el.dispatchEvent(event);
    };
    if (act) act(run); else run();
  }

  function tick(ms) {
    ms = ms || 0;
    if (act) return act(function () { return new Promise(function (resolve) { setTimeout(resolve, ms); }); });
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  function mount(element) {
    if (!IS_REACT) throw new Error(L.mountOnlyReact);
    var container = document.createElement("div");
    container.setAttribute("data-test-root", "true");
    document.body.appendChild(container);
    var root = window.ReactDOMClient.createRoot(container);
    act(function () { root.render(element); });
    return {
      container: container,
      root: root,
      unmount: function () { act(function () { root.unmount(); }); container.remove(); }
    };
  }

  function post(results, started) {
    parent.postMessage({ source: "upskills-runner", runId: runId, results: results, durationMs: Math.round(performance.now() - started) }, "*");
  }

  async function main() {
    var started = performance.now();
    var tests = [];
    function test(name, fn) {
      if (typeof fn !== "function") throw new Error(msg("testNeedsFunction", { name: name }));
      tests.push({ name: String(name), fn: fn });
    }

    var wrapper = "(function () {\\n" + ${jsonForScript(testsCode)} + "\\n; return " + (IS_REACT ? "{ preview: typeof App !== 'undefined' ? React.createElement(App) : null }" : "{}") + ";\\n}).call(this);";
    var body = ${jsonForScript(userCode)} + "\\n;\\nreturn " + wrapper;
    var helperNames = ["test", "expect", "click", "type", "fireEvent", "tick"];
    var helperValues = [test, expect, click, type, fireEvent, tick];
    if (IS_REACT) {
      helperNames = ["React", "mount"].concat(helperNames);
      helperValues = [React, mount].concat(helperValues);
    }

    try {
      var run = Function.apply(null, helperNames.concat(body));
      run.apply(null, helperValues);
    } catch (error) {
      var message = error instanceof Error ? (error.name + ": " + error.message) : String(error);
      results.push({ name: L.loadingSolution, passed: false, error: message, durationMs: 0 });
      post(results, started);
      return;
    }

    if (tests.length === 0) {
      results.push({ name: L.checkingTests, passed: false, error: L.noTestsRegistered, durationMs: 0 });
      post(results, started);
      return;
    }

    for (var i = 0; i < tests.length; i += 1) {
      var item = tests[i];
      var testStarted = performance.now();
      try {
        await new Promise(function (resolve, reject) {
          var timer = setTimeout(function () { reject(new Error(msg("testTimeout", { timeout: perTestTimeoutMs }))); }, perTestTimeoutMs);
          Promise.resolve().then(function () { return item.fn(); }).then(function () { clearTimeout(timer); resolve(); }, function (error) { clearTimeout(timer); reject(error); });
        });
        results.push({ name: item.name, passed: true, durationMs: Math.round(performance.now() - testStarted) });
      } catch (error) {
        results.push({ name: item.name, passed: false, error: error instanceof Error ? (error.name + ": " + error.message) : String(error), durationMs: Math.round(performance.now() - testStarted) });
      }
    }
    post(results, started);
  }

  main().catch(function (error) {
    results.push({ name: L.runningTests, passed: false, error: String(error && error.message || error), durationMs: 0 });
    post(results, started);
  });
})();
`;
}

export type BrowserRunInput = {
  kind: "browser" | "react";
  userCode: string;
  tests: string;
  fixture?: string;
  perTestTimeoutMs?: number;
  overallTimeoutMs?: number;
  locale?: Locale;
};

/** Запускает тесты DOM/React в скрытом sandbox-iframe и возвращает результат. */
export async function runBrowserTask(input: BrowserRunInput): Promise<RunResult> {
  const startedAt = performance.now();
  const { kind, userCode, tests, fixture } = input;
  const locale = input.locale ?? "ru";
  const react = kind === "react";

  let compiledUser: string;
  let compiledTests: string;
  try {
    compiledUser = await transformCode(userCode, react ? "jsx" : "ts", locale);
  } catch (error) {
    return {
      ok: false,
      passed: false,
      tests: [],
      error: translate(locale, "Ошибка компиляции решения: {message}", {
        message: error instanceof Error ? error.message : String(error),
      }),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }
  try {
    compiledTests = react ? await transformCode(tests, "jsx", locale) : tests;
  } catch (error) {
    return {
      ok: false,
      passed: false,
      tests: [],
      error: translate(locale, "Ошибка в тестах: {message}", {
        message: error instanceof Error ? error.message : String(error),
      }),
      durationMs: Math.round(performance.now() - startedAt),
    };
  }

  const runId = makeRunId();
  const harness = testHarnessScript({
    react,
    userCode: compiledUser,
    testsCode: compiledTests,
    runId,
    perTestTimeoutMs: input.perTestTimeoutMs ?? 2500,
    locale,
  });
  const vendorScript = react ? `<script src="${REACT_VENDOR_URL()}"></script>` : "";
  const body = `${fixture ?? ""}${vendorScript}${errorOverlayScript(locale)}<script>${escapeInlineScript(harness)}</script>`;
  const srcdoc = `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${previewBaseStyle()}</head><body>${body}</body></html>`;

  return new Promise<RunResult>((resolve) => {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts allow-forms");
    iframe.setAttribute("allow", "focus-without-user-activation");
    iframe.setAttribute("aria-hidden", "true");
    iframe.tabIndex = -1;
    iframe.style.cssText = "position:fixed;left:-10000px;top:0;width:800px;height:600px;border:0;visibility:hidden;";
    let settled = false;

    const cleanup = () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
      iframe.remove();
    };
    const finish = (result: RunResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const onMessage = (event: MessageEvent) => {
      const data = event.data as {
        source?: string;
        runId?: string;
        results?: TestResult[];
        durationMs?: number;
      } | null;
      if (!data || data.source !== "upskills-runner" || data.runId !== runId) return;
      const results = data.results ?? [];
      finish({
        ok: true,
        passed: results.length > 0 && results.every((test) => test.passed),
        tests: results,
        durationMs: data.durationMs ?? Math.round(performance.now() - startedAt),
      });
    };

    const timer = window.setTimeout(() => {
      finish({
        ok: false,
        passed: false,
        tests: [],
        error: translate(
          locale,
          "Превышено время выполнения ({seconds} с). Возможно, в коде бесконечный цикл или незавершённый промис.",
          { seconds: ((input.overallTimeoutMs ?? 12000) / 1000).toFixed(0) },
        ),
        durationMs: Math.round(performance.now() - startedAt),
      });
    }, input.overallTimeoutMs ?? 12000);

    window.addEventListener("message", onMessage);
    iframe.srcdoc = srcdoc;
    document.body.appendChild(iframe);
  });
}

// ——— SQL: PGlite Web Worker ————————————————————————————————————

type PendingSql = {
  resolve: (result: SqlRunResult) => void;
  timer: number;
  startedAt: number;
};

let sqlWorker: Worker | null = null;
const pendingSql = new Map<string, PendingSql>();

function resetSqlWorker(reason: string) {
  if (sqlWorker) {
    sqlWorker.terminate();
    sqlWorker = null;
  }
  for (const [runId, pending] of pendingSql) {
    window.clearTimeout(pending.timer);
    pendingSql.delete(runId);
    pending.resolve({
      ok: false,
      passed: false,
      error: reason,
      durationMs: Math.round(performance.now() - pending.startedAt),
    });
  }
}

function getSqlWorker(locale: Locale = "ru"): Worker {
  if (sqlWorker) return sqlWorker;
  if (typeof Worker === "undefined") {
    throw new Error(translate(locale, "Web Worker недоступен в этом браузере"));
  }
  const worker = new Worker(withBase("/runner/sql-worker.js"), { type: "module" });
  worker.onmessage = (event: MessageEvent) => {
    const data = event.data as SqlRunResult & { type?: string; runId?: string };
    if (data?.type !== "sql-result" || !data.runId) return;
    const pending = pendingSql.get(data.runId);
    if (!pending) return;
    window.clearTimeout(pending.timer);
    pendingSql.delete(data.runId);
    pending.resolve({
      ok: Boolean(data.ok),
      passed: Boolean(data.passed),
      error: data.error,
      internalError: data.internalError,
      columns: data.columns,
      rows: data.rows,
      rowCount: data.rowCount,
      expectedRowCount: data.expectedRowCount,
      truncated: data.truncated,
      ordered: data.ordered,
      durationMs: data.durationMs ?? Math.round(performance.now() - pending.startedAt),
    });
  };
  worker.onerror = (event) => {
    resetSqlWorker(
      translate(locale, "Ошибка SQL-движка: {message}", {
        message: event.message || translate(locale, "не удалось загрузить PostgreSQL WASM"),
      }),
    );
  };
  sqlWorker = worker;
  return worker;
}

export function runSqlTask(input: {
  seed: string;
  userSql: string;
  solutionSql: string;
  ordered?: boolean;
  timeoutMs?: number;
  locale?: Locale;
}): Promise<SqlRunResult> {
  const startedAt = performance.now();
  const locale = input.locale ?? "ru";
  let worker: Worker;
  try {
    worker = getSqlWorker(locale);
  } catch (error) {
    return Promise.resolve({
      ok: false,
      passed: false,
      error: error instanceof Error ? error.message : String(error),
      durationMs: 0,
    });
  }
  const runId = makeRunId();
  return new Promise<SqlRunResult>((resolve) => {
    const timer = window.setTimeout(() => {
      pendingSql.delete(runId);
      const timeoutMessage = translate(
        locale,
        "Запрос выполнялся слишком долго и был остановлен. Проверьте рекурсию и декартовы произведения.",
      );
      resetSqlWorker(timeoutMessage);
      resolve({
        ok: false,
        passed: false,
        error: timeoutMessage,
        durationMs: Math.round(performance.now() - startedAt),
      });
    }, input.timeoutMs ?? 30_000);
    pendingSql.set(runId, { resolve, timer, startedAt });
    worker.postMessage({
      type: "sql-run",
      runId,
      seed: input.seed,
      userSql: input.userSql,
      solutionSql: input.solutionSql,
      ordered: Boolean(input.ordered),
    });
  });
}

export function disposeSqlWorker(locale: Locale = "ru"): void {
  resetSqlWorker(translate(locale, "SQL-движок остановлен"));
}
