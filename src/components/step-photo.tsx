import { cn } from "@/components/ui";

/** A step's photo, opening full size in a new tab. */
export function StepPhoto({ name, alt, large = false }: { name: string; alt: string; large?: boolean }) {
  const src = `/api/uploads/${name}`;
  return (
    <a href={src} target="_blank" rel="noreferrer" className="mt-2 block w-fit">
      {/* eslint-disable-next-line @next/next/no-img-element -- served by our own auth-checked route */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={cn("rounded-lg object-cover ring-1 ring-stone-200", large ? "max-h-80 max-w-full" : "max-h-56 max-w-full sm:max-w-sm")}
      />
    </a>
  );
}
