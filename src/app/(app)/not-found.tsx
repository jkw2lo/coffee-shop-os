import { Tr } from "@/components/tr";
import { getT } from "@/i18n/server";
import { EmptyState, LinkButton } from "@/components/ui";

export default async function NotFound() {
  const t = await getT();
  return (
    <EmptyState
      title={t("Not found")}
      description={t("This page or recipe doesn't exist, or it was archived.")}
      action={<LinkButton href="/recipes"><Tr text={"Back to recipes"} /></LinkButton>}
    />
  );
}
