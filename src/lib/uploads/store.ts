import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

/** Uploaded photos live next to the database, outside the public folder. */
// `npm run dev:fresh` points this elsewhere; the hint tells the bundler it's only known at run time.
export const UPLOAD_DIR = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.UPLOAD_DIR || "data/uploads");

export const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const MAX_BYTES = 5 * 1024 * 1024;

const NAME = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export function isUploadName(name: string): boolean {
  return NAME.test(name);
}

export async function saveUpload(bytes: Buffer, type: string): Promise<string> {
  const ext = ALLOWED_TYPES[type];
  if (!ext) throw new Error("Unsupported type");
  await mkdir(UPLOAD_DIR, { recursive: true });
  const name = `${crypto.randomUUID()}.${ext}`;
  await writeFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name), bytes);
  return name;
}

/** Stores a photo under a given name (restoring a backup keeps the names). */
export async function putUpload(name: string, bytes: Uint8Array) {
  if (!isUploadName(name)) throw new Error("Bad photo name");
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name), bytes);
}

export async function readUpload(name: string): Promise<{ bytes: Buffer; type: string } | null> {
  if (!isUploadName(name)) return null;
  try {
    const bytes = await readFile(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, name));
    const ext = name.split(".").pop()!;
    const type = Object.entries(ALLOWED_TYPES).find(([, e]) => e === ext)?.[0] ?? "application/octet-stream";
    return { bytes, type };
  } catch {
    return null;
  }
}

/** Every stored photo's file name, for backups. */
export async function listUploads(): Promise<string[]> {
  try {
    return (await readdir(/* turbopackIgnore: true */ UPLOAD_DIR)).filter(isUploadName).sort();
  } catch {
    return [];
  }
}
