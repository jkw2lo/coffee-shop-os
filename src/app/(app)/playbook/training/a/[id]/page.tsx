import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { AssignmentView } from "@/components/training/assignment-view";
import { getCurrentUser } from "@/lib/session";
import { getAssignment } from "@/lib/training/queries";

export default async function AssignmentPage({ params }: PageProps<"/playbook/training/a/[id]">) {
  await connection();
  const [{ id }, user] = await Promise.all([params, getCurrentUser()]);
  const a = await getAssignment(id);
  if (!a) notFound();
  // People see their own training; managers see everyone's.
  if (a.userId !== user.id && !user.can.manageTraining) redirect("/playbook/training");
  return <AssignmentView assignment={a} isTrainee={a.userId === user.id} canManage={user.can.manageTraining} />;
}
