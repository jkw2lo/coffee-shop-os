import { notFound } from "next/navigation";
import { Suspense } from "react";
import { RunView } from "@/components/playbook/run-view";
import { Skeleton } from "@/components/ui";
import { getRun } from "@/lib/playbook/queries";
import { getCurrentUser } from "@/lib/session";

export default function RunPage({ params }: PageProps<"/playbook/runs/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl space-y-3">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <Loader params={params} />
    </Suspense>
  );
}

async function Loader({ params }: Pick<PageProps<"/playbook/runs/[id]">, "params">) {
  const { id } = await params;
  const [run, user] = await Promise.all([getRun(id), getCurrentUser()]);
  if (!run) notFound();
  return <RunView run={run} canReopen={user.role === "owner" || user.role === "manager"} />;
}
