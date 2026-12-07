"use client";

import { Compass, Database, LogOut, Palette, Rocket, Settings, Sparkles, Timer, UsersRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/db/schema";
import { LanguagePicker } from "@/components/language-picker";
import { cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import { signOut } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/auth/permissions";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function UserMenuButton({
  variant,
  name,
  role,
  canOpenSettings,
  canSetUp,
  canSeeData,
}: {
  variant: "sidebar" | "header";
  name: string;
  role: Role;
  canOpenSettings: boolean;
  canSetUp: boolean;
  canSeeData: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const sidebar = variant === "sidebar";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "flex items-center gap-2.5 rounded-lg text-left",
          sidebar ? "w-full px-3 py-2 hover:bg-white/5" : "p-1 hover:bg-stone-100",
        )}
      >
        <span
          className={cn(
            "flex shrink-0 items-center justify-center rounded-full font-semibold",
            sidebar ? "size-8 bg-brand-400 text-sm text-brand-950" : "size-8 bg-brand-800 text-xs text-white",
          )}
        >
          {initials(name)}
        </span>
        {sidebar && (
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-medium text-white">{name}</span>
            <span className="block text-xs text-brand-200/70">{t(ROLE_LABELS[role])}</span>
          </span>
        )}
      </button>
      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-50 w-64 overflow-hidden rounded-xl bg-white py-1 text-sm shadow-xl ring-1 ring-stone-200",
            sidebar ? "bottom-full left-0 mb-2" : "top-full right-0 mt-2",
          )}
        >
          <div className="border-b border-stone-100 px-3 py-2">
            <p className="font-medium text-stone-900">{name}</p>
            <p className="text-xs text-stone-500">{t(ROLE_LABELS[role])}</p>
          </div>
          {canSetUp && (
            <Link
              role="menuitem"
              href="/start"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
            >
              <Rocket className="size-4" /> {t("Getting started")}
            </Link>
          )}
          <Link
            role="menuitem"
            href="/timeclock"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
          >
            <Timer className="size-4" /> {t("Time clock")}
          </Link>
          <Link
            role="menuitem"
            href="/appearance"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
          >
            <Palette className="size-4" /> {t("Appearance")}
          </Link>
          <Link
            role="menuitem"
            href="/welcome"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
          >
            <Compass className="size-4" /> {t("Tour of the app")}
          </Link>
          {canSetUp && (
            <Link
              role="menuitem"
              href="/assistant"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
            >
              <Sparkles className="size-4" /> {t("AI helper")}
            </Link>
          )}
          {canSeeData && (
            <Link
              role="menuitem"
              href="/data"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
            >
              <Database className="size-4" /> {t("Data & exports")}
            </Link>
          )}
          {canOpenSettings && (
            <>
              <Link
                role="menuitem"
                href="/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
              >
                <Settings className="size-4" /> {t("Shop settings")}
              </Link>
              <Link
                role="menuitem"
                href="/settings/team"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-stone-700 hover:bg-stone-50"
              >
                <UsersRound className="size-4" /> {t("Team")}
              </Link>
            </>
          )}
          <div className="border-t border-stone-100 px-3 py-2">
            <LanguagePicker />
          </div>
          <form action={signOut}>
            <button
              role="menuitem"
              type="submit"
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-stone-700 hover:bg-stone-50"
            >
              <LogOut className="size-4" /> {t("Switch user / sign out")}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
