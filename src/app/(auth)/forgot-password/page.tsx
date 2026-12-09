import { PasswordForms } from "@/components/password-forms";

export const metadata = { title: "Reset password" };

export default function ForgotPage() {
  return <PasswordForms mode="forgot" />;
}
