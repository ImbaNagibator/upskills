"use client";

import { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { LogIn, Mail } from "lucide-react";
import { useSync, type SyncStatus } from "@/components/sync-provider";
import { useI18n } from "@/components/i18n-provider";
import type { AccountIdentity } from "@/lib/account";

export function GithubMark({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.7 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.43-2.69 5.4-5.25 5.69.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

export function AccountAvatar({ identity, size = 36 }: { identity: AccountIdentity; size?: number }) {
  const [imageFailed, setImageFailed] = useState(false);
  const showImage = Boolean(identity.avatarUrl) && !imageFailed;

  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {showImage ? (
        <span className="relative inline-flex h-full w-full overflow-visible rounded-full ring-1 ring-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={identity.avatarUrl ?? ""}
            alt=""
            width={size}
            height={size}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="h-full w-full rounded-full object-cover"
          />
          {identity.provider === "github" && (
            <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-surface bg-ink text-ink-fg">
              <GithubMark size={9} />
            </span>
          )}
        </span>
      ) : (
        <span
          className={clsx(
            "flex h-full w-full items-center justify-center rounded-full ring-1 ring-line",
            identity.provider === "github" && "bg-ink text-ink-fg",
            identity.provider === "email" && "bg-accent-soft text-fg",
            identity.provider === "other" && "bg-surface-2 text-[11px] font-bold text-fg",
          )}
        >
          {identity.provider === "github" ? (
            <GithubMark size={Math.round(size * 0.56)} />
          ) : identity.provider === "email" ? (
            <Mail size={Math.round(size * 0.46)} />
          ) : (
            identity.initials
          )}
        </span>
      )}
    </span>
  );
}

const STATUS_TEXT: Record<SyncStatus, string> = {
  disabled: "Синхронизация не настроена",
  "signed-out": "Вход не выполнен",
  idle: "Ожидает синхронизации",
  syncing: "Синхронизация…",
  synced: "Синхронизировано",
  error: "Ошибка синхронизации",
};

function statusDotClass(status: SyncStatus): string {
  switch (status) {
    case "synced":
      return "bg-good";
    case "syncing":
      return "animate-pulse-soft bg-info";
    case "error":
      return "bg-bad";
    case "idle":
      return "bg-warn";
    default:
      return "bg-faint";
  }
}

type AccountBadgeProps = {
  variant: "sidebar" | "mobile";
};

/**
 * Постоянный индикатор аккаунта: показывает, что пользователь вошёл, через какой провайдер
 * и синхронизирован ли прогресс. Клик ведёт в Настройки → Синхронизация.
 */
export function AccountBadge({ variant }: AccountBadgeProps) {
  const { configured, user, status } = useSync();
  const { t } = useI18n();

  // Локальная сборка без Supabase: индикатор не нужен.
  if (!configured) return null;

  const href = "/settings/#sync";

  if (!user) {
    if (variant === "mobile") {
      return (
        <Link
          href={href}
          aria-label={t("Войти в аккаунт")}
          title={t("Войти в аккаунт")}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-line-strong hover:text-fg"
        >
          <LogIn size={17} />
        </Link>
      );
    }
    return (
      <Link
        href={href}
        className="flex items-center gap-2.5 rounded-xl border border-dashed border-line-strong px-3 py-2.5 text-muted transition-colors hover:border-line-strong hover:bg-surface-2 hover:text-fg"
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg">
          <LogIn size={16} />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-fg">{t("Войти в аккаунт")}</span>
          <span className="block text-[11px]">{t("синхронизация устройств")}</span>
        </span>
      </Link>
    );
  }

  const statusText = t(STATUS_TEXT[status]);
  const account = `${user.displayName}${user.email && user.email !== user.displayName ? ` · ${user.email}` : ""}`;
  const title = t("{account} — {status}. Открыть настройки синхронизации", {
    account,
    status: statusText,
  });
  const ariaLabel = t("Вы вошли как {name}. {status}. Открыть настройки синхронизации", {
    name: user.displayName,
    status: statusText,
  });

  if (variant === "mobile") {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        title={title}
        className="relative flex h-9 w-9 items-center justify-center rounded-full transition-transform active:scale-95"
      >
        <AccountAvatar identity={user} size={32} />
        <span
          className={clsx(
            "absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-bg",
            statusDotClass(status),
          )}
          aria-hidden="true"
        />
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      title={title}
      className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 transition-colors hover:border-line-strong hover:bg-surface-2"
    >
      <AccountAvatar identity={user} size={36} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-fg">{user.displayName}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted">
          <span className={clsx("h-1.5 w-1.5 shrink-0 rounded-full", statusDotClass(status))} aria-hidden="true" />
          <span className="truncate">{statusText}</span>
        </span>
      </span>
    </Link>
  );
}
