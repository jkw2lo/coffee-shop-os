/** The app icon artwork, shared by the favicon and the home-screen icon. */
export function CupIcon({ size }: { size: number }) {
  const s = size / 100;
  return (
    <div style={{ width: size, height: size, background: "#22140e", display: "flex", alignItems: "center", justifyContent: "center", borderRadius: size * 0.22 }}>
      <svg width={64 * s} height={64 * s} viewBox="0 0 100 100" fill="none" stroke="#bf8c61" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M22 44 h48 v14 a24 24 0 0 1 -48 0 z" />
        <path d="M70 48 h6 a9 9 0 0 1 0 18 h-8" />
        <path d="M16 88 h66" />
        <path d="M36 32 c-5 -6 5 -10 0 -18 M50 32 c-5 -6 5 -10 0 -18" />
      </svg>
    </div>
  );
}
