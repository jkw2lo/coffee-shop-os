"use client";

import { ArrowLeft, Check, Pause, Play, RotateCcw, Timer, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Mascot } from "@/components/mascot/mascot";
import { StepPhoto } from "@/components/step-photo";
import { cn } from "@/components/ui";
import { useT } from "@/i18n/client";
import type { MascotSettings } from "@/core/mascot";
import { formatTimer, suggestTimer } from "@/core/playbook/timer";

type Step = { id: string; text: string; note: string; photo: string | null; timerSeconds: number | null };
type Guide = { id: string; title: string; summary: string; steps: Step[] };

/** A step's countdown: running (endsAt set) or paused (left set). */
type Clock = { total: number; endsAt: number | null; left: number; rang: boolean };

const stepTimer = (s: Step) => s.timerSeconds ?? suggestTimer(s.text);

/** Three short beeps, so a finished timer is heard across the bar. */
function chime() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((at) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.3);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch {
    // No audio available; the screen still shows the timer is done.
  }
  navigator.vibrate?.([200, 100, 200, 100, 200]);
}

/**
 * Walks through a procedure one full-screen step at a time. Tapping the
 * slide ticks the step off and moves on; timers keep running between steps.
 */
export function StepThrough({ sop, mascot }: { sop: Guide; mascot: MascotSettings | null }) {
  const t = useT();
  const router = useRouter();
  const total = sop.steps.length;
  /** -1 is the intro, `total` is the finish slide. */
  const [index, setIndex] = useState(-1);
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [clocks, setClocks] = useState<Record<string, Clock>>({});
  const [now, setNow] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [finishedAt, setFinishedAt] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const step = index >= 0 && index < total ? sop.steps[index] : null;
  const leftOf = useCallback(
    (c: Clock) => (c.endsAt === null ? c.left : Math.max(0, (c.endsAt - now) / 1000)),
    [now],
  );

  // Tick while any timer runs; ring each one once when it reaches zero.
  const clocksRef = useRef(clocks);
  useEffect(() => {
    clocksRef.current = clocks;
  }, [clocks]);
  const running = Object.values(clocks).some((c) => c.endsAt !== null);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      const at = Date.now();
      setNow(at);
      const finished = Object.entries(clocksRef.current).filter(([, c]) => c.endsAt !== null && c.endsAt <= at);
      if (!finished.length) return;
      chime();
      setClocks((all) => {
        const next = { ...all };
        for (const [id] of finished) next[id] = { ...next[id], endsAt: null, left: 0, rang: true };
        return next;
      });
    }, 250);
    return () => clearInterval(id);
  }, [running]);

  // Keep the tablet awake while the guide is open.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const request = async () => {
      try {
        lock = await (navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<typeof lock> } }).wakeLock?.request("screen") ?? null;
      } catch {
        lock = null;
      }
    };
    request();
    const again = () => document.visibilityState === "visible" && request();
    document.addEventListener("visibilitychange", again);
    return () => {
      document.removeEventListener("visibilitychange", again);
      lock?.release().catch(() => {});
    };
  }, []);

  const goTo = useCallback(
    (i: number) => {
      const next = Math.max(-1, Math.min(total, i));
      const at = Date.now();
      if (next >= 0 && startedAt === 0) setStartedAt(at);
      if (next === total) setFinishedAt(at);
      setIndex(next);
    },
    [total, startedAt],
  );

  /** Ticks off the current step and moves on. */
  const advance = useCallback(() => {
    if (index >= total) return;
    if (step) setDone((d) => new Set(d).add(step.id));
    goTo(index + 1);
  }, [index, total, step, goTo]);

  const back = useCallback(() => {
    if (index <= -1) return;
    const prev = sop.steps[index - 1];
    if (prev) setDone((d) => {
      const n = new Set(d);
      n.delete(prev.id);
      return n;
    });
    goTo(index - 1);
  }, [index, sop.steps, goTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea")) return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        advance();
      } else if (e.key === "ArrowLeft") back();
      else if (e.key === "Escape") router.push(`/playbook/procedures/${sop.id}`);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advance, back, router, sop.id]);

  const startClock = (id: string, seconds: number) => {
    const at = Date.now();
    setNow(at);
    setClocks((all) => {
      const c = all[id];
      const left = c && !c.rang && c.left > 0 ? c.left : seconds;
      return { ...all, [id]: { total: seconds, endsAt: at + left * 1000, left, rang: false } };
    });
  };
  const pauseClock = (id: string) =>
    setClocks((all) => ({ ...all, [id]: { ...all[id], endsAt: null, left: leftOf(all[id]) } }));
  const resetClock = (id: string, seconds: number) =>
    setClocks((all) => ({ ...all, [id]: { total: seconds, endsAt: null, left: seconds, rang: false } }));

  const otherClocks = sop.steps
    .map((s, i) => ({ s, i, c: clocks[s.id] }))
    .filter(({ s, c }) => c && s.id !== step?.id && (c.endsAt !== null || c.rang));

  return (
    <div
      className="relative flex min-h-dvh flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] select-none"
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        swiped.current = false;
      }}
      onTouchEnd={(e) => {
        const start = touch.current;
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.x;
        const dy = e.changedTouches[0].clientY - start.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          swiped.current = true;
          if (dx < 0) advance();
          else back();
        }
      }}
    >
      {/* Top bar: back, progress, exit */}
      <div className="flex items-center gap-3 px-4 pt-4 sm:px-8">
        <button
          type="button"
          onClick={back}
          disabled={index === -1}
          aria-label={t("Previous step")}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15 disabled:opacity-0"
        >
          <ArrowLeft className="size-6" />
        </button>
        <div className="flex min-w-0 flex-1 gap-1.5" aria-hidden="true">
          {sop.steps.map((s, i) => (
            <span
              key={s.id}
              className={cn(
                "h-2 flex-1 rounded-full transition-colors",
                done.has(s.id) ? "bg-brand-300" : i === index ? "bg-white/60" : "bg-white/15",
              )}
            />
          ))}
        </div>
        <Link
          href={`/playbook/procedures/${sop.id}`}
          aria-label={t("Exit")}
          className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/15"
        >
          <X className="size-6" />
        </Link>
      </div>

      {/* Timers still running from other steps */}
      {otherClocks.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 pt-3 sm:px-8">
          {otherClocks.map(({ s, i, c }) => (
            <button
              key={s.id}
              type="button"
              onClick={() => goTo(i)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums",
                c.rang ? "animate-pulse bg-emerald-400 text-emerald-950" : "bg-white/10 text-brand-100",
              )}
            >
              <Timer className="size-4" />
              {t("Step {n}", { n: i + 1 })} · {c.rang ? t("Time's up") : formatTimer(leftOf(c))}
            </button>
          ))}
        </div>
      )}

      {/* The slide: tap anywhere to tick off and go on */}
      <div
        role="button"
        tabIndex={index >= total ? -1 : 0}
        onClick={() => {
          if (swiped.current) {
            swiped.current = false;
            return;
          }
          advance();
        }}
        aria-label={index === -1 ? t("Start") : index >= total ? undefined : t("Done, next step")}
        className={cn(
          "flex flex-1 flex-col items-stretch justify-center px-6 py-8 text-left outline-none sm:px-12",
          index < total && "cursor-pointer",
        )}
      >
        <div className="mx-auto w-full max-w-3xl">
          {index === -1 && (
            <div>
              <p className="mb-3 text-sm font-semibold tracking-widest text-brand-300/80 uppercase">{t("Step by step")}</p>
              <h1 className="text-4xl leading-tight font-semibold text-white sm:text-5xl">{sop.title}</h1>
              {sop.summary && <p className="mt-4 text-xl text-brand-100/80">{sop.summary}</p>}
              <p className="mt-6 text-lg text-brand-200/80">
                {t(total === 1 ? "{n} step" : "{n} steps", { n: total })}
                {(() => {
                  const waits = sop.steps.reduce((sum, s) => sum + (stepTimer(s) ?? 0), 0);
                  return waits ? ` · ${t("{time} of timers", { time: formatTimer(waits) })}` : "";
                })()}
              </p>
              <p className="mt-10 inline-flex items-center gap-2 rounded-2xl bg-brand-300 px-6 py-4 text-xl font-semibold text-brand-950">
                <Play className="size-6" /> {t("Tap anywhere to start")}
              </p>
            </div>
          )}

          {step && (
            <div>
              <p className="mb-4 text-sm font-semibold tracking-widest text-brand-300/80 uppercase">
                {t("Step {n} of {total}", { n: index + 1, total })}
              </p>
              <p className="text-3xl leading-snug font-semibold text-white sm:text-4xl">{step.text}</p>
              {step.note && (
                <p className="mt-6 rounded-2xl bg-amber-300/15 px-5 py-4 text-lg text-amber-100 ring-1 ring-amber-300/30">{step.note}</p>
              )}
              {step.photo && (
                <div className="mt-6 overflow-hidden rounded-2xl [&_img]:max-h-[38dvh] [&_img]:w-auto [&_img]:rounded-2xl">
                  <StepPhoto name={step.photo} alt={step.text} />
                </div>
              )}
              {stepTimer(step) !== null && (
                <StepClock
                  seconds={stepTimer(step)!}
                  clock={clocks[step.id]}
                  left={clocks[step.id] ? leftOf(clocks[step.id]) : stepTimer(step)!}
                  onStart={() => startClock(step.id, stepTimer(step)!)}
                  onPause={() => pauseClock(step.id)}
                  onReset={() => resetClock(step.id, stepTimer(step)!)}
                />
              )}
              <p className="mt-10 flex items-center gap-2 text-base text-brand-200/60">
                <Check className="size-5" />
                {index === total - 1 ? t("Tap when done to finish") : t("Tap when done for the next step")}
              </p>
            </div>
          )}

          {index >= total && (
            <div className="flex flex-col items-center text-center">
              {mascot && <Mascot settings={mascot} mood="cheer" animated className="mascot-hop mb-4 size-36" title={mascot.name} />}
              <h1 className="text-4xl font-semibold text-white sm:text-5xl">{t("All done!")}</h1>
              <p className="mt-3 text-xl text-brand-100/80">
                {t("{n} steps of {title}", { n: total, title: sop.title })}
                {startedAt && finishedAt > startedAt ? ` · ${formatTimer((finishedAt - startedAt) / 1000)}` : ""}
              </p>
            </div>
          )}
        </div>
      </div>

      {index >= total && (
        <div className="flex flex-wrap justify-center gap-3 px-6 pb-10">
          <button
            type="button"
            onClick={() => {
              setDone(new Set());
              setClocks({});
              setStartedAt(0);
              goTo(0);
            }}
            className="flex h-14 items-center gap-2 rounded-xl bg-white/10 px-6 text-lg font-medium text-white hover:bg-white/15"
          >
            <RotateCcw className="size-5" /> {t("Go again")}
          </button>
          <Link
            href={`/playbook/procedures/${sop.id}`}
            className="flex h-14 items-center gap-2 rounded-xl bg-brand-300 px-6 text-lg font-semibold text-brand-950 hover:bg-brand-200"
          >
            {t("Back to the procedure")}
          </Link>
        </div>
      )}
    </div>
  );
}

