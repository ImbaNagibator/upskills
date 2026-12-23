import assert from "node:assert/strict";
import { getAccountIdentity } from "../src/lib/account";

// GitHub с публичным email, аватаром и username.
const github = getAccountIdentity({
  id: "u-1",
  email: "dev@example.com",
  app_metadata: { provider: "github", providers: ["github"] },
  user_metadata: {
    user_name: "imba",
    preferred_username: "imba",
    full_name: "Dima Zhuk",
    avatar_url: "https://avatars.githubusercontent.com/u/1?v=4",
  },
});
assert.ok(github);
assert.equal(github.provider, "github");
assert.equal(github.providerLabel, "GitHub");
assert.equal(github.displayName, "@imba");
assert.equal(github.email, "dev@example.com");
assert.equal(github.avatarUrl, "https://avatars.githubusercontent.com/u/1?v=4");
assert.equal(github.initials, "DZ");

// GitHub со скрытым email и без username — fallback на full_name/email.
const hiddenEmail = getAccountIdentity({
  id: "u-2",
  email: null,
  app_metadata: { provider: "github" },
  user_metadata: { user_name: "octocat", avatar_url: "https://example.com/a.png" },
});
assert.ok(hiddenEmail);
assert.equal(hiddenEmail.displayName, "@octocat");
assert.equal(hiddenEmail.email, null);
assert.equal(hiddenEmail.initials, "OC");

// Вход по email (magic link): без username/аватара, показываем почту и инициалы.
const emailLogin = getAccountIdentity({
  id: "u-3",
  email: "student@example.com",
  app_metadata: { provider: "email" },
  user_metadata: {},
});
assert.ok(emailLogin);
assert.equal(emailLogin.provider, "email");
assert.equal(emailLogin.providerLabel, "Email");
assert.equal(emailLogin.displayName, "student@example.com");
assert.equal(emailLogin.avatarUrl, null);
assert.equal(emailLogin.initials, "ST");
assert.equal(emailLogin.initials.length, 2);

// Провайдер только в identities + экранирование отсутствующих полей.
const fallback = getAccountIdentity({
  id: "u-4",
  email: undefined,
  app_metadata: {},
  user_metadata: {},
  identities: [{ provider: "github" }, { provider: "email" }],
});
assert.ok(fallback);
assert.equal(fallback.provider, "github");
assert.equal(fallback.displayName, "GitHub");
assert.equal(fallback.initials, "U");

// Другой провайдер и полностью пустой пользователь.
const other = getAccountIdentity({
  id: "u-5",
  app_metadata: { provider: "google" },
  user_metadata: { name: "Ada Lovelace" },
});
assert.ok(other);
assert.equal(other.provider, "other");
assert.equal(other.providerLabel, "Аккаунт");
assert.equal(other.displayName, "Ada Lovelace");
assert.equal(other.initials, "AL");

assert.equal(getAccountIdentity(null), null);
assert.equal(getAccountIdentity(undefined), null);
// Некорректные типы в metadata не должны ломать нормализацию.
const dirty = getAccountIdentity({
  id: "u-6",
  email: "x@example.com",
  app_metadata: { provider: 42 },
  user_metadata: { user_name: 123, full_name: ["bad"], avatar_url: { url: "x" } },
});
assert.ok(dirty);
assert.equal(dirty.provider, "other");
assert.equal(dirty.userName, null);
assert.equal(dirty.fullName, null);
assert.equal(dirty.avatarUrl, null);
assert.equal(dirty.displayName, "x@example.com");

console.log("Account identity helpers: OK (github, email, hidden email, fallback, dirty metadata)");
