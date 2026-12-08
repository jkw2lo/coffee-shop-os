import qrcode from "qrcode-generator";

/**
 * The library writes one byte per character, so hand it the UTF-8 bytes as
 * characters; phones read the result as UTF-8, and names in Chinese and
 * other languages come through intact.
 */
const utf8 = (s: string) => String.fromCharCode(...new TextEncoder().encode(s));

/** The text a Wi-Fi QR code holds; phones that scan it offer to join. */
export function wifiPayload(network: string, password: string) {
  const esc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");
  return `WIFI:T:${password ? "WPA" : "nopass"};S:${esc(network)};P:${esc(password)};;`;
}

/** A Wi-Fi QR code as one SVG path in an n×n grid of modules. */
export function wifiQr(network: string, password: string) {
  const q = qrcode(0, "M");
  q.addData(utf8(wifiPayload(network, password)), "Byte");
  q.make();
  const n = q.getModuleCount();
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return { d, n, isDark: (r: number, c: number) => q.isDark(r, c) };
}
