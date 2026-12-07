/**
 * Turns an on-screen design into a standalone file. Fonts and photos are
 * embedded so the SVG looks right anywhere, and the PNG can be drawn safely.
 */

const fontCache = new Map<string, Promise<string>>();

function toDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function fetchAsDataUrl(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Couldn't load ${url}`);
  return toDataUrl(await res.blob());
}

const familyNames = (value: string) =>
  value.split(",").map((f) => f.trim().replace(/^['"]|['"]$/g, "")).filter(Boolean);

/** @font-face rules, with the font files inlined, for the families the SVG uses. */
async function fontCss(families: Set<string>): Promise<string> {
  const rules: Promise<string>[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let cssRules: CSSRuleList;
    try {
      cssRules = sheet.cssRules;
    } catch {
      continue; // another origin's stylesheet
    }
    for (const rule of Array.from(cssRules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const family = familyNames(rule.style.getPropertyValue("font-family"))[0];
      if (!family || !families.has(family)) continue;
      const src = rule.style.getPropertyValue("src");
      const match = src.match(/url\(["']?([^"')]+)["']?\)/);
      if (!match) continue;
      const url = new URL(match[1], sheet.href ?? location.href).href;
      if (!fontCache.has(url)) fontCache.set(url, fetchAsDataUrl(url));
      const cssText = rule.cssText;
      rules.push(fontCache.get(url)!.then((data) => cssText.replace(src, `url(${data})`)));
    }
  }
  return (await Promise.all(rules)).join("\n");
}

/** A standalone SVG document for `svg`, sized `width` × `height`. */
export async function standaloneSvg(svg: SVGSVGElement, width: number, height: number): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  // Inline photos and uploaded logos.
  const images = Array.from(clone.querySelectorAll("image"));
  await Promise.all(
    images.map(async (img) => {
      const href = img.getAttribute("href");
      if (href && !href.startsWith("data:")) img.setAttribute("href", await fetchAsDataUrl(href));
    }),
  );

  // Embed the fonts the design uses.
  const families = new Set<string>();
  clone.querySelectorAll("[font-family]").forEach((el) => {
    for (const f of familyNames(el.getAttribute("font-family") ?? "")) families.add(f);
  });
  const css = await fontCss(families);
  if (css) {
    const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
    style.textContent = css;
    clone.insertBefore(style, clone.firstChild);
  }
  return new XMLSerializer().serializeToString(clone);
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadSvg(svg: SVGSVGElement, width: number, height: number, filename: string) {
  const markup = await standaloneSvg(svg, width, height);
  download(new Blob([markup], { type: "image/svg+xml" }), `${filename}.svg`);
}

async function renderPng(svg: SVGSVGElement, width: number, height: number): Promise<Blob> {
  const markup = await standaloneSvg(svg, width, height);
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    canvas.getContext("2d")!.drawImage(img, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't draw the image."))), "image/png"),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function downloadPng(svg: SVGSVGElement, width: number, height: number, filename: string) {
  download(await renderPng(svg, width, height), `${filename}.png`);
}

/** Prints the design on its own, one view per page. */
export async function printSvgs(views: { svg: SVGSVGElement; width: number; height: number }[]) {
  const pages = await Promise.all(views.map((v) => standaloneSvg(v.svg, v.width, v.height)));
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  doc.open();
  doc.write(
    `<!doctype html><html><head><title>Print</title><style>
      @page { margin: 0.4in }
      body { margin: 0 }
      .page { page-break-after: always; display: flex; justify-content: center; align-items: center; height: 100vh }
      .page:last-child { page-break-after: auto }
      .page svg { max-width: 100%; max-height: 100%; width: auto; height: auto }
    </style></head><body>${pages.map((p) => `<div class="page">${p}</div>`).join("")}</body></html>`,
  );
  doc.close();
  await new Promise((r) => setTimeout(r, 300));
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  setTimeout(() => frame.remove(), 60_000);
}

export function safeFilename(...parts: string[]) {
  return parts
    .filter(Boolean)
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
}
