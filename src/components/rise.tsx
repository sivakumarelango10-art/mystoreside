/**
 * Entrance animations for above-the-fold content, done in CSS so the content paints
 * immediately from the server HTML instead of waiting for JavaScript to hydrate.
 * (Scroll-triggered reveals further down the page use `Reveal` in ./motion.)
 * Both honour prefers-reduced-motion via globals.css.
 */
import type { CSSProperties } from "react";

type Tag = "div" | "p" | "section" | "header";

export function Rise({ children, className = "", delay = 0, y = 18, as: As = "div" }: {
  children: React.ReactNode;
  className?: string;
  /** seconds */
  delay?: number;
  /** px */
  y?: number;
  as?: Tag;
}) {
  const style = { animationDelay: `${delay}s`, "--rise-y": `${y}px` } as CSSProperties;
  return <As className={`rise ${className}`} style={style}>{children}</As>;
}

/** Headline whose words slide up one after another. Screen readers get the plain text. */
export function WordsIn({ text, delay = 0, stagger = 0.07 }: { text: string; delay?: number; stagger?: number }) {
  return (
    <span aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.06em] align-bottom" aria-hidden>
          <span className="word-in inline-block" style={{ animationDelay: `${delay + i * stagger}s` }}>
            {w}&nbsp;
          </span>
        </span>
      ))}
    </span>
  );
}