/** A big countdown on the step's slide. Taps here don't advance the slide. */
function StepClock({
  seconds,
  clock,
  left,
  onStart,
  onPause,
  onReset,
}: {
  seconds: number;
  clock: Clock | undefined;
  left: number;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
}) {
  const t = useT();
  const runningNow = clock?.endsAt != null;
  const rang = clock?.rang ?? false;
  const pct = Math.min(100, Math.max(0, ((seconds - left) / seconds) * 100));
  return (
    <div
      role="group"
      aria-label={t("Timer")}
      onClick={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
      className={cn(
        "mt-8 flex flex-wrap items-center gap-5 rounded-3xl p-5 ring-1",
        rang ? "bg-emerald-400/15 ring-emerald-300/50" : "bg-white/[0.06] ring-white/10",
      )}
    >
      <div className="relative flex size-28 shrink-0 items-center justify-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="45" fill="none" stroke="currentColor" strokeWidth="7" className="text-white/10" />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * 282.7} 282.7`}
            className={rang ? "text-emerald-300" : "text-brand-300"}
          />
        </svg>
        <span className={cn("text-3xl font-semibold tabular-nums", rang ? "text-emerald-200" : "text-white")}>
          {rang ? <Check className="size-10" /> : formatTimer(left)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <p className="text-lg text-brand-100">
          {rang ? t("Time's up") : runningNow ? t("Timer running. You can move on; it keeps going.") : t("{time} timer", { time: formatTimer(seconds) })}
        </p>
        <div className="flex gap-2">
          {runningNow ? (
            <button type="button" onClick={onPause} className="flex h-12 items-center gap-2 rounded-xl bg-white/15 px-5 text-lg font-medium text-white hover:bg-white/20">
              <Pause className="size-5" /> {t("Pause")}
            </button>
          ) : (
            !rang && (
              <button type="button" onClick={onStart} className="flex h-12 items-center gap-2 rounded-xl bg-brand-300 px-5 text-lg font-semibold text-brand-950 hover:bg-brand-200">
                <Play className="size-5" /> {clock && clock.left < seconds ? t("Resume") : t("Start timer")}
              </button>
            )
          )}
          {clock && (
            <button type="button" onClick={onReset} className="flex h-12 items-center gap-2 rounded-xl bg-white/10 px-4 text-lg text-brand-100 hover:bg-white/15">
              <RotateCcw className="size-5" /> {t("Reset")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
