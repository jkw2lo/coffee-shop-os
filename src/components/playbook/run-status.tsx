import { Tr } from "@/components/tr";
import { Badge } from "@/components/ui";
import type { ChecklistStatus } from "@/core/playbook/time";

const LABEL: Record<ChecklistStatus, string> = {
  done: "Done",
  in_progress: "In progress",
  overdue: "Late",
  due: "Due now",
  upcoming: "Later today",
};

const TONE = {
  done: "green",
  in_progress: "blue",
  overdue: "red",
  due: "amber",
  upcoming: "neutral",
} as const;

export function RunStatusBadge({ status }: { status: ChecklistStatus }) {
  return <Badge tone={TONE[status]}><Tr text={LABEL[status]} /></Badge>;
}
