/** How a training step stands for one trainee. */
export type StepState = "todo" | "awaiting_signoff" | "done";

export function stepState(
  step: { requiresSignoff: boolean },
  progress: { learnedAt: number | null; signedOffAt: number | null } | undefined,
): StepState {
  if (!progress) return "todo";
  if (progress.signedOffAt) return "done";
  if (progress.learnedAt) return step.requiresSignoff ? "awaiting_signoff" : "done";
  return "todo";
}

export function summarize(states: StepState[]) {
  const done = states.filter((s) => s === "done").length;
  return {
    done,
    total: states.length,
    awaiting: states.filter((s) => s === "awaiting_signoff").length,
    complete: states.length > 0 && done === states.length,
  };
}
