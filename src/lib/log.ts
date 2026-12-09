/** Structured JSON logs (one line each), with anything secret-looking redacted. */

type Level = "debug" | "info" | "warn" | "error";
const SECRET = /pass(word)?|secret|token|authorization|cookie|api[-_]?key/i;

function clean(v: unknown, depth = 0): unknown {
  if (v instanceof Error) return { name: v.name, message: v.message, stack: process.env.NODE_ENV === "production" ? undefined : v.stack };
  if (depth > 4 || v === null || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.slice(0, 50).map((x) => clean(x, depth + 1));
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET.test(k) ? "[redacted]" : clean(x, depth + 1)]));
}

export function log(level: Level, msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({ t: new Date().toISOString(), level, msg, ...(clean(fields) as object) });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
