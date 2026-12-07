import { Suspense, type ReactNode } from "react";
import {
  ActiveSectionTabs,
  StaticSectionTabs,
  type SectionTab,
} from "@/components/section-tabs";

/** Title, description and sub-tabs shared by a section's pages. */
export function SectionLayout({
  title,
  description,
  tabs,
  soon,
  children,
}: {
  title: string;
  description: string;
  tabs: SectionTab[];
  soon?: string[];
  children: ReactNode;
}) {
  return (
    <>
      <div className="mb-4">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-stone-600">{description}</p>
      </div>
      <Suspense fallback={<StaticSectionTabs label={title} tabs={tabs} soon={soon} />}>
        <ActiveSectionTabs label={title} tabs={tabs} soon={soon} />
      </Suspense>
      {children}
    </>
  );
}
