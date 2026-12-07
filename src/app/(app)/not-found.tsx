import { EmptyState, LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <EmptyState
      title="Not found"
      description="This page or recipe doesn't exist, or it was archived."
      action={<LinkButton href="/recipes">Back to recipes</LinkButton>}
    />
  );
}
