"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, PencilLine } from "lucide-react";
import { api } from "@/lib/client";
import { useToast } from "@/components/toast";
import { Button, Card, Field, Input, Textarea } from "@/components/ui";
import { Segmented } from "@/components/builder/fields";
import { LegalText } from "@/components/legal/legal-text";

type Doc = { kind: "PRIVACY" | "TERMS"; version: number; body: string };

/** Admin editor for the platform's legal documents. Publishing always creates a new numbered version. */
export function LegalEditor({ docs }: { docs: Doc[] }) {
  const router = useRouter();
  const toast = useToast();
  const [kind, setKind] = useState<Doc["kind"]>("PRIVACY");
  const doc = docs.find((d) => d.kind === kind)!;
  const [bodies, setBodies] = useState<Record<string, string>>(() => Object.fromEntries(docs.map((d) => [d.kind, d.body])));
  const [note, setNote] = useState("");
  const [mode, setMode] = useState<"edit" | "preview">("edit");
  const [busy, setBusy] = useState(false);
  const body = bodies[kind];
  const changed = body !== doc.body;
  const placeholders = (body.match(/\[[^\]]+\](?!\()/g) ?? []).length;

  async function publish() {
    if (!confirm(`Publish version ${doc.version + 1} of the ${kind === "PRIVACY" ? "Privacy Policy" : "Terms"}? It goes live immediately and the current version moves to the history.`)) return;
    setBusy(true);
    try {
      const r = await api<{ version: number }>("/api/admin/legal", { body: { kind, body, changeNote: note } });
      toast(`Published version ${r.version}`);
      setNote("");
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Couldn't publish", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="w-72"><Segmented label="Document" value={kind} onChange={(v) => setKind(v as Doc["kind"])} options={[["PRIVACY", "Privacy Policy"], ["TERMS", "Terms"]]} /></div>
        <div className="flex items-center gap-3 text-sm text-muted">
          <span>Live: version {doc.version}</span>
          <a href={kind === "PRIVACY" ? "/privacy" : "/terms"} target="_blank" rel="noreferrer" className="font-semibold text-brand hover:underline">View page</a>
        </div>
      </div>
      {placeholders > 0 && (
        <p className="mt-4 rounded-2xl bg-haldi-soft px-4 py-3 text-sm text-ink">
          {placeholders} placeholder{placeholders === 1 ? "" : "s"} in [square brackets] still need real details (company name, addresses, contacts, periods). They're highlighted on the public page until you replace them.
        </p>
      )}
      <div className="mt-4 flex gap-2">
        <Button size="sm" variant={mode === "edit" ? "brand" : "secondary"} onClick={() => setMode("edit")}><PencilLine className="size-4" /> Edit</Button>
        <Button size="sm" variant={mode === "preview" ? "brand" : "secondary"} onClick={() => setMode("preview")}><Eye className="size-4" /> Preview</Button>
      </div>
      {mode === "edit" ? (
        <Field label="Text" hint="## for section headings, a blank line between paragraphs, - for list items, **bold**, [link text](/path)." className="mt-4">
          <Textarea value={body} onChange={(e) => setBodies((b) => ({ ...b, [kind]: e.target.value }))} rows={26} className="font-mono text-[13px] leading-6" spellCheck />
        </Field>
      ) : (
        <div className="mt-4 max-h-[640px] overflow-y-auto rounded-2xl border border-line p-6"><LegalText body={body} /></div>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <Field label="What changed" className="min-w-64 flex-1"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Added the grievance officer's details" maxLength={200} /></Field>
        <Button variant="brand" loading={busy} disabled={!changed || note.trim().length < 3} onClick={publish}>Publish version {doc.version + 1}</Button>
      </div>
    </Card>
  );
}
