import { cookies, headers } from "next/headers";
import { cache } from "react";
import { getSessionUser } from "@/lib/auth/session";
import { isLocale, LOCALE_COOKIE, localeFromHeader, type Locale } from "./config";
import { translator } from "./translate";

/** The signed-in person's language, else this device's choice, else the browser's. */
export const getLocale = cache(async (): Promise<Locale> => {
  const user = await getSessionUser();
  if (user?.locale && isLocale(user.locale)) return user.locale;
  const cookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(cookie)) return cookie;
  return localeFromHeader((await headers()).get("accept-language"));
});

export async function getT() {
  return translator(await getLocale());
}
