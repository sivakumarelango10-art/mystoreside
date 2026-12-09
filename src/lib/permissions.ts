/**
 * Staff permissions. Pure functions (no server imports) so the same rules drive enforcement, the
 * dashboard navigation and the tests.
 */

export const PERMISSIONS = {
  orders: "Orders and fulfilment",
  customers: "Customers and abandoned carts",
  catalog: "Products, categories and reviews",
  design: "Store builder, media and AI Studio",
  marketing: "Coupons, sales, campaigns and subscribers",
  analytics: "Analytics",
  settings: "Store settings, shipping and tax",
  payments: "Payment methods and keys",
  billing: "Storehub plan and billing",
  staff: "Staff accounts",
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

/** Only the owner can ever hold these: they control money and access. */
export const OWNER_ONLY: Permission[] = ["payments", "billing", "staff"];
export const GRANTABLE = ALL_PERMISSIONS.filter((p) => !OWNER_ONLY.includes(p));

export const ROLE_PRESETS: { key: string; label: string; description: string; permissions: Permission[] }[] = [
  { key: "manager", label: "Manager", description: "Runs the store day to day. Everything except payments, billing and staff.", permissions: GRANTABLE },
  { key: "fulfilment", label: "Fulfilment", description: "Packs and ships orders, talks to customers.", permissions: ["orders", "customers"] },
  { key: "catalog", label: "Catalogue", description: "Adds products and photos, answers reviews.", permissions: ["catalog", "design"] },
  { key: "marketing", label: "Marketing", description: "Runs offers, campaigns and the newsletter.", permissions: ["marketing", "analytics", "design"] },
];

export const sanitizePermissions = (list: string[]) => [...new Set(list)].filter((p): p is Permission => (GRANTABLE as string[]).includes(p));

/**
 * Which permission a dashboard page or API route needs. `null` means any member of the store.
 * Longest matching prefix wins; anything unlisted needs "settings", so new routes are closed by default.
 */
const RULES: [prefix: string, need: Permission | Permission[] | null][] = [
  ["/dashboard/settings/billing", "billing"],
  ["/api/settings/billing", "billing"],
  ["/dashboard/payments", "payments"],
  ["/api/settings/payments", "payments"],
  ["/dashboard/staff", "staff"],
  ["/api/staff", "staff"],
  ["/dashboard/settings", "settings"],
  ["/api/settings", "settings"],
  ["/dashboard/shipping", "settings"],
  ["/dashboard/tax", "settings"],
  ["/api/tax", "settings"],
  ["/api/stores", "settings"],
  ["/dashboard/orders", "orders"],
  ["/api/orders", "orders"],
  ["/dashboard/customers", "customers"],
  ["/api/customers", "customers"],
  ["/dashboard/carts", "customers"],
  ["/api/carts", "customers"],
  ["/dashboard/products", "catalog"],
  ["/api/products", "catalog"],
  ["/dashboard/categories", "catalog"],
  ["/api/categories", "catalog"],
  ["/dashboard/reviews", "catalog"],
  ["/api/reviews", "catalog"],
  ["/api/ai", ["catalog", "marketing"]],
  // Each writing task checks its own permission in the route.
  ["/api/ai/write", null],
  ["/builder", "design"],
  ["/dashboard/storefront", "design"],
  ["/api/storefront", "design"],
  ["/api/banners", "design"],
  ["/dashboard/media", ["design", "catalog"]],
  ["/api/media", ["design", "catalog"]],
  ["/api/uploads", ["design", "catalog"]],
  ["/dashboard/studio", "design"],
  ["/api/studio", "design"],
  ["/dashboard/coupons", "marketing"],
  ["/api/coupons", "marketing"],
  ["/dashboard/sales", "marketing"],
  ["/api/sales", "marketing"],
  ["/dashboard/subscribers", "marketing"],
  ["/api/subscribers", "marketing"],
  ["/dashboard/campaigns", "marketing"],
  ["/api/campaigns", "marketing"],
  ["/dashboard/loyalty", "marketing"],
  ["/api/loyalty", "marketing"],
  ["/dashboard/analytics", "analytics"],
  ["/api/analytics", "analytics"],
  ["/dashboard/support", null],
  ["/api/support", null],
  ["/api/notifications", null],
  ["/api/account", null],
];

export function requiredPermission(path: string): Permission[] | null {
  if (path === "/dashboard" || path === "/dashboard/") return null;
  let best: [string, Permission | Permission[] | null] | undefined;
  for (const r of RULES) {
    if ((path === r[0] || path.startsWith(`${r[0]}/`)) && (!best || r[0].length > best[0].length)) best = r;
  }
  if (!best) return ["settings"];
  return best[1] === null ? null : Array.isArray(best[1]) ? best[1] : [best[1]];
}

export type Access = { owner: boolean; permissions: Permission[] };

export function allowed(access: Access, path: string) {
  if (access.owner) return true;
  const need = requiredPermission(path);
  return need === null || need.some((p) => access.permissions.includes(p));
}
