import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Create your store" };

export default async function SignupPage() {
  if (await getCurrentUser()) redirect("/dashboard");
  return <Suspense><AuthForm mode="signup" /></Suspense>;
}
