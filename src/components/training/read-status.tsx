import { Card } from "@/components/ui";
import type { ReadStatus } from "@/lib/training/receipts";

/** For managers: who has confirmed the latest change and who hasn't. */
export function ReadStatusCard({ status }: { status: ReadStatus }) {
  const total = status.read.length + status.unread.length;
  return (
    <Card className="mt-6 max-w-xl p-4 print:hidden">
      <h3 className="text-sm font-semibold text-stone-900">
        Version {status.version} read by {status.read.length} of {total}
      </h3>
      <p className="mb-2 text-xs text-stone-500">&ldquo;{status.changeNote}&rdquo;</p>
      {status.unread.length > 0 && (
        <p className="text-sm text-amber-800">Not yet: {status.unread.join(", ")}</p>
      )}
      {status.read.length > 0 && (
        <p className="text-sm text-stone-600">
          Read: {status.read.map((r) => r.name).join(", ")}
        </p>
      )}
    </Card>
  );
}
