import { eq } from "drizzle-orm";
import { db } from "@/db";
import { appSettings } from "@/db/schema";

/** The setting that marks the sample shop. */
export const SAMPLE_KEY = "sample";

/** Is this the sample shop? */
export async function isSampleShop(): Promise<boolean> {
  const row = await db.query.appSettings.findFirst({ where: eq(appSettings.key, SAMPLE_KEY) });
  return row?.value === true;
}

/** Sign-in details of the sample shop's team (sample data only, shown on screen). */
export const SAMPLE_PASSWORD = "demo-password-123";
export const SAMPLE_TEAM = [
  { name: "Casey", role: "owner", pin: "1234" },
  { name: "Maya", role: "manager", pin: "2222" },
  { name: "Leo", role: "lead", pin: "3333" },
  { name: "Ana", role: "staff", pin: "4444" },
  { name: "Pat", role: "bookkeeper", pin: "5555" },
] as const;
