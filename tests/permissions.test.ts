import { test } from "node:test";
import assert from "node:assert/strict";
import { allowed, requiredPermission, sanitizePermissions, OWNER_ONLY } from "../src/lib/permissions";

const staff = (permissions: string[]) => ({ owner: false, permissions: sanitizePermissions(permissions) });

test("owners can open everything", () => {
  assert.ok(allowed({ owner: true, permissions: [] }, "/dashboard/payments"));
  assert.ok(allowed({ owner: true, permissions: [] }, "/api/some/new/route"));
});

test("staff only reach the areas they were given", () => {
  const packer = staff(["orders", "customers"]);
  assert.ok(allowed(packer, "/dashboard"));
  assert.ok(allowed(packer, "/dashboard/orders/abc"));
  assert.ok(allowed(packer, "/api/orders/abc"));
  assert.ok(allowed(packer, "/dashboard/carts"));
  assert.ok(!allowed(packer, "/dashboard/products"));
  assert.ok(!allowed(packer, "/api/coupons"));
  assert.ok(!allowed(packer, "/builder"));
});

test("the longest matching rule wins", () => {
  assert.deepEqual(requiredPermission("/dashboard/settings/billing"), ["billing"]);
  assert.deepEqual(requiredPermission("/dashboard/settings"), ["settings"]);
  assert.deepEqual(requiredPermission("/api/settings/payments"), ["payments"]);
});

test("unknown routes need settings, so new pages are closed by default", () => {
  assert.deepEqual(requiredPermission("/api/brand-new-thing"), ["settings"]);
  assert.ok(!allowed(staff(["orders", "catalog", "marketing"]), "/api/brand-new-thing"));
});

test("owner-only permissions can never be granted to staff", () => {
  assert.deepEqual(sanitizePermissions(["payments", "billing", "staff", "orders", "orders", "bogus"]), ["orders"]);
  const manager = staff(["orders", "customers", "catalog", "design", "marketing", "analytics", "settings", ...OWNER_ONLY]);
  assert.ok(!allowed(manager, "/dashboard/payments"));
  assert.ok(!allowed(manager, "/api/staff"));
  assert.ok(!allowed(manager, "/dashboard/settings/billing"));
  assert.ok(allowed(manager, "/dashboard/settings"));
});

test("prefixes match whole path segments only", () => {
  assert.ok(!allowed(staff(["orders"]), "/api/ordersx"));
});
