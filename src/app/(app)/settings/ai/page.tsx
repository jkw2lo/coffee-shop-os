import type { Metadata } from "next";
import { connection } from "next/server";
import { AiSettingsForm } from "@/components/ai/ai-settings-form";
import { getAiSettings, maskKey } from "@/lib/ai/settings";

export const metadata: Metadata = { title: "AI helper" };

export default async function AiSettingsPage() {
  await connection();
  const ai = await getAiSettings();
  return (
    <AiSettingsForm
      masked={ai.keySource === "shop" ? maskKey(ai.apiKey) : ""}
      keySource={ai.keySource}
      area={ai.area}
      style={ai.style}
      nudges={ai.nudges}
      paused={ai.pausedNow}
    />
  );
}
