import { Suspense, type ReactNode } from "react";
import { InfoTip } from "@/components/info-tip";
import type { HelpId } from "@/core/help";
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
  help,
  children,
}: {
  title: string;
  description: string;
  help?: HelpId;
  tabs: SectionTab[];
  soon?: string[];
  children: ReactNode;
}) {
  return (
    <>
      <div className="mb-4">
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          {title}
          {help && <InfoTip id={help} />}
        </h1>
        {/* On phones the (i) explains the section, so the description makes room for content. */}
        <p className="mt-1 hidden text-stone-600 sm:block">{description}</p>
      </div>
      <Suspense fallback={<StaticSectionTabs label={title} tabs={tabs} soon={soon} />}>
        <ActiveSectionTabs label={title} tabs={tabs} soon={soon} />
      </Suspense>
      {children}
    </>
  );
}
