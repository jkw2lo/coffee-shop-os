import { asc } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { locations } from "@/db/schema";

import { LOCATIONS_TAG } from "@/lib/tags";

/**
 * The shop's locations. Most shops have one; the location switcher only
 * appears when there are two or more (up to five are supported).
 */
export async function getLocations() {
  "use cache";
  cacheLife("max");
  cacheTag(LOCATIONS_TAG);
  const rows = await db
    .select({ id: locations.id, name: locations.name })
    .from(locations)
    .orderBy(asc(locations.createdAt));
  return rows.length ? rows : [{ id: "default", name: "My shop" }];
}
