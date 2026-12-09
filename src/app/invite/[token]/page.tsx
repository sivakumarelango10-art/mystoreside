import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { findInvite } from "@/lib/invites";
import { PERMISSIONS, sanitizePermissions } from "@/lib/permissions";
import { Logo } from "@/components/ui";
import { AcceptInvite } from "./accept";

export const metadata = { title: "Join a store", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [invite, user] = await Promise.all([findInvite(token), getCurrentUser()]);
  const next = encodeURIComponent(`/invite/${token}`);
  return (
    <div className="grid min-h-dvh place-items-center bg-paper p-5">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-8 shadow-xl shadow-ink/5">
        <Logo />
        {!invite ? (
          <>
            <h1 className="mt-6 h-display text-3xl">This invite has expired</h1>
            <p className="mt-2 text-muted">Invites work for 7 days and only once. Ask the store owner to send you a new one.</p>
          </>
        ) : (
          <>
            <h1 className="mt-6 h-display text-3xl">Join {invite.store.name}</h1>
            <p className="mt-2 text-muted">You've been invited to help run this store on Storehub. You'll be able to work on:</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {sanitizePermissions(invite.permissions).map((p) => <li key={p} className="rounded-xl bg-sand px-3 py-2">{PERMISSIONS[p]}</li>)}
            </ul>
            <div className="mt-6">
              {!user ? (
                <div className="flex flex-col gap-2">
                  <p className="text-sm text-muted">Log in or create an account with <b className="text-ink">{invite.email}</b> to accept.</p>
                  <Link href={`/signup?next=${next}`} className="inline-flex h-11 items-center justify-center rounded-full bg-brand font-semibold text-white">Create an account</Link>
                  <Link href={`/login?next=${next}`} className="inline-flex h-11 items-center justify-center rounded-full border border-line font-semibold">Log in</Link>
                </div>
              ) : user.email.toLowerCase() !== invite.email ? (
                <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-bad">
                  You're logged in as {user.email}, but this invite is for {invite.email}. Log out and sign in with that email to accept.
                </p>
              ) : (
                <AcceptInvite token={token} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
