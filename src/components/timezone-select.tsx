"use client";

import { useT } from "@/i18n/client";
import { inputClass } from "@/components/ui";

const COMMON = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Phoenix",
  "America/Los_Angeles",
  "America/Anchorage",
  "Pacific/Honolulu",
];

export function TimezoneSelect({ value, onChange }: { value: string; onChange: (tz: string) => void }) {
  const t = useT();
  const all = Intl.supportedValuesOf("timeZone");
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <optgroup label={t("United States")}>
        {COMMON.map((tz) => (
          <option key={tz} value={tz}>
            {tz.replace("_", " ")}
          </option>
        ))}
      </optgroup>
      <optgroup label={t("All timezones")}>
        {all
          .filter((tz) => !COMMON.includes(tz))
          .map((tz) => (
            <option key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </option>
          ))}
      </optgroup>
    </select>
  );
}
