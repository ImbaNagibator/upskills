"use client";

import { useLiveQuery } from "dexie-react-hooks";
import clsx from "clsx";
import { Star } from "lucide-react";
import { getDb, toggleImportant } from "@/lib/db";
import { useT } from "@/components/i18n-provider";

type ImportantButtonProps = {
  itemKey: string;
  /** Компактная иконка без подписи — для панелей инструментов и карточек. */
  compact?: boolean;
  className?: string;
};

export function ImportantButton({ itemKey, compact = false, className }: ImportantButtonProps) {
  const t = useT();
  const record = useLiveQuery(() => getDb().bookmarks.get(itemKey), [itemKey], undefined);
  const active = record?.important === 1;

  return (
    <button
      type="button"
      onClick={() => void toggleImportant(itemKey)}
      aria-pressed={active}
      aria-label={active ? t("Убрать из важного") : t("Отметить важным")}
      title={active ? t("Убрать из важного") : t("Отметить как важное или трудное для себя")}
      className={clsx(
        compact ? "btn btn-ghost !h-9 !w-9 !p-0" : "btn btn-secondary btn-sm",
        active && (compact ? "!bg-warn-soft !text-warn" : "!border-warn/40 !bg-warn-soft !text-fg"),
        className,
      )}
    >
      <Star size={compact ? 17 : 14} className={active ? "fill-current" : ""} />
      {!compact && <span>{active ? t("Важное") : t("Отметить важным")}</span>}
    </button>
  );
}
