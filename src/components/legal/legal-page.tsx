import Link from "next/link";
import { notFound } from "next/navigation";
import type { LegalKind } from "@prisma/client";
import { LEGAL_META, currentLegal, legalHistory, legalVersion } from "@/lib/legal";
import { LegalText, headings } from "./legal-text";

const fmt = (d: Date | null) => (d ? d.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : "Original version");

export async function LegalPage({ kind, version }: { kind: LegalKind; version?: string }) {
  const meta = LEGAL_META[kind];
  const current = await currentLegal(kind);
  const wanted = version ? Number(version) : null;
  const doc = wanted && Number.isInteger(wanted) && wanted !== current.version ? await legalVersion(kind, wanted) : current;
  if (!doc) notFound();
  const history = await legalHistory(kind);
  const old = doc.version !== current.version;
  const toc = headings(doc.body);
  return (
    <div className="mx-auto max-w-6xl px-5 pt-12 pb-10">
      <header className="max-w-3xl">
        <h1 className="h-display text-4xl sm:text-5xl">{meta.title}</h1>
        <p className="mt-3 text-muted">Version {doc.version}{doc.publishedAt ? `, last updated ${fmt(doc.publishedAt)}` : ""}</p>
        {old && (
          <p className="mt-4 rounded-2xl bg-haldi-soft px-4 py-3 text-sm text-ink">
            You're reading an older version. <Link href={meta.path} className="font-semibold underline underline-offset-2">Read the current version ({current.version})</Link>.
          </p>
        )}
      </header>
      <div className="mt-10 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="On this page" className="hidden lg:block">
          <ol className="sticky top-24 space-y-1.5 border-l border-line pl-4 text-sm">
            {toc.map((h) => <li key={h.id}><a href={`#${h.id}`} className="text-muted hover:text-ink">{h.text}</a></li>)}
          </ol>
        </nav>
        <article className="max-w-3xl">
          <LegalText body={doc.body} />
          <section className="mt-14 border-t border-line pt-8" aria-labelledby="versions">
            <h2 id="versions" className="font-display text-xl font-semibold">Version history</h2>
            <ul className="mt-4 divide-y divide-line text-sm">
              {history.map((h) => (
                <li key={h.version} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <span>
                    <Link href={h.version === current.version ? meta.path : `${meta.path}?version=${h.version}`} className="font-semibold hover:underline">Version {h.version}</Link>
                    {h.changeNote && <span className="text-muted">, {h.changeNote}</span>}
                  </span>
                  <span className="text-muted">{fmt(h.publishedAt)}{h.version === current.version && " (current)"}</span>
                </li>
              ))}
            </ul>
          </section>
        </article>
      </div>
    </div>
  );
}
