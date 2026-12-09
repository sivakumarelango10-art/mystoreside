import { Fragment, type ReactNode } from "react";

/**
 * Renders the small markdown subset our legal documents use (## and ### headings, paragraphs, "- " lists,
 * **bold**, [links](/path)) straight to React elements. No HTML is ever injected, so an admin can't
 * break the page or add scripts. Text in [square brackets] that isn't a link is a placeholder for
 * business details and is highlighted so it can't be mistaken for real information.
 */

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(((?:https?:\/\/|\/)[^)\s]*)\)|\[([^\]]+)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${i++}`;
    if (m[1]) out.push(<strong key={k}>{m[1]}</strong>);
    else if (m[2]) out.push(<a key={k} href={m[3]} className="font-medium text-brand underline underline-offset-2">{m[2]}</a>);
    else out.push(<mark key={k} className="rounded bg-haldi-soft px-1 text-ink" title="Placeholder to be filled in">[{m[4]}]</mark>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/^\d+\.\s*/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function headings(body: string) {
  return body.split("\n").filter((l) => l.startsWith("## ")).map((l) => ({ text: l.slice(3).trim(), id: slugify(l.slice(3)) }));
}

export function LegalText({ body }: { body: string }) {
  const blocks = body.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="legal space-y-4 text-[15px] leading-7 text-ink-2">
      {blocks.map((b, bi) => {
        const lines = b.split("\n").filter(Boolean);
        if (!lines.length) return null;
        if (lines[0].startsWith("## ")) {
          const text = lines[0].slice(3).trim();
          return (
            <Fragment key={bi}>
              <h2 id={slugify(text)} className="scroll-mt-28 pt-6 font-display text-2xl font-semibold tracking-tight text-ink">{text}</h2>
              {lines.slice(1).length > 0 && <p>{inline(lines.slice(1).join(" "), `p${bi}`)}</p>}
            </Fragment>
          );
        }
        if (lines[0].startsWith("### ")) return <h3 key={bi} className="pt-2 text-lg font-semibold text-ink">{lines[0].slice(4)}</h3>;
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={bi} className="list-disc space-y-1.5 pl-6 marker:text-brand">
              {lines.map((l, li) => <li key={li}>{inline(l.slice(2), `l${bi}-${li}`)}</li>)}
            </ul>
          );
        }
        // Address-style blocks keep their line breaks.
        return (
          <p key={bi}>
            {lines.map((l, li) => (
              <Fragment key={li}>{li > 0 && <br />}{inline(l, `p${bi}-${li}`)}</Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}
