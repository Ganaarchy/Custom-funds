import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";

function authorized(req: Request): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  const header = req.headers.get("authorization") ?? "";
  const given = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!secret || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** POST /api/revalidate with `Authorization: Bearer $REVALIDATE_SECRET`. Called by the ingest job after new data lands. */
export async function POST(req: Request) {
  if (!authorized(req)) return Response.json({ ok: false }, { status: 401 });
  revalidatePath("/[locale]", "layout");
  return Response.json({ ok: true, revalidated: "/[locale]", at: new Date().toISOString() });
}
