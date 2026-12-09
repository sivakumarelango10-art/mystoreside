import { test } from "node:test";
import assert from "node:assert/strict";
import { parseVideo } from "../src/lib/video";
import { newSection, parseTheme, sectionSchema } from "../src/lib/theme/schema";
import { csvSafe } from "../src/lib/csv";

test("YouTube links become privacy-friendly embeds with a cover image", () => {
  for (const url of ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtu.be/dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ", "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10"]) {
    const e = parseVideo(url);
    assert.equal(e?.kind, "youtube", url);
    assert.ok(e!.src.startsWith("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"));
    assert.equal(e!.kind === "youtube" && e!.thumb, "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
  }
});

test("Vimeo and direct video files are recognised; anything else is refused", () => {
  assert.deepEqual(parseVideo("https://vimeo.com/76979871"), { kind: "vimeo", src: "https://player.vimeo.com/video/76979871?autoplay=1&dnt=1" });
  assert.equal(parseVideo("https://cdn.example.com/reel.mp4")?.kind, "file");
  assert.equal(parseVideo("/uploads/abc/demo.webm")?.kind, "file");
  assert.equal(parseVideo("https://example.com/page"), null);
  assert.equal(parseVideo("https://youtube.com/watch?v=<script>"), null);
  assert.equal(parseVideo("javascript:alert(1)"), null);
});

test("new sections get sensible defaults", () => {
  const trust = newSection("trust", "t1");
  assert.equal(trust.type, "trust");
  assert.equal(trust.type === "trust" && trust.items.length, 4);
  assert.equal(trust.spacing, "md");
  const nl = newSection("newsletter", "n1");
  assert.equal(nl.type === "newsletter" && nl.style, "card");
  const video = newSection("video", "v1");
  assert.equal(video.type === "video" && video.aspect, "16:9");
});

test("video sections refuse non-https links", () => {
  assert.equal(sectionSchema.safeParse({ id: "v", type: "video", url: "http://insecure.example/a.mp4" }).success, false);
  assert.equal(sectionSchema.safeParse({ id: "v", type: "video", url: "https://youtu.be/dQw4w9WgXcQ" }).success, true);
});

test("themes saved before spacing and favicon existed still parse", () => {
  const t = parseTheme({ template: "classic", sections: [{ id: "h", type: "hero" }] });
  assert.ok(t);
  assert.equal(t!.sections[0].spacing, "md");
  assert.equal(t!.favicon, "");
});

test("trust badges are capped at six", () => {
  const items = Array.from({ length: 7 }, () => ({ icon: "star", title: "x", text: "" }));
  assert.equal(sectionSchema.safeParse({ id: "t", type: "trust", items }).success, false);
});

test("CSV cells that look like formulas are neutralised", () => {
  assert.equal(csvSafe("=HYPERLINK(\"x\")"), "'=HYPERLINK(\"x\")");
  assert.equal(csvSafe("+91 98"), "'+91 98");
  assert.equal(csvSafe("plain"), "plain");
  assert.equal(csvSafe(null), "");
});
