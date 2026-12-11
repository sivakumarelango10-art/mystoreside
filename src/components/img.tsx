/* eslint-disable @next/next/no-img-element -- Store images are shrunk before upload (src/lib/image-prep.ts) and
   served from Vercel Blob with a one-year cache, so next/image would only re-process them and bill per transformation. */
import type { ImgHTMLAttributes } from "react";

type Props = ImgHTMLAttributes<HTMLImageElement> & {
  /** For the one image that is the main content above the fold (hero, first gallery photo). */
  priority?: boolean;
};

/** A plain <img> with mobile-friendly defaults: lazy loading and off-thread decoding. */
export function Img({ priority, alt = "", ...rest }: Props) {
  return <img alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" fetchPriority={priority ? "high" : undefined} {...rest} />;
}
