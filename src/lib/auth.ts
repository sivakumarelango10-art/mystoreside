import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";
import { env } from "./env";
import { ApiError } from "./api";
import type { Store } from "@prisma/client";
import { ALL_PERMISSIONS, allowed, sanitizePermissions, type Access } from "./permissions";

export const SESSION_COOKIE = "sh_session";
const SESSION_DAYS = 30;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string) {
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  const ua = (await headers()).get("user-agent")?.slice(0, 250) ?? null;
  await db.session.create({ data: { id: sha256(token), userId, expiresAt, userAgent: ua } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProd,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(SESSION_COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { id: sha256(token) },
    include: { user: { select: { id: true, email: true, name: true, phone: true, role: true, createdAt: true } } },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  return session.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export const STORE_COOKIE = "sh_store";

/**
 * The store this user is working in, and what they may do there. Owners get everything; staff get the
 * permissions on their membership. With several stores, the sh_store cookie picks one, but only after
 * checking the user really owns it or is an active member of it.
 */
export const getStoreAccess = cache(async (): Promise<{ store: Store; access: Access } | null> => {
  const user = await getCurrentUser();
  if (!user) return null;
  const wanted = (await cookies()).get(STORE_COOKIE)?.value;
  const [owned, memberships] = await Promise.all([
    db.store.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "asc" } }),
    db.storeMember.findMany({ where: { userId: user.id, status: "ACTIVE", store: { status: { not: "SUSPENDED" } } }, include: { store: true }, orderBy: { acceptedAt: "asc" } }),
  ]);
  const ownedPick = owned.find((s) => s.id === wanted);
  if (ownedPick) return { store: ownedPick, access: { owner: true, permissions: [...ALL_PERMISSIONS] } };
  const memberPick = memberships.find((m) => m.storeId === wanted);
  if (memberPick) return { store: memberPick.store, access: { owner: false, permissions: sanitizePermissions(memberPick.permissions) } };
  if (owned[0]) return { store: owned[0], access: { owner: true, permissions: [...ALL_PERMISSIONS] } };
  if (memberships[0]) return { store: memberships[0].store, access: { owner: false, permissions: sanitizePermissions(memberships[0].permissions) } };
  return null;
});

export const getCurrentStore = cache(async () => (await getStoreAccess())?.store ?? null);

/** Every store this user can switch to. */
export async function switchableStores(userId: string) {
  const [owned, member] = await Promise.all([
    db.store.findMany({ where: { ownerId: userId }, select: { id: true, name: true, slug: true } }),
    db.storeMember.findMany({ where: { userId, status: "ACTIVE" }, select: { store: { select: { id: true, name: true, slug: true } } } }),
  ]);
  return [...owned.map((s) => ({ ...s, owner: true })), ...member.map((m) => ({ ...m.store, owner: false }))];
}

async function currentPath() {
  return (await headers()).get("x-sh-path") ?? "";
}

/** For server components / pages. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireStore() {
  const user = await requireUser();
  const sa = await getStoreAccess();
  if (!sa) redirect("/onboarding");
  if (!allowed(sa.access, await currentPath())) redirect("/dashboard?denied=1");
  return { user, store: sa.store, access: sa.access };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

/** For route handlers. */
export async function apiUser() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Please log in again.");
  return user;
}

export async function apiStore() {
  const user = await apiUser();
  const sa = await getStoreAccess();
  if (!sa) throw new ApiError(400, "Create your store first.");
  // Fail closed: no path header means we can't tell what is being accessed, so only owners pass.
  const path = await currentPath();
  if (!sa.access.owner && (!path || !allowed(sa.access, path))) throw new ApiError(403, "Your staff account doesn't have access to this. Ask the store owner.");
  return { user, store: sa.store, access: sa.access };
}

export async function apiAdmin() {
  const user = await apiUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "Not allowed.");
  return user;
}
