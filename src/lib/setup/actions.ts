"use server";

import { refresh } from "next/cache";
import { getCurrentUser } from "@/lib/session";
import { getSkippedSteps, setSetting, type SetupStepId } from "./progress";

type Result = { ok: true } | { ok: false; error: string };

async function canSetUp() {
  const u = await getCurrentUser();
  return u.can.editRecipes || u.can.manageTeam;
}

export async function setStepSkipped(step: SetupStepId, skipped: boolean): Promise<Result> {
  if (!(await canSetUp())) return { ok: false, error: "Only owners and managers set up the shop." };
  const current = await getSkippedSteps();
  const next = skipped ? [...new Set([...current, step])] : current.filter((s) => s !== step);
  await setSetting("setup.skipped", next);
  refresh();
  return { ok: true };
}

export async function setGuideHidden(hidden: boolean): Promise<Result> {
  if (!(await canSetUp())) return { ok: false, error: "Only owners and managers set up the shop." };
  await setSetting("setup.hidden", hidden);
  refresh();
  return { ok: true };
}

export async function confirmShopDetails(): Promise<Result> {
  if (!(await canSetUp())) return { ok: false, error: "Only owners and managers set up the shop." };
  await setSetting("setup.shopConfirmed", true);
  refresh();
  return { ok: true };
}
