"use client";

import { Tr } from "@/components/tr";
import { useT } from "@/i18n/client";
import { Download, FolderOpen, Pencil, Stamp, Trash2, Upload } from "lucide-react";
import { useState, useTransition } from "react";
import { InfoTip } from "@/components/info-tip";
import { Badge, Button, Card, cn, inputClass } from "@/components/ui";
import { BRAND_FILE_KINDS, type BrandFileKind } from "@/db/schema";
import { addBrandFile, deleteBrandFile, setLogoFromFile, updateBrandFile } from "@/lib/brand/actions";
import type { BrandFileRow } from "@/lib/brand/queries";
import { uploadBrandImage } from "./upload";

const KIND_LABELS: Record<BrandFileKind, string> = {
  logo: "Logo",
  photo: "Photo",
  artwork: "Artwork",
  print: "Print-ready",
  other: "Other",
};

function guessKind(name: string): BrandFileKind {
  if (/logo|mark|badge/i.test(name)) return "logo";
  if (/print|cmyk|dieline|proof/i.test(name)) return "print";
  if (/menu|poster|flyer|sign|cup|bag|card/i.test(name)) return "artwork";
  if (/photo|img|dsc|shot/i.test(name)) return "photo";
  return "other";
}

export function FileLibrary({ files, currentLogo }: { files: BrandFileRow[]; currentLogo: string | null }) {
  const t = useT();
  const [filter, setFilter] = useState<BrandFileKind | "all">("all");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  async function upload(list: FileList) {
    setUploading(true);
    setError(null);
    try {
      for (const f of Array.from(list)) {
        const file = await uploadBrandImage(f);
        const res = await addBrandFile({
          name: f.name.replace(/\.[^.]+$/, "").slice(0, 120) || "Untitled",
          file,
          kind: guessKind(f.name),
          notes: "",
        });
        if (!res.ok) throw new Error(res.error);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  const shown = files.filter((f) => filter === "all" || f.kind === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex flex-1 items-center gap-1.5 text-sm text-stone-600"><Tr text={"Logos, photos and artwork from your designer or printer, in one place."} />{" "}<InfoTip id="brand.files" />
        </p>
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-brand-800 px-4 text-sm font-medium text-white shadow-sm hover:bg-brand-900">
          <Upload className="size-4" /> {uploading ? <Tr text={"Uploading…"} /> : <Tr text={"Upload files"} />}
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              if (e.target.files?.length) void upload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}

      <div className="flex flex-wrap gap-1.5">
        {(["all", ...BRAND_FILE_KINDS] as const).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            className={cn(
              "rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset",
              filter === k ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-600 ring-stone-300 hover:bg-stone-50",
            )}
          >
            {k === "all" ? <Tr text={"All"} /> : <Tr text={KIND_LABELS[k]} />}
            <span className="ml-1 opacity-60">{k === "all" ? files.length : files.filter((f) => f.kind === k).length}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 p-10 text-center">
          <FolderOpen className="size-8 text-stone-300" />
          <p className="font-medium text-stone-700">{files.length ? <Tr text={"Nothing in this group"} /> : <Tr text={"No files yet"} />}</p>
          <p className="max-w-sm text-sm text-stone-500"><Tr text={"Upload PNG, JPEG or WebP images. If your designer sent PDF or SVG files, export a PNG copy to keep here."} /></p>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {shown.map((f) =>
            editing === f.id ? (
              <EditCard key={f.id} file={f} onDone={() => setEditing(null)} />
            ) : (
              <Card key={f.id} className="flex flex-col overflow-hidden">
                <a
                  href={`/api/uploads/${f.file}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex aspect-[4/3] items-center justify-center bg-[repeating-conic-gradient(#f5f5f4_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-3"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/uploads/${f.file}`} alt={f.name} className="max-h-full max-w-full object-contain" />
                </a>
                <div className="flex flex-1 flex-col p-3">
                  <div className="flex items-start gap-2">
                    <p className="min-w-0 flex-1 truncate font-medium text-stone-900" title={f.name}>
                      {f.name}
                    </p>
                    <Badge tone={f.kind === "logo" ? "brand" : "neutral"}><Tr text={KIND_LABELS[f.kind]} /></Badge>
                  </div>
                  {f.notes && <p className="mt-1 line-clamp-2 text-xs text-stone-500">{f.notes}</p>}
                  {currentLogo === f.file && <p className="mt-1 text-xs font-medium text-emerald-700"><Tr text={"Your current logo"} /></p>}
                  <div className="mt-auto flex flex-wrap gap-1 pt-3">
                    <a
                      href={`/api/uploads/${f.file}`}
                      download={f.name}
                      aria-label={t("Download {name}", { name: f.name })}
                      className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                    >
                      <Download className="size-4" />
                    </a>
                    <button type="button" aria-label={t("Edit {name}", { name: f.name })} className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-800" onClick={() => setEditing(f.id)}>
                      <Pencil className="size-4" />
                    </button>
                    {currentLogo !== f.file && (
                      <button
                        type="button"
                        disabled={pending}
                        className="flex items-center gap-1 rounded-md px-1.5 text-xs font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                        onClick={() => startTransition(async () => void (await setLogoFromFile(f.file)))}
                      >
                        <Stamp className="size-3.5" />{" "}<Tr text={"Use as logo"} /></button>
                    )}
                    <button
                      type="button"
                      aria-label={t("Delete {name}", { name: f.name })}
                      className="ml-auto rounded-md p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-700"
                      onClick={() => {
                        if (confirm(t("Remove \"{name}\" from your files?", { name: f.name }))) startTransition(async () => void (await deleteBrandFile(f.id)));
                      }}
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function EditCard({ file, onDone }: { file: BrandFileRow; onDone: () => void }) {
  const t = useT();
  const [name, setName] = useState(file.name);
  const [kind, setKind] = useState<BrandFileKind>(file.kind);
  const [notes, setNotes] = useState(file.notes);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <Card className="space-y-2 p-3">
      <input aria-label={t("File name")} className={inputClass} value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
      <select aria-label={t("Kind")} className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as BrandFileKind)}>
        {BRAND_FILE_KINDS.map((k) => (
          <option key={k} value={k}>
            {t(KIND_LABELS[k])}
          </option>
        ))}
      </select>
      <textarea
        aria-label={t("Notes")}
        className={cn(inputClass, "h-20 py-2")}
        placeholder={t("e.g. From Studio North, 2025. Use the white version on dark cups.")}
        maxLength={500}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      {error && <p className="text-sm text-red-600"><Tr text={error} /></p>}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onDone}><Tr text={"Cancel"} /></Button>
        <Button
          size="sm"
          variant="primary"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const res = await updateBrandFile(file.id, { name, kind, notes });
              if (res.ok) onDone();
              else setError(res.error);
            })
          }
        ><Tr text={"Save"} /></Button>
      </div>
    </Card>
  );
}
