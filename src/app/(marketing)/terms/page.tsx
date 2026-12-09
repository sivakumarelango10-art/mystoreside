import { LegalPage } from "@/components/legal/legal-page";

export const metadata = { title: "Terms and Conditions", description: "The terms for using Storehub to build and run an online store." };
export const dynamic = "force-dynamic";

export default async function TermsPage({ searchParams }: { searchParams: Promise<{ version?: string }> }) {
  return <LegalPage kind="TERMS" version={(await searchParams).version} />;
}
