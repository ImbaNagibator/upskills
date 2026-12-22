/* upskills JS test worker: запускает пользовательский код и тесты в изолированном Worker. */

function formatValue(value) {
  try {
    if (typeof value === "string") return JSON.stringify(value);
    if (typeof value === "undefined") return "undefined";
    if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
    if (typeof value === "bigint") return `${value}n`;
    const json = JSON.stringify(value);
    if (json === undefined) return String(value);
    return json.length > 400 ? `${json.slice(0, 400)}…` : json;
  } catch {
    return String(value);
  }
}

function deepEqual(a, b, seen = new WeakMap()) {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Object.getPrototypeOf(a) !== Object.getPrototypeOf(b)) {
    const aIsPlain = Object.getPrototypeOf(a) === Object.prototype || Object.getPrototypeOf(a) === null;
    const bIsPlain = Object.getPrototypeOf(b) === Object.prototype || Object.getPrototypeOf(b) === null;
    if (!(aIsPlain && bIsPlain)) return false;
  }
  if (seen.get(a) === b) return true;
  seen.set(a, b);
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (a instanceof RegExp && b instanceof RegExp) return a.source === b.source && a.flags === b.flags;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index], seen));
  }
  if (a instanceof Map && b instanceof Map) {
    if (a.size !== b.size) return false;
    for (const [key, value] of a.entries()) {
      if (!b.has(key) || !deepEqual(value, b.get(key), seen)) return false;
    }
    return true;
  }
  if (a instanceof Set && b instanceof Set) {
    if (a.size !== b.size) return false;
    for (const value of a.values()) if (!b.has(value)) return false;
    return true;
  }
  if (ArrayBuffer.isView(a) && ArrayBuffer.isView(b)) {
    return a.byteLength === b.byteLength && Array.from(a).every((item, index) => Object.is(item, b[index]));
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(
    (key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key], seen),
  );
}

function expect(actual) {
  return makeMatchers(actual, false);
}

function makeMatchers(actual, negated) {
  const verify = (pass, message) => {
    if (negated ? pass : !pass) {
      throw new Error(negated ? `НЕ ${message}` : message);
    }
  };

  const matchers = {
    toBe(expected) {
      verify(
        Object.is(actual, expected),
        `ожидалось ${formatValue(expected)}, получено ${formatValue(actual)}`,
      );
    },
    toEqual(expected) {
      verify(
        deepEqual(actual, expected),
        `ожидалось глубокое равенство с ${formatValue(expected)}, получено ${formatValue(actual)}`,
      );
    },
    toStrictEqual(expected) {
      verify(
        deepEqual(actual, expected) && Object.getPrototypeOf(actual) === Object.getPrototypeOf(expected),
        `ожидалось строгое равенство с ${formatValue(expected)}, получено ${formatValue(actual)}`,
      );
    },
    toBeTruthy() {
      verify(Boolean(actual), `ожидалось truthy-значение, получено ${formatValue(actual)}`);
    },
    toBeFalsy() {
      verify(!actual, `ожидалось falsy-значение, получено ${formatValue(actual)}`);
    },
    toBeNull() {
      verify(actual === null, `ожидалось null, получено ${formatValue(actual)}`);
    },
    toBeUndefined() {
      verify(actual === undefined, `ожидалось undefined, получено ${formatValue(actual)}`);
    },
    toBeDefined() {
      verify(actual !== undefined, `ожидалось определённое значение, получено undefined`);
    },
    toBeNaN() {
      verify(Number.isNaN(actual), `ожидалось NaN, получено ${formatValue(actual)}`);
    },
    toBeInstanceOf(ctor) {
      verify(actual instanceof ctor, `ожидался экземпляр ${ctor?.name ?? "класса"}, получено ${formatValue(actual)}`);
    },
    toHaveLength(length) {
      const actualLength = actual == null ? undefined : actual.length;
      verify(
        actualLength === length,
        `ожидалась длина ${length}, получено ${formatValue(actualLength)} (${formatValue(actual)})`,
      );
    },
    toContain(expected) {
      let pass = false;
      if (typeof actual === "string") pass = actual.includes(String(expected));
      else if (actual instanceof Set) pass = actual.has(expected);
      else if (actual instanceof Map) pass = actual.has(expected);
      else if (actual != null && typeof actual[Symbol.iterator] === "function") {
        for (const item of actual) {
          if (deepEqual(item, expected) || Object.is(item, expected)) {
            pass = true;
            break;
          }
        }
      }
      verify(pass, `ожидалось, что ${formatValue(actual)} содержит ${formatValue(expected)}`);
    },
    toContainEqual(expected) {
      let pass = false;
      if (actual != null && typeof actual[Symbol.iterator] === "function") {
        for (const item of actual) {
          if (deepEqual(item, expected)) {
            pass = true;
            break;
          }
        }
      }
      verify(pass, `ожидалось, что ${formatValue(actual)} содержит элемент ${formatValue(expected)}`);
    },
    toMatch(pattern) {
      const text = String(actual);
      const pass = pattern instanceof RegExp ? pattern.test(text) : text.includes(String(pattern));
      verify(pass, `ожидалось совпадение ${formatValue(actual)} с ${formatValue(pattern)}`);
    },
    toThrow(expected) {
      if (typeof actual !== "function") {
        throw new Error("expect(fn).toThrow() требует функцию");
      }
      let threw = false;
      let thrown;
      try {
        actual();
      } catch (error) {
        threw = true;
        thrown = error;
      }
      let pass = threw;
      let message = "ожидалось, что функция выбросит ошибку";
      if (threw && expected !== undefined) {
        const text = thrown instanceof Error ? thrown.message : String(thrown);
        if (typeof expected === "string") {
          pass = text.includes(expected);
          message = `ожидалось сообщение об ошибке с ${formatValue(expected)}, получено ${formatValue(text)}`;
        } else if (expected instanceof RegExp) {
          pass = expected.test(text);
          message = `ожидалось сообщение об ошибке по ${String(expected)}, получено ${formatValue(text)}`;
        } else if (typeof expected === "function") {
          pass = thrown instanceof expected;
          message = `ожидалась ошибка класса ${expected.name}, получено ${text}`;
        }
      }
      if (!threw && expected === undefined) pass = false;
      verify(pass, message);
    },
    toBeGreaterThan(expected) {
      verify(actual > expected, `ожидалось значение больше ${formatValue(expected)}, получено ${formatValue(actual)}`);
    },
    toBeGreaterThanOrEqual(expected) {
      verify(actual >= expected, `ожидалось значение не меньше ${formatValue(expected)}, получено ${formatValue(actual)}`);
    },
    toBeLessThan(expected) {
      verify(actual < expected, `ожидалось значение меньше ${formatValue(expected)}, получено ${formatValue(actual)}`);
    },
    toBeLessThanOrEqual(expected) {
      verify(actual <= expected, `ожидалось значение не больше ${formatValue(expected)}, получено ${formatValue(actual)}`);
    },
    toBeCloseTo(expected, digits = 2) {
      const tolerance = Math.pow(10, -digits) / 2;
      verify(
        Math.abs(actual - expected) < tolerance,
        `ожидалось ${formatValue(expected)} ± ${tolerance}, получено ${formatValue(actual)}`,
      );
    },
  };

  Object.defineProperty(matchers, "not", {
    get() {
      return makeMatchers(actual, !negated);
    },
  });

  return matchers;
}

