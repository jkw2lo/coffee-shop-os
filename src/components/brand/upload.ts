/** Uploads a logo or photo, keeping PNG transparency. Returns the stored file name. */
export async function uploadBrandImage(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Use a PNG, JPEG or WebP image. For a PDF or SVG logo, export it as PNG first.");
  }
  let blob: Blob = file;
  if (file.size > 4.5 * 1024 * 1024) {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/png";
    blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't read the image."))), type, 0.9),
    );
    if (blob.size > 5 * 1024 * 1024) throw new Error("That image is too large. Try a smaller file.");
  }
  const form = new FormData();
  form.append("file", blob, file.name);
  const res = await fetch("/api/uploads", { method: "POST", body: form });
  const body = (await res.json().catch(() => ({}))) as { name?: string; error?: string };
  if (!res.ok || !body.name) throw new Error(body.error ?? "Upload failed.");
  return body.name;
}
