/** Escapes `%`, `_` and `\` so text matches itself in `LIKE` / `ILIKE`. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}
