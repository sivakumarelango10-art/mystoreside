import { LegalPage } from "@/components/legal/legal-page";

export const metadata = { title: "Privacy Policy", description: "What information Storehub collects, why, who it's shared with, and your choices." };
export const dynamic = "force-dynamic";

export default async function PrivacyPage({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  return <LegalPage kind="PRIVACY" version={(await searchParams).version} />;
}
