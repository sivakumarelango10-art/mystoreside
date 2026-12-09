import Papa from "papaparse";

/** Prefixes cells that spreadsheet apps would run as formulas (CSV injection). */
export function csvSafe(v: string | null | undefined) {
  return v && /^[=+\-@\t\r]/.test(v) ? `'${v}` : (v ?? "");
}

export function csvResponse(rows: Record<string, unknown>[], filename: string) {
  return new Response(Papa.unparse(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"` },
  });
}
