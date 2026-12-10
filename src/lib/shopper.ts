import "server-only";
import { randomInt } from "node:crypto";
import { cookies } from "next/headers";
import type { Store } from "@prisma/client";
import { db } from "./db";
import { env } from "./env";
import { ApiError } from "./api";
import { hmacHex, randomToken, safeEqual, sha256 } from "./crypto";
import { rateLimit } from "./rate-limit";
import { mailConfigured, sendMail } from "./mail";

/**
 * Shopper accounts. Each store has its own: a shopper signs in to a store with a one-time code sent to
 * their email, and sees every order placed with that email. No passwords to leak or reset.
 */

const CODE_TTL_MS = 10 * 60_000;
const MAX_TRIES = 5;
const SESSION_DAYS = 30;

/** One cookie per store, so being signed in to one shop never signs you in to another. */
export const shopperCookie = (storeId: string) => `shs_${storeId}`;
export const normalizeEmail = (e: string) => e.trim().toLowerCase();

/** Accounts need email to deliver codes. In development, codes are printed to the server log. */
export const shopperAccountsAvailable = () => mailConfigured() || !env.isProd;

const codeHash = (storeId: string, email: string, code: string) => hmacHex(env.appSecret, `shopper-code:${storeId}:${email}:${code}`);

export async function requestCode(store: Pick<Store, "id" | "name">, rawEmail: string, ip: string) {
  if (!shopperAccountsAvailable()) throw new ApiError(503, "Sign-in isn't available for this store yet.");
  const email = normalizeEmail(rawEmail);
  await rateLimit(`shopper-code:ip:${ip}`, 20, 60 * 60_000);
  await rateLimit(`shopper-code:${store.id}:${email}`, 5, 60 * 60_000);
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // A new code replaces any earlier one.
  await db.shopperLoginCode.updateMany({ where: { storeId: store.id, email, usedAt: null }, data: { usedAt: new Date() } });
  await db.shopperLoginCode.create({ data: { storeId: store.id, email, codeHash: codeHash(store.id, email, code), expiresAt: new Date(Date.now() + CODE_TTL_MS) } });
  await sendMail(
    email,
    `${code} is your ${store.name} sign-in code`,
    `Your code to sign in to ${store.name} is ${code}.\n\nIt works for 10 minutes. If you didn't ask for it, you can ignore this email; nobody can sign in without the code.\n`,
    { fromName: store.name },
  );
}

/** Checks a code; on success signs the shopper in (creating the account the first time). */
export async function verifyCode(store: Pick<Store, "id">, rawEmail: string, code: string, ip: string) {
  const email = normalizeEmail(rawEmail);
  await rateLimit(`shopper-verify:ip:${ip}`, 30, 60 * 60_000);
  const row = await db.shopperLoginCode.findFirst({ where: { storeId: store.id, email, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } });
  if (!row) throw new ApiError(400, "That code has expired. Ask for a new one.");
  // Count the try before checking, atomically, so parallel guesses can't exceed the limit.
  const counted = await db.shopperLoginCode.updateMany({ where: { id: row.id, usedAt: null, attempts: { lt: MAX_TRIES } }, data: { attempts: { increment: 1 } } });
  if (!counted.count) throw new ApiError(400, "Too many wrong tries. Ask for a new code.");
  if (!/^\d{6}$/.test(code) || !safeEqual(row.codeHash, codeHash(store.id, email, code))) {
    const left = MAX_TRIES - row.attempts - 1;
    throw new ApiError(400, left > 0 ? `That code isn't right. ${left} ${left === 1 ? "try" : "tries"} left.` : "Too many wrong tries. Ask for a new code.");
  }
  const claimed = await db.shopperLoginCode.updateMany({ where: { id: row.id, usedAt: null }, data: { usedAt: new Date() } });
  if (!claimed.count) throw new ApiError(400, "That code was already used. Ask for a new one.");

  const account = await db.shopperAccount.upsert({
    where: { storeId_email: { storeId: store.id, email } },
    create: { storeId: store.id, email, lastLoginAt: new Date() },
    update: { lastLoginAt: new Date() },
  });
  const token = randomToken(32);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.shopperSession.create({ data: { accountId: account.id, tokenHash: sha256(token), expiresAt } });
  (await cookies()).set(shopperCookie(store.id), token, { httpOnly: true, secure: env.isProd, sameSite: "lax", path: "/", expires: expiresAt });
  return account;
}

/** The signed-in shopper for this store, or null. */
export async function currentShopper(store: Pick<Store, "id">) {
  const token = (await cookies()).get(shopperCookie(store.id))?.value;
  if (!token) return null;
  const session = await db.shopperSession.findUnique({ where: { tokenHash: sha256(token) }, include: { account: true } });
  if (!session || session.expiresAt < new Date() || session.account.storeId !== store.id) return null;
  return session.account;
}

export async function signOutShopper(store: Pick<Store, "id">) {
  const jar = await cookies();
  const token = jar.get(shopperCookie(store.id))?.value;
  if (token) await db.shopperSession.deleteMany({ where: { tokenHash: sha256(token) } });
  jar.delete(shopperCookie(store.id));
}

/** Orders placed at this store with the account's email, newest first. */
export function shopperOrders(account: { storeId: string; email: string }, take = 50) {
  return db.order.findMany({
    where: { storeId: account.storeId, email: { equals: account.email, mode: "insensitive" } },
    orderBy: { createdAt: "desc" },
    take,
    include: { items: { select: { name: true, quantity: true, imageUrl: true }, take: 3 } },
  });
}

/** Customer records (one per phone number) that ordered with this email: where points live. */
export function shopperCustomers(account: { storeId: string; email: string }) {
  return db.customer.findMany({ where: { storeId: account.storeId, email: { equals: account.email, mode: "insensitive" } }, orderBy: { lastOrderAt: "desc" } });
}
