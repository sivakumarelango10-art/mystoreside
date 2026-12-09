"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { Button } from "@/components/ui";

export function AcceptInvite({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div>
      <Button
        variant="brand"
        size="lg"
        className="w-full"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            const r = await api<{ next: string }>(`/api/invite/${token}`, { method: "POST" });
            router.push(r.next);
            router.refresh();
          } catch (e) {
            setError(e instanceof Error ? e.message : "Couldn't accept the invite");
            setBusy(false);
          }
        }}
      >
        Accept and open the dashboard
      </Button>
      {error && <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-bad">{error}</p>}
    </div>
  );
}
