import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Link href="/"><Logo /></Link>
        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-sm py-10">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-moss lg:block">
        <div className="grain absolute inset-0 opacity-20 invert" />
        <div className="relative flex h-full flex-col justify-end p-14 text-white">
          <div className="mb-10 space-y-3">
            <div className="w-fit rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2.5 text-sm">New order #1042 · ₹1,348 · UPI</div>
            <div className="ml-10 w-fit rounded-2xl rounded-bl-sm bg-white/10 px-4 py-2.5 text-sm">Only 2 left of Jhumka set</div>
            <div className="w-fit rounded-2xl rounded-bl-sm bg-brand px-4 py-2.5 text-sm font-semibold">Payment received for #1041 ✓</div>
          </div>
          <h2 className="h-display text-5xl">Sell like a brand.<br />Keep it as simple as a chat.</h2>
        </div>
      </div>
    </div>
  );
}
