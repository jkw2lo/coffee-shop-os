import type { ChecklistItemKind, Weekday } from "@/db/schema";

export type SopListEntry = {
  id: string;
  title: string;
  category: string;
  summary: string;
  status: "active" | "draft" | "archived";
  stepCount: number;
  updatedAt: number;
};

export type SopDetail = {
  id: string;
  title: string;
  category: string;
  summary: string;
  status: "active" | "draft" | "archived";
  version: number;
  updatedAt: number;
  steps: { id: string; text: string; note: string; photo: string | null; timerSeconds: number | null }[];
  usedIn: { id: string; name: string }[];
  history: { id: string; version: number; changeNote: string; changedBy: string; createdAt: number }[];
};

export type SopOption = { id: string; title: string };

export type ChecklistItemDef = {
  id: string;
  label: string;
  kind: ChecklistItemKind;
  unit: string;
  min: number | null;
  max: number | null;
  required: boolean;
  sopId: string | null;
  sopTitle: string | null;
};

export type ChecklistDef = {
  id: string;
  name: string;
  description: string;
  days: Weekday[];
  windowStart: string | null;
  windowEnd: string | null;
  archived: boolean;
  items: ChecklistItemDef[];
};

export type ResultRow = {
  itemId: string;
  label: string;
  kind: ChecklistItemKind;
  unit: string;
  min: number | null;
  max: number | null;
  done: boolean;
  value: number | null;
  text: string;
  note: string;
  outOfRange: boolean;
  recordedBy: string;
  recordedAt: number;
};

export type RunSummary = {
  id: string;
  checklistId: string;
  checklistName: string;
  date: string;
  startedAt: number;
  completedAt: number | null;
  completedBy: string;
  doneCount: number;
  totalCount: number;
  outOfRange: { label: string; value: number | null; unit: string; note: string }[];
};

export type RunDetail = {
  id: string;
  date: string;
  startedAt: number;
  completedAt: number | null;
  completedBy: string;
  checklist: ChecklistDef;
  results: Record<string, ResultRow>;
  /** Most recent earlier reading per item, offered as a one-tap fill. */
  lastValues: Record<string, number>;
  /** Corrective actions written before for each item, newest first. */
  pastNotes: Record<string, string[]>;
};
