export type FlagEntity = "task" | "vocab" | "phrase" | "pattern";

/**
 * Ключ личной отметки «Важное» для сущностей, кроме вопросов.
 * У вопросов ключом служит сам id вопроса (исторически он же ключ закладки).
 */
export function flagKey(entity: FlagEntity, id: string): string {
  return `${entity}:${id}`;
}
