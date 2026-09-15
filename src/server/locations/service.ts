import { asc, eq } from "drizzle-orm";

import { getDb } from "@/db/client";
import { farmLocations } from "@/db/schema";
import { DEFAULT_FARM_ID } from "@/lib/constants/farm";

export async function listLocations(farmId = DEFAULT_FARM_ID) {
  const db = getDb();
  return db
    .select()
    .from(farmLocations)
    .where(eq(farmLocations.farmId, farmId))
    .orderBy(asc(farmLocations.sortOrder), asc(farmLocations.name))
    .all();
}

export async function createLocation(input: {
  name: string;
  code?: string;
  description?: string;
  farmId?: string;
}) {
  const db = getDb();
  const id = crypto.randomUUID();
  await db.insert(farmLocations).values({
    id,
    farmId: input.farmId ?? DEFAULT_FARM_ID,
    name: input.name.trim(),
    code: input.code?.trim() || null,
    description: input.description?.trim() || null,
  });
  return id;
}

export async function updateLocation(
  id: string,
  input: { name?: string; code?: string; description?: string; isActive?: boolean },
) {
  const db = getDb();
  await db
    .update(farmLocations)
    .set({
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.code !== undefined ? { code: input.code.trim() || null } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() || null } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      updatedAt: new Date().toISOString(),
    })
    .where(eq(farmLocations.id, id));
}
