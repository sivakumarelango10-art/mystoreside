import Link from "next/link";
import { Logo } from "@/components/ui";
import { SincCredit } from "@/components/brand";
import { AuthShowcase } from "@/components/auth-showcase";
import { Rise } from "@/components/rise";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/" aria-label="Storehub home"><Logo /></Link>
        <div className="flex flex-1 items-center">
          <Rise y={18} className="mx-auto w-full max-w-sm py-10">{children}</Rise>
        </div>
        <SincCredit className="self-center lg:self-start" />
      </div>
      <div className="hidden lg:block">
        <AuthShowcase />
      </div>
    </div>
  );
}
