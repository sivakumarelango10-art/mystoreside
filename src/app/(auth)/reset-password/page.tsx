import { PasswordForms } from "@/components/password-forms";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return <PasswordForms mode="reset" token={token ?? ""} />;
}
