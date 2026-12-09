import { redirect } from "next/navigation";
import { getCurrentStore, requireUser } from "@/lib/auth";
import { Onboarding } from "@/components/onboarding";
import { env } from "@/lib/env";

export const metadata = { title: "Set up your store" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getCurrentStore()) redirect("/dashboard");
  return <Onboarding firstName={user.name.split(" ")[0]} appUrl={env.appUrl} />;
}
