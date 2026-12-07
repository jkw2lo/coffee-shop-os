import type { Season } from "@/db/schema";

export type Hemisphere = "north" | "south";
export const SEASON_LABELS: Record<Season, string> = {
  "all-year": "All year",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
  winter: "Winter",
  custom: "Special",
};

export type WeatherSeason = Exclude<Season, "all-year" | "custom">;

const SOUTH = [
  /^Australia\//,
  /^Antarctica\//,
  /^Pacific\/(Auckland|Chatham|Fiji|Noumea|Tongatapu|Efate)$/,
  /^America\/(Sao_Paulo|Santiago|Montevideo|Asuncion|Punta_Arenas|Argentina\/.+|Buenos_Aires)$/,
  /^Africa\/(Johannesburg|Maputo|Harare|Windhoek|Gaborone|Maseru|Mbabane|Lusaka|Blantyre)$/,
  /^Indian\/(Mauritius|Reunion|Antananarivo)$/,
];

export function hemisphereFor(timeZone: string): Hemisphere {
  return SOUTH.some((re) => re.test(timeZone)) ? "south" : "north";
}

const NORTH_BY_MONTH: WeatherSeason[] = [
  "winter", "winter", "spring", "spring", "spring", "summer",
  "summer", "summer", "fall", "fall", "fall", "winter",
];
const FLIP: Record<WeatherSeason, WeatherSeason> = { winter: "summer", summer: "winter", spring: "fall", fall: "spring" };
const ORDER: WeatherSeason[] = ["spring", "summer", "fall", "winter"];

/** The season on a shop-local "YYYY-MM-DD" date. */
export function seasonOf(date: string, hemisphere: Hemisphere): WeatherSeason {
  const s = NORTH_BY_MONTH[Number(date.slice(5, 7)) - 1];
  return hemisphere === "north" ? s : FLIP[s];
}

export function nextSeason(s: WeatherSeason): WeatherSeason {
  return ORDER[(ORDER.indexOf(s) + 1) % 4];
}

/** First month (1-12) of each season in the northern hemisphere. */
const NORTH_START: Record<WeatherSeason, number> = { spring: 3, summer: 6, fall: 9, winter: 12 };

const pad = (n: number) => String(n).padStart(2, "0");
const lastDay = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Suggested dates for a seasonal menu: the next time that season starts on or after `today`. */
export function seasonDates(season: WeatherSeason, today: string, hemisphere: Hemisphere) {
  const startMonth = hemisphere === "north" ? NORTH_START[season] : NORTH_START[FLIP[season]];
  let year = Number(today.slice(0, 4));
  const endMonthRaw = startMonth + 2;
  const endOf = (y: number) => {
    const em = ((endMonthRaw - 1) % 12) + 1;
    const ey = endMonthRaw > 12 ? y + 1 : y;
    return `${ey}-${pad(em)}-${pad(lastDay(ey, em))}`;
  };
  // If we're inside this season now, use the current one; else the next one.
  if (endOf(year - 1) >= today) year -= 1;
  else if (endOf(year) < today) year += 1;
  return { startsOn: `${year}-${pad(startMonth)}-01`, endsOn: endOf(year) };
}

export type MenuStatus = "live" | "upcoming" | "ended" | "off";

export function menuStatus(m: { active: boolean; startsOn: string | null; endsOn: string | null }, today: string): MenuStatus {
  if (!m.active) return "off";
  if (m.startsOn && today < m.startsOn) return "upcoming";
  if (m.endsOn && today > m.endsOn) return "ended";
  return "live";
}
