"use client";

import { Search, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";

export type PickOption = {
  value: string;
  label: string;
  group?: string;
  /** Always listed, whatever is typed (e.g. "+ Add a new item…"). */
  always?: boolean;
};

/**
 * A search-as-you-type picker for long lists (items, recipes). Faster than a
 * long dropdown on a tablet: tap, type a few letters, tap the match.
 */
export function SearchPick({
  options,
  groups,
  value,
  onChange,
  placeholder,
  label,
  floating,
  className,
  disabled,
}: {
  options: PickOption[];
  /** Group names in display order (already translated or translatable). */
  groups?: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  /** Float the list above the page, for pickers inside scrolling tables. */
  floating?: boolean;
  className?: string;
  disabled?: boolean;
}) {
  const t = useT();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const selected = options.find((o) => o.value === value);
  const [place, setPlace] = useState<{ left: number; top: number; width: number } | null>(null);

  useEffect(() => {
    if (!open || !floating) return;
    const measure = () => {
      const r = input.current?.getBoundingClientRect();
      if (r) setPlace({ left: r.left, top: r.bottom + 4, width: Math.max(r.width, 240) });
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [open, floating]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? options.filter((o) => o.always || o.label.toLowerCase().includes(q)) : options;
    const order = groups ?? [...new Set(list.map((o) => o.group ?? ""))];
    return order.flatMap((g) => list.filter((o) => (o.group ?? "") === g)).slice(0, 60);
  }, [options, groups, query]);

  const pick = (o: PickOption) => {
    onChange(o.value);
    setOpen(false);
    setQuery("");
    input.current?.blur();
  };

  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" />
      <input
        ref={input}
        role="combobox"
        aria-label={label}
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && matches[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        disabled={disabled}
        className={cn(inputClass, "pr-9 pl-9")}
        placeholder={placeholder}
        value={open ? query : (selected?.label ?? "")}
        onFocus={() => {
          setOpen(true);
          setQuery("");
          setActive(0);
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, matches.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter" && open && matches[active]) {
            e.preventDefault();
            pick(matches[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
      />
      {value && !open && !disabled && (
        <button
          type="button"
          aria-label={t("Clear")}
          onClick={() => onChange("")}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600"
        >
          <X className="size-4" />
        </button>
      )}
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          style={floating && place ? { position: "fixed", left: place.left, top: place.top, width: place.width } : undefined}
          className={cn(
            "z-30 max-h-72 overflow-y-auto rounded-xl bg-white py-1 text-sm shadow-lg ring-1 ring-stone-200",
            !floating && "absolute mt-1 w-full",
          )}
        >
          {matches.length === 0 && <li className="px-3 py-2.5 text-stone-500">{t("No matches")}</li>}
          {matches.map((o, i) => (
            <li key={o.value} role="presentation">
              {o.group && (i === 0 || matches[i - 1].group !== o.group) && (
                <p className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-stone-400 uppercase">{t(o.group)}</p>
              )}
              <button
                id={`${id}-${i}`}
                type="button"
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(o)}
                className={cn(
                  "block w-full px-3 py-2.5 text-left touch:py-3",
                  i === active ? "bg-brand-50 text-brand-900" : "text-stone-800 hover:bg-stone-50",
                  o.value === value && "font-semibold",
                )}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
