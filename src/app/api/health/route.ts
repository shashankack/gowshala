import { sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { getFarmTimezone } from "@/lib/env/runtime";
import { getR2 } from "@/server/storage/r2";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const db = getDb();
    await db.run(sql`select 1`);

    let r2Ok = false;
    try {
      const r2 = getR2();
      // Binding works if list succeeds (empty bucket is fine).
      await r2.list({ limit: 1 });
      r2Ok = true;
    } catch {
      r2Ok = false;
    }

    return Response.json({
      status: "ok",
      online: true,
      timestamp,
      timezone: getFarmTimezone(),
      checks: {
        d1: true,
        r2: r2Ok,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    return Response.json(
      {
        status: "error",
        online: false,
        timestamp,
        error: message,
      },
      { status: 503 },
    );
  }
}
