"use client";

import { useState, useTransition } from "react";
import { Button, Card, inputClass } from "@/components/ui";
import { useT } from "@/i18n/client";
import { removeAiKey, saveAiSettings } from "@/lib/ai/actions";

export function AiSettingsForm({
  masked,
  keySource,
  area,
  style,
  nudges,
  paused,
}: {
  masked: string;
  keySource: "shop" | "server" | null;
  area: string;
  style: string;
  nudges: boolean;
  paused: boolean;
}) {
  const t = useT();
  const [key, setKey] = useState("");
  const [form, setForm] = useState({ area, style, nudges, paused });
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const res = await saveAiSettings({ ...form, apiKey: key });
      if (res.ok) {
        setKey("");
        setStatus({ ok: true, text: t("Saved") });
      } else setStatus({ ok: false, text: t(res.error) });
    });

  return (
    <Card className="max-w-2xl space-y-5 p-5">
      <div>
        <h2 className="font-semibold text-stone-900">{t("AI helper (optional)")}</h2>
        <p className="mt-1 text-sm text-stone-600">
          {t("Adds trend ideas and a pulse check that looks across your records. It sits on top of the app's own checks and never replaces them. Everything else works without it.")}
        </p>
      </div>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("Anthropic API key")}</span>
        <input
          type="password"
          autoComplete="off"
          className={inputClass}
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={masked ? t("Saved: {key}. Paste a new one to replace it.", { key: masked }) : "sk-ant-…"}
        />
        <span className="mt-1 block text-xs text-stone-500">
          {keySource === "server"
            ? t("Using the key set on the server. A key saved here takes its place.")
            : t("Stored on this shop's server and only used for the AI helper. Each scan or check is billed to your Anthropic account.")}{" "}
          <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer" className="font-medium text-brand-700 underline">
            {t("Get a key")}
          </a>
        </span>
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("Where you are")}</span>
        <input className={inputClass} value={form.area} maxLength={80} onChange={(e) => setForm({ ...form, area: e.target.value })} placeholder={t("e.g. Portland, OR")} />
        <span className="mt-1 block text-xs text-stone-500">{t("Helps trend searches find what's popular near you.")}</span>
      </label>

      <label className="block text-sm">
        <span className="mb-1 block font-medium text-stone-700">{t("Your shop's style")}</span>
        <input className={inputClass} value={form.style} maxLength={160} onChange={(e) => setForm({ ...form, style: e.target.value })} placeholder={t("e.g. specialty coffee, lots of oat milk, students nearby")} />
      </label>

      <label className="flex items-center gap-3 text-sm text-stone-700">
        <input type="checkbox" className="size-5 accent-brand-800" checked={form.nudges} onChange={(e) => setForm({ ...form, nudges: e.target.checked })} />
        {t("Suggest trend ideas on Today")}
      </label>

      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input type="checkbox" className="mt-0.5 size-5 accent-brand-800" checked={form.paused} onChange={(e) => setForm({ ...form, paused: e.target.checked })} />
        <span>
          {t("Turn off the AI helper")}
          <span className="block text-xs text-stone-500">{t("It runs on Claude, which isn't available in every country. While it's off, its page shows greyed out and nothing is sent to Claude.")}</span>
        </span>
      </label>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {status && <span className={status.ok ? "text-sm text-stone-500" : "text-sm text-red-700"}>{status.text}</span>}
        {keySource === "shop" && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const res = await removeAiKey();
                setStatus(res.ok ? { ok: true, text: t("Key removed") } : { ok: false, text: t(res.error) });
              })
            }
          >
            {t("Remove key")}
          </Button>
        )}
        <Button variant="primary" disabled={pending} onClick={save}>
          {pending ? t("Saving…") : t("Save")}
        </Button>
      </div>
    </Card>
  );
}
