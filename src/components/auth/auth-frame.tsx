import { Coffee } from "lucide-react";
import { Suspense, type ReactNode } from "react";
import { LanguagePicker } from "@/components/language-picker";
import { LocaleBoundary } from "@/components/locale-boundary";
import { Tr } from "@/components/tr";

/** Centered card on the brand background, for sign-in and setup. */
export function AuthFrame({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-brand-950 px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2.5 text-white">
          <span className="flex size-10 items-center justify-center rounded-xl bg-brand-400 text-brand-950">
            <Coffee className="size-6" strokeWidth={2.25} />
          </span>
          <span className="text-xl font-semibold"><Tr text={"Shop OS"} /></span>
        </div>
        <Suspense fallback={<div className="h-96 rounded-2xl bg-white" />}>
          <LocaleBoundary>
            <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8">
              <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
                <Tr text={title} />
              </h1>
              {subtitle && (
                <p className="mt-1 text-stone-600">
                  <Tr text={subtitle} />
                </p>
              )}
              <div className="mt-6">{children}</div>
            </div>
            <LanguagePicker tone="dark" className="mt-4 justify-center" />
          </LocaleBoundary>
        </Suspense>
      </div>
    </div>
  );
}
