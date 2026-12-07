import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Plan" };

export default function PlanPage() {
  return (
    <ComingSoon
      title="Plan"
      description="Look ahead: costs, forecasts, schedules, marketing and reports."
      modules={[
        {
          name: "Costing & pricing",
          phase: "Phase 2",
          features: [
            "Cost per serving, updated from invoices",
            "Margin alerts when an ingredient price moves",
            "Menu engineering: popularity vs profit",
          ],
        },
        {
          name: "Forecasting",
          phase: "Phase 3",
          features: [
            "Sales forecast by day and hour from POS history",
            "Prep plans and order quantities from the forecast",
            "Seasonal menu planning",
          ],
        },
        {
          name: "Staff & scheduling",
          phase: "Phase 3",
          features: [
            "Schedule builder with availability and swaps",
            "Labor % vs forecast before publishing",
            "Shift handoff notes",
          ],
        },
        {
          name: "Marketing",
          phase: "Phase 3",
          features: [
            "Marketing calendar for promos, events and posts",
            "Limited-time offer planner tied to recipes and ordering",
            "Promo results from the POS",
          ],
        },
      ]}
    />
  );
}
