const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Accept only well-formed ISO dates from the query string; anything else is ignored. */
export function isoParam(v: string | string[] | null | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && ISO.test(s) && !Number.isNaN(Date.parse(s)) ? s : undefined;
}

export function pageParam(v: string | string[] | null | undefined): number {
  const n = Number(Array.isArray(v) ? v[0] : v);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