self.onmessage = async (event) => {
  const { userCode, tests, runId, perTestTimeoutMs = 2500 } = event.data || {};
  const logs = [];
  const original = { log: console.log, warn: console.warn, error: console.error, info: console.info };
  const capture = (...args) => {
    if (logs.length < 60) logs.push(args.map(formatValue).join(" "));
  };
  console.log = capture;
  console.warn = capture;
  console.error = capture;
  console.info = capture;

  const results = [];
  const startedAt = performance.now();

  try {
    const registered = [];
    const test = (name, fn) => {
      if (typeof fn !== "function") throw new Error(`test("${name}") требует функцию`);
      registered.push({ name: String(name), fn });
    };

    // Тесты выполняем в отдельной функции-обёртке: так их локальные переменные
    // не конфликтуют с именами из решения, но остаются видны объявления решения.
    const body = `${userCode}\n;\n(function(){\n${tests}\n}).call(this);\n;`;
    const run = new Function("test", "expect", body);
    run(test, expect);

    for (const item of registered) {
      const testStarted = performance.now();
      try {
        let timer;
        const timeout = new Promise((_, reject) => {
          timer = setTimeout(
            () => reject(new Error(`Тест не завершился за ${perTestTimeoutMs} мс`)),
            perTestTimeoutMs,
          );
        });
        await Promise.race([Promise.resolve().then(() => item.fn()), timeout]);
        clearTimeout(timer);
        results.push({
          name: item.name,
          passed: true,
          durationMs: Math.round(performance.now() - testStarted),
        });
      } catch (error) {
        results.push({
          name: item.name,
          passed: false,
          error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
          durationMs: Math.round(performance.now() - testStarted),
        });
      }
    }

    if (registered.length === 0) {
      results.push({ name: "Проверка тестов", passed: false, error: "В задаче не зарегистрировано ни одного теста" });
    }
  } catch (error) {
    const stack = error instanceof Error && error.stack ? `\n${error.stack.split("\n").slice(0, 4).join("\n")}` : "";
    results.push({
      name: "Загрузка решения",
      passed: false,
      error: error instanceof Error ? `${error.name}: ${error.message}${stack}` : String(error),
    });
  } finally {
    console.log = original.log;
    console.warn = original.warn;
    console.error = original.error;
    console.info = original.info;
  }

  self.postMessage({
    type: "done",
    runId,
    results,
    logs: logs.slice(0, 60),
    durationMs: Math.round(performance.now() - startedAt),
  });
};
