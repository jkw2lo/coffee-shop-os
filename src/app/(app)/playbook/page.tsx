import type { Metadata } from "next";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Playbook" };

export default function PlaybookPage() {
  return (
    <ComingSoon
      title="Playbook"
      description="How the shop runs: procedures, checklists, training, equipment and compliance."
      modules={[
        {
          name: "SOPs & checklists",
          phase: "MVP",
          features: [
            "Step-by-step procedures with photos and video",
            "Opening, closing and cleaning checklists with sign-off",
            "Temperature and sanitizer logs, flagged when out of range",
            "Read receipts when a procedure changes",
          ],
        },
        {
          name: "Training",
          phase: "MVP",
          features: [
            "Training paths by role, with quizzes or manager sign-off",
            "Skills matrix: who's certified on what",
            "New-hire onboarding checklist",
          ],
        },
        {
          name: "Equipment & maintenance",
          phase: "Phase 2",
          features: [
            "Equipment register with serials, warranties and manuals",
            "Preventive maintenance schedule (descaling, burrs, filters)",
            "Report a problem with a photo; route to the right tech",
          ],
        },
        {
          name: "Compliance & documents",
          phase: "Phase 2",
          features: [
            "Permit, license and food handler card expiry reminders",
            "Food safety logs kept for the inspector",
            "Document vault: lease, insurance, handbook",
          ],
        },
      ]}
    />
  );
}
