/** Runs once when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { db } = await import("@/db");
    const { locations } = await import("@/db/schema");
    const { setCurrency } = await import("@/core/currency");
    const [loc] = await db.select({ currency: locations.currency }).from(locations).limit(1);
    if (loc) setCurrency(loc.currency);
  } catch {
    // No database yet (first run): prices show in dollars until setup.
  }
}
