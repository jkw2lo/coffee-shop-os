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
    .select({ id: locations.id, name: locations.name, timezone: locations.timezone })
    .from(locations)
    .orderBy(asc(locations.createdAt));
  return rows.length
    ? rows
    : [{ id: "default", name: "My shop", timezone: "America/New_York" }];
}

/** The main location's timezone; decides what "today" means for checklists. */
export async function getShopTimezone(): Promise<string> {
  const [main] = await getLocations();
  return main.timezone;
}

/** The location stock, counts and orders belong to (single-location first). */
export async function getMainLocation(): Promise<{ id: string; name: string; timezone: string }> {
  const [main] = await getLocations();
  return main;
}
