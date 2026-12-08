"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { ArrowLeft, Delete } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import type { Role } from "@/db/schema";
import { Button, cn, Field, inputClass } from "@/components/ui";
import { signInAsDemoPerson, signInWithPassword, signInWithPin } from "@/lib/auth/actions";
import { ROLE_LABELS } from "@/lib/auth/permissions";

type Person = { id: string; name: string; role: Role; pinLength?: number | null };

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function LoginScreen({ people, next, demo = false }: { people: Person[]; next?: string; demo?: boolean }) {
  const t = useT();
  const [mode, setMode] = useState<"people" | "password">(people.length ? "people" : "password");
  const [person, setPerson] = useState<Person | null>(null);
  const [pin, setPinState] = useState("");
  // Mirrors `pin` so a fast Enter after typing sees the latest digits.
  const pinRef = useRef("");
  const setPin = (next: string | ((p: string) => string)) => {
    pinRef.current = typeof next === "function" ? next(pinRef.current) : next;
    setPinState(pinRef.current);
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submitPin(value = pinRef.current) {
    if (!person || value.length < 4) return;
    setError(null);
    startTransition(async () => {
      const res = await signInWithPin(person.id, value, next);
      // Success redirects; we only get here on failure.
      if (res && !res.ok) {
        setError(res.error);
        setPin("");
      }
    });
  }

  function press(d: string) {
    if (pending) return;
    setError(null);
    setPin((p) => (p.length < 6 ? p + d : p));
    // Sign in as soon as the PIN is complete, without pressing Go.
    if (person?.pinLength && pinRef.current.length === person.pinLength) submitPin(pinRef.current);
  }

  if (mode === "password") {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          startTransition(async () => {
            const res = await signInWithPassword(email, password, next);
            if (res && !res.ok) setError(res.error);
          });
        }}
      >
        <Field label={t("Email")}>
          <input
            className={inputClass}
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
            required
          />
        </Field>
        <Field label={t("Password")}>
          <input
            className={inputClass}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"><Tr text={error} /></p>}
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={pending}>
          {pending ? <Tr text={"Signing in…"} /> : <Tr text={"Sign in"} />}
        </Button>
        {people.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMode("people");
              setError(null);
            }}
            className="w-full text-center text-sm font-medium text-brand-700 hover:underline"
          ><Tr text={"Sign in with a PIN instead"} /></button>
        )}
      </form>
    );
  }

  if (!person) {
    return (
      <div>
        {demo ? (
          <div className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-950 ring-1 ring-amber-200">
            <p className="font-semibold"><Tr text={"Welcome to the Shop OS demo"} /></p>
            <p><Tr text={"Pick anyone to look around a sample coffee shop. No PIN needed. Casey, the owner, sees everything; the others show what each role sees."} /></p>
          </div>
        ) : (
          <p className="mb-3 text-sm text-stone-600"><Tr text={"Tap your name."} /></p>
        )}
        {demo && error && <p className="mb-3 text-sm text-red-700">{error}</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {people.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={demo && pending}
                onClick={() => {
                  if (demo) {
                    setError(null);
                    startTransition(async () => {
                      const res = await signInAsDemoPerson(p.id, next);
                      if (res && !res.ok) setError(t(res.error));
                    });
                    return;
                  }
                  setPerson(p);
                  setPin("");
                  setError(null);
                }}
                className="flex w-full flex-col items-center gap-2 rounded-xl bg-stone-50 p-4 ring-1 ring-stone-200 hover:bg-brand-50 hover:ring-brand-300"
              >
                <span className="flex size-12 items-center justify-center rounded-full bg-brand-800 text-lg font-semibold text-white">
                  {initials(p.name)}
                </span>
                <span className="text-center">
                  <span className="block font-medium text-stone-900">{p.name}</span>
                  <span className="block text-xs text-stone-500"><Tr text={ROLE_LABELS[p.role]} /></span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => setMode("password")}
          className="mt-5 w-full text-center text-sm font-medium text-brand-700 hover:underline"
        ><Tr text={"Sign in with email and password"} /></button>
      </div>
    );
  }

  return (
    <div
      onKeyDown={(e) => {
        if (/^\d$/.test(e.key)) press(e.key);
        else if (e.key === "Backspace") setPin((p) => p.slice(0, -1));
        else if (e.key === "Enter") submitPin();
      }}
      tabIndex={-1}
      ref={(el) => el?.focus()}
      className="outline-none"
    >
      <button
        type="button"
        onClick={() => setPerson(null)}
        className="mb-4 flex items-center gap-1 text-sm font-medium text-stone-600 hover:text-stone-900"
      >
        <ArrowLeft className="size-4" />{" "}<Tr text={"Not {name}?"} vars={{ name: person.name }} /></button>
      <p className="text-center text-lg font-medium text-stone-900"><Tr text={"Hi {name}, enter your PIN"} vars={{ name: person.name.split(" ")[0] }} /></p>
      <div className="my-5 flex justify-center gap-3" aria-label={t("{n} digits entered", { n: pin.length })}>
        {Array.from({ length: Math.max(4, pin.length) }, (_, i) => (
          <span
            key={i}
            className={cn("size-4 rounded-full", i < pin.length ? "bg-brand-800" : "bg-stone-200")}
          />
        ))}
      </div>
      {error && <p className="mb-3 text-center text-sm text-red-700"><Tr text={error} /></p>}
      <div className="mx-auto grid max-w-xs grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => press(d)}
            className="h-16 rounded-xl bg-stone-100 text-2xl font-semibold text-stone-900 hover:bg-stone-200 active:bg-stone-300"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          aria-label={t("Delete")}
          onClick={() => setPin((p) => p.slice(0, -1))}
          className="flex h-16 items-center justify-center rounded-xl text-stone-500 hover:bg-stone-100"
        >
          <Delete className="size-6" />
        </button>
        <button
          type="button"
          onClick={() => press("0")}
          className="h-16 rounded-xl bg-stone-100 text-2xl font-semibold text-stone-900 hover:bg-stone-200 active:bg-stone-300"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => submitPin()}
          disabled={pin.length < 4 || pending}
          className="h-16 rounded-xl bg-brand-800 text-base font-semibold text-white hover:bg-brand-900 disabled:opacity-40"
        >
          {pending ? "…" : <Tr text={"Go"} />}
        </button>
      </div>
    </div>
  );
}
