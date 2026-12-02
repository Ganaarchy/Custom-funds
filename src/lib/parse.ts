/** Parsing helpers shared by CSV seeding and the MSE HTML parser. Pure functions. */

export class ParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ParseError";
  }
}

/** "4,076,032.00" → 4076032. Accepts spaces/NBSP, ₮ and MNT suffixes. Throws on anything else. */
export function parseNumber(input: string | number): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input)) throw new ParseError(`Not a finite number: ${input}`);
    return input;
  }
  const cleaned = input.replace(/[\s ,₮]/g, "").replace(/MNT$/i, "");
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) throw new ParseError(`Not a number: "${input}"`);
  return Number(cleaned);
}

function isValidYmd(y: number, m: number, d: number): boolean {
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Accepts "2026-12-01" (MSE) or "12/1/2026" (US-style exports, month first). Returns ISO "YYYY-MM-DD". */
export function parseDate(input: string): string {
  const s = input.trim();
  let y: number, m: number, d: number;
  let match: RegExpMatchArray | null;
  if ((match = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else if ((match = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) {
    [m, d, y] = [Number(match[1]), Number(match[2]), Number(match[3])];
  } else {
    throw new ParseError(`Unrecognised date: "${input}"`);
  }
  if (!isValidYmd(y, m, d)) throw new ParseError(`Invalid calendar date: "${input}"`);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** MSE "ӨДРИЙН ХЯЗГААР" cell: "1253 - 1280" → { low: 1253, high: 1280 }. A single value means low = high. */
export function splitRange(input: string): { low: number; high: number } {
  const parts = input.split(/\s+[-–—]\s+|(?<=\d)[–—](?=\d)|(?<=\d)-(?=\d)/).map((p) => p.trim());
  if (parts.length === 1 && parts[0] !== "") {
    const v = parseNumber(parts[0]!);
    return { low: v, high: v };
  }
  if (parts.length !== 2) throw new ParseError(`Unrecognised range: "${input}"`);
  const a = parseNumber(parts[0]!);
  const b = parseNumber(parts[1]!);
  return { low: Math.min(a, b), high: Math.max(a, b) };
}

export interface DedupeResult<T> {
  rows: T[];
  /** Dates that appeared more than once with identical values (dropped silently). */
  duplicates: string[];
  /** Dates that appeared more than once with different values; the first occurrence is kept. */
  conflicts: { date: string; kept: T; dropped: T }[];
}

/** Keep the first row per date, sorted ascending by date. Used for the NAV table, where MSE repeats some dates. */
export function dedupeByDate<T extends { date: string }>(rows: T[]): DedupeResult<T> {
  const byDate = new Map<string, T>();
  const duplicates: string[] = [];
  const conflicts: DedupeResult<T>["conflicts"] = [];
  for (const row of rows) {
    const existing = byDate.get(row.date);
    if (!existing) {
      byDate.set(row.date, row);
    } else if (JSON.stringify(existing) === JSON.stringify(row)) {
      duplicates.push(row.date);
    } else {
      conflicts.push({ date: row.date, kept: existing, dropped: row });
    }
  }
  const out = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
  return { rows: out, duplicates, conflicts };
}
