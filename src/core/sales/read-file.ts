/**
 * Reads a sales export in the browser: CSV (UTF-8, GBK/GB18030 or UTF-16, as
 * Chinese platforms and Excel often save it) or an Excel .xlsx workbook.
 * Returns the first sheet as rows of text cells. No libraries: .xlsx is a zip
 * of XML files, unpacked with the browser's own DecompressionStream.
 */
import { parseCsv } from "./csv";

export class SalesFileError extends Error {}

export async function readSalesFile(file: File): Promise<string[][]> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b; // "PK": xlsx
  if (isZip) return readXlsx(buf);
  if (buf[0] === 0xd0 && buf[1] === 0xcf) {
    throw new SalesFileError("That's an old Excel file (.xls). Open it and save it as .xlsx or CSV, then try again.");
  }
  const text = decodeText(buf);
  return parseCsv(text, guessDelimiter(text));
}

/** UTF-8 if it's valid UTF-8; UTF-16 if it has that byte-order mark; otherwise GB18030 (a superset of GBK). */
export function decodeText(buf: Uint8Array): string {
  if (buf[0] === 0xff && buf[1] === 0xfe) return new TextDecoder("utf-16le").decode(buf);
  if (buf[0] === 0xfe && buf[1] === 0xff) return new TextDecoder("utf-16be").decode(buf);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buf);
  } catch {
    return new TextDecoder("gb18030").decode(buf);
  }
}

export function guessDelimiter(text: string): string {
  const firstLines = text.split(/\r?\n/).slice(0, 5).join("\n");
  const count = (ch: string) => firstLines.split(ch).length - 1;
  const options = [",", "\t", ";"].map((d) => [d, count(d)] as const).sort((a, b) => b[1] - a[1]);
  return options[0][1] > 0 ? options[0][0] : ",";
}

// ── Zip ────────────────────────────────────────────────────────────────────

/** The files in a zip, each read on demand. */
export async function unzip(buf: Uint8Array): Promise<Map<string, () => Promise<Uint8Array>>> {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66_000); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new SalesFileError("That file couldn't be opened. Save it again as .xlsx or CSV.");
  const entries = view.getUint16(eocd + 10, true);
  let p = view.getUint32(eocd + 16, true);
  const files = new Map<string, () => Promise<Uint8Array>>();
  const names = new TextDecoder();
  for (let n = 0; n < entries; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = names.decode(buf.subarray(p + 46, p + 46 + nameLen));
    files.set(name, async () => {
      const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = buf.subarray(start, start + size);
      if (method === 0) return data;
      if (method !== 8) throw new SalesFileError("That file uses a compression this app can't read. Save it as CSV.");
      const stream = new Blob([new Uint8Array(data)]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

// ── Excel ──────────────────────────────────────────────────────────────────

async function readXlsx(buf: Uint8Array): Promise<string[][]> {
  const files = await unzip(buf);
  const text = async (name: string) => {
    const f = files.get(name);
    return f ? new TextDecoder().decode(await f()) : null;
  };
  const xml = (s: string) => new DOMParser().parseFromString(s, "application/xml");

  // The first sheet in the workbook's own order.
  let sheetPath = "xl/worksheets/sheet1.xml";
  const workbook = await text("xl/workbook.xml");
  const rels = await text("xl/_rels/workbook.xml.rels");
  if (workbook && rels) {
    const first = xml(workbook).getElementsByTagName("sheet")[0];
    const rid = first?.getAttribute("r:id") ?? first?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
    const rel = [...xml(rels).getElementsByTagName("Relationship")].find((r) => r.getAttribute("Id") === rid);
    const target = rel?.getAttribute("Target");
    if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
  }
  const sheet = await text(sheetPath);
  if (!sheet) throw new SalesFileError("That workbook has no sheets to read.");

  const shared: string[] = [];
  const sst = await text("xl/sharedStrings.xml");
  if (sst) {
    for (const si of xml(sst).getElementsByTagName("si")) {
      shared.push([...si.getElementsByTagName("t")].map((t) => t.textContent ?? "").join(""));
    }
  }

  const rows: string[][] = [];
  for (const row of xml(sheet).getElementsByTagName("row")) {
    const r = Number(row.getAttribute("r")) - 1;
    const cells: string[] = [];
    let next = 0;
    for (const c of row.getElementsByTagName("c")) {
      const ref = c.getAttribute("r");
      const col = ref ? columnIndex(ref) : next;
      next = col + 1;
      const type = c.getAttribute("t");
      const v = c.getElementsByTagName("v")[0]?.textContent ?? "";
      let value = v;
      if (type === "s") value = shared[Number(v)] ?? "";
      else if (type === "inlineStr") value = [...c.getElementsByTagName("t")].map((t) => t.textContent ?? "").join("");
      else if (type === "b") value = v === "1" ? "TRUE" : "FALSE";
      cells[col] = value;
    }
    rows[Number.isFinite(r) && r >= 0 ? r : rows.length] = Array.from(cells, (c) => c ?? "");
  }
  return Array.from(rows, (r) => r ?? []).filter((r) => r.some((c) => c.trim() !== ""));
}

/** "B3" → 1, "AA10" → 26. */
function columnIndex(ref: string) {
  let n = 0;
  for (const ch of ref.replace(/\d+$/, "")) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}
