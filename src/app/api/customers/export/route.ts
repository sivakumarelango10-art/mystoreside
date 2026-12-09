import Papa from "papaparse";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

export const GET = route(async () => {
  const { store } = await apiStore();
  const customers = await db.customer.findMany({ where: { storeId: store.id }, orderBy: { lastOrderAt: "desc" } });
  // Prefix cells that spreadsheet apps would treat as formulas.
  const safe = (v: string | null) => (v && /^[=+\-@\t\r]/.test(v) ? `'${v}` : v ?? "");
  const csv = Papa.unparse(
    customers.map((c) => ({
      name: safe(c.name),
      phone: c.phone,
      email: safe(c.email),
      city: safe(c.city),
      orders: c.orderCount,
      total_spent_inr: (c.totalSpent / 100).toFixed(2),
      last_order: c.lastOrderAt?.toISOString() ?? "",
      first_seen: c.createdAt.toISOString(),
    })),
  );
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${store.slug}-customers.csv"`,
    },
  });
});
