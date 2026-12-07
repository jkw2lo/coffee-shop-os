import type { Metadata } from "next";
import { TeamManager } from "@/components/settings/team-manager";
import { getCurrentUser } from "@/lib/session";
import { getTeam } from "@/lib/team/queries";

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const [team, me] = await Promise.all([getTeam(), getCurrentUser()]);
  return <TeamManager team={team} myId={me.id} />;
}
