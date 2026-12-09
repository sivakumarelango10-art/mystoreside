"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";
import { Button } from "@/components/ui";

export function JobRetry({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button size="sm" variant="secondary" loading={busy} onClick={async () => { setBusy(true); await api(`/api/admin/jobs/${id}`, { method: "POST" }).catch(() => null); router.refresh(); }}>
      Retry
    </Button>
  );
}
