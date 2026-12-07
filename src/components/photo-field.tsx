"use client";

import { useT } from "@/i18n/client";
import { Tr } from "@/components/tr";
import { Camera, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/components/ui";

/** Shrinks a photo to at most 1600px on its long side, as a JPEG. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the photo"))), "image/jpeg", 0.85),
  );
}

export function photoUrl(name: string) {
  return `/api/uploads/${name}`;
}

/** Add, show or remove a step photo. Uploads right away and reports the file name. */
export function PhotoField({
  value,
  onChange,
  label,
}: {
  value: string | null;
  onChange: (name: string | null) => void;
  label: string;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const blob = await shrink(file);
      const body = new FormData();
      body.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
      const res = await fetch("/api/uploads", { method: "POST", body });
      const json = (await res.json()) as { name?: string; error?: string };
      if (!res.ok || !json.name) throw new Error(json.error ?? "Upload failed");
      onChange(json.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  }

  if (value) {
    return (
      <div className="relative inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element -- served by our own auth-checked route */}
        <img src={photoUrl(value)} alt={label} className="h-24 w-32 rounded-lg object-cover ring-1 ring-stone-200" />
        <button
          type="button"
          aria-label={t("Remove {label}", { label })}
          onClick={() => onChange(null)}
          className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-stone-900 text-white shadow"
        >
          <X className="size-3.5" />
        </button>
      </div>
    );
  }
  return (
    <span className="inline-flex flex-col">
      <label
        className={cn(
          "inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-brand-700 hover:text-brand-900",
          busy && "pointer-events-none opacity-50",
        )}
      >
        <Camera className="size-3.5" /> {busy ? <Tr text={"Uploading…"} /> : <Tr text={"Add photo"} />}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={label}
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </label>
      {error && <span className="text-xs text-red-600"><Tr text={error} /></span>}
    </span>
  );
}
