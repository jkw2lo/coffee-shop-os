export default function Loading() {
  return (
    <div aria-busy="true" className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-6 px-6">
      <div className="h-3 w-full animate-pulse rounded-full bg-white/10" />
      <div className="h-12 w-3/4 animate-pulse rounded-xl bg-white/10" />
      <div className="h-40 animate-pulse rounded-2xl bg-white/[0.06]" />
    </div>
  );
}
