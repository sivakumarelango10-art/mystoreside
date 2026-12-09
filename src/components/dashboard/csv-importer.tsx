"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";

type Result = { imported: number; failed: { row: number; name: string; error?: string }[] };

export function CsvImporter() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const toast = useToast();
  const router = useRouter();

  async function run() {
    if (!file) return;
    setBusy(true);
    setResult(null);
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/products/import", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return toast(data.error ?? "Import failed", "error");
    setResult(data);
    toast(`${data.imported} products imported`);
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-4">
      <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-ink file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white" />
      <Button onClick={run} disabled={!file} loading={busy} variant="brand">Import</Button>
      {result && (
        <div className="rounded-xl bg-paper p-4 text-sm">
          <p className="font-semibold">{result.imported} imported{result.failed.length > 0 && `, ${result.failed.length} skipped`}</p>
          {result.failed.length > 0 && (
            <ul className="mt-2 space-y-1 text-muted">
              {result.failed.map((f) => <li key={f.row}>Row {f.row} ({f.name || "no name"}): {f.error}</li>)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
