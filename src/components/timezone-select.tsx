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
  // This device's zone (and the one already chosen) first, so the usual pick is at the top.
  const device = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const top = [...new Set([device, value])].filter((tz) => tz && !COMMON.includes(tz));
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      {top.length > 0 && (
        <optgroup label={t("This device")}>
          {top.map((tz) => (
            <option key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </option>
          ))}
        </optgroup>
      )}
      <optgroup label={t("United States")}>
        {COMMON.map((tz) => (
          <option key={tz} value={tz}>
            {tz.replace("_", " ")}
          </option>
        ))}
      </optgroup>
      <optgroup label={t("All timezones")}>
        {all
          .filter((tz) => !COMMON.includes(tz) && !top.includes(tz))
          .map((tz) => (
            <option key={tz} value={tz}>
              {tz.replaceAll("_", " ")}
            </option>
          ))}
      </optgroup>
    </select>
  );
}
