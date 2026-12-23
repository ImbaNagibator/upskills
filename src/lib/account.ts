import { translate, type Locale } from "./i18n";

export type AuthProvider = "github" | "email" | "other";

export type AuthUserLike = {
  id: string;
  email?: string | null;
  app_metadata?: Record<string, unknown> | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: Array<{ provider?: string | null } | null> | null;
};

export type AccountIdentity = {
  id: string;
  email: string | null;
  provider: AuthProvider;
  providerLabel: string;
  userName: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  displayName: string;
  initials: string;
};

function readString(record: Record<string, unknown> | null | undefined, keys: string[]): string | null {
  if (!record) return null;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
  }
  return null;
}

function normalizeProvider(value: string | null): AuthProvider {
  if (!value) return "other";
  const normalized = value.toLowerCase();
  if (normalized.includes("github")) return "github";
  if (normalized.includes("email")) return "email";
  return "other";
}

function initialsFromText(text: string): string {
  const cleaned = text.replace(/^@/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (!cleaned) return "";
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return (words[0] ?? "").slice(0, 2).toUpperCase();
}

function makeInitials(args: {
  fullName: string | null;
  userName: string | null;
  email: string | null;
  provider: AuthProvider;
}): string {
  const { fullName, userName, email, provider } = args;
  if (fullName) {
    const fromFullName = initialsFromText(fullName);
    if (fromFullName) return fromFullName;
  }
  if (provider === "github" && userName) {
    const fromUserName = initialsFromText(userName);
    if (fromUserName) return fromUserName;
  }
  if (email) {
    const localPart = email.split("@")[0] ?? email;
    const fromEmail = initialsFromText(localPart);
    if (fromEmail) return fromEmail;
  }
  if (userName) {
    const fromUserName = initialsFromText(userName);
    if (fromUserName) return fromUserName;
  }
  return "U";
}

/**
 * Превращает пользователя Supabase Auth в безопасное для UI описание аккаунта.
 * Никакие поля не считаются гарантированно присутствующими: GitHub может скрывать email,
 * а вход по magic link не имеет user_name/avatar.
 */
export function getAccountIdentity(
  user: AuthUserLike | null | undefined,
  locale: Locale = "ru",
): AccountIdentity | null {
  if (!user || typeof user.id !== "string") return null;

  const metadata = user.user_metadata ?? {};
  const appMetadata = user.app_metadata ?? {};
  const identityProvider = user.identities?.find(
    (identity) => identity && typeof identity.provider === "string" && identity.provider.trim().length > 0,
  )?.provider;
  const provider = normalizeProvider(
    readString(appMetadata, ["provider"]) ?? (identityProvider ? identityProvider.trim() : null),
  );

  const accountLabel = translate(locale, "Аккаунт");
  const providerLabel = provider === "github" ? "GitHub" : provider === "email" ? "Email" : accountLabel;

  const userName = readString(metadata, ["user_name", "preferred_username", "login"]);
  const fullName = readString(metadata, ["full_name", "name"]);
  const email = readString(user, ["email"]) ?? readString(metadata, ["email"]);
  const avatarUrl = readString(metadata, ["avatar_url", "picture"]);

  const displayName =
    provider === "github"
      ? userName
        ? `@${userName}`
        : fullName ?? email ?? "GitHub"
      : email ?? fullName ?? (userName ? `@${userName}` : null) ?? accountLabel;

  return {
    id: user.id,
    email,
    provider,
    providerLabel,
    userName,
    fullName,
    avatarUrl,
    displayName,
    initials: makeInitials({ fullName, userName, email, provider }),
  };
}
