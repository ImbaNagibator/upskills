export function normalizeSearch(value: string): string {
  return value.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ").trim();
}

export function tokenizeQuery(query: string): string[] {
  return normalizeSearch(query)
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean);
}

/**
 * Возвращает оценку релевантности (0 — не подходит). Все токены запроса
 * должны встретиться хотя бы в одном из полей.
 */
export function matchScore(fields: Array<{ text: string; weight: number }>, query: string): number {
  const tokens = tokenizeQuery(query);
  if (tokens.length === 0) return 1;
  const normalized = fields.map((field) => ({
    text: normalizeSearch(field.text),
    weight: field.weight,
  }));
  let score = 0;
  for (const token of tokens) {
    let best = 0;
    for (const field of normalized) {
      if (!field.text.includes(token)) continue;
      const startsWithWord = new RegExp(`(^|[^a-zа-я0-9])${escapeRegExp(token)}`).test(field.text);
      const fieldScore = field.weight * (field.text.startsWith(token) ? 2 : startsWithWord ? 1.4 : 1);
      if (fieldScore > best) best = fieldScore;
    }
    if (best === 0) return 0;
    score += best;
  }
  return score;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
