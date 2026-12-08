import jsQR from "jsqr";
import { describe, expect, it } from "vitest";
import { wifiPayload, wifiQr } from "./wifi-qr";

/** Draws the code as pixels (with a quiet zone) and reads it back. */
function decode(network: string, password: string) {
  const { n, isDark } = wifiQr(network, password);
  const scale = 6;
  const quiet = 4;
  const size = (n + quiet * 2) * scale;
  const px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const r = Math.floor(y / scale) - quiet;
      const c = Math.floor(x / scale) - quiet;
      if (r >= 0 && c >= 0 && r < n && c < n && isDark(r, c)) {
        const i = (y * size + x) * 4;
        px[i] = px[i + 1] = px[i + 2] = 0;
      }
    }
  return jsQR(px, size, size)?.data ?? null;
}

describe("Wi-Fi QR code", () => {
  it("uses the standard Wi-Fi format and escapes special characters", () => {
    expect(wifiPayload("Guest", "latte")).toBe("WIFI:T:WPA;S:Guest;P:latte;;");
    expect(wifiPayload("Guest", "")).toBe("WIFI:T:nopass;S:Guest;P:;;");
    expect(wifiPayload('Shop; 5G', 'a:b"c')).toBe('WIFI:T:WPA;S:Shop\\; 5G;P:a\\:b\\"c;;');
  });
  it("scans back to the same network details", () => {
    expect(decode("MainShop-Guest", "latteart2026")).toBe("WIFI:T:WPA;S:MainShop-Guest;P:latteart2026;;");
    expect(decode('Shop; 5G', 'a:b"c')).toBe(wifiPayload('Shop; 5G', 'a:b"c'));
  });
  it("handles network names in other languages", () => {
    expect(decode("咖啡店访客", "拿铁2026")).toBe(wifiPayload("咖啡店访客", "拿铁2026"));
  });
});
