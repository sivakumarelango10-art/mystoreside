export type Embed = { kind: "youtube" | "vimeo"; src: string; thumb?: string } | { kind: "file"; src: string };

/** Turns a pasted link into something we can play. Only YouTube, Vimeo and direct video files. */
export function parseVideo(url: string): Embed | null {
  try {
    const u = new URL(url, "https://x.invalid");
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtube.com" || host === "youtu.be") {
      const id = host === "youtu.be" ? u.pathname.slice(1) : u.pathname.startsWith("/shorts/") || u.pathname.startsWith("/embed/") ? u.pathname.split("/")[2] : u.searchParams.get("v");
      if (!id || !/^[\w-]{6,20}$/.test(id)) return null;
      return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean).find((p) => /^\d+$/.test(p));
      return id ? { kind: "vimeo", src: `https://player.vimeo.com/video/${id}?autoplay=1&dnt=1` } : null;
    }
    if (/\.(mp4|webm|mov)(\?|$)/i.test(u.pathname) || url.startsWith("/uploads/") || host.endsWith("blob.vercel-storage.com")) return { kind: "file", src: url };
    return null;
  } catch {
    return null;
  }
}
