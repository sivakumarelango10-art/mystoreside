import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { ok, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";

const STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];

export const GET = route(async (req) => {
  const { store } = await apiStore();
  const sp = new URL(req.url).searchParams;
  const status = sp.get("status");
  const q = sp.get("q")?.trim();
  const cursor = sp.get("cursor");
  const where: Prisma.OrderWhereInput = {
    storeId: store.id,
    ...(status && STATUSES.includes(status) ? { status: status as OrderStatus } : {}),
    ...(q
      ? {
          OR: [
            { customerName: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            ...(/^\d+$/.test(q.replace("#", "")) ? [{ number: Number(q.replace("#", "")) }] : []),
          ],
        }
      : {}),
  };
  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 51,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    include: { items: true },
  });
  const nextCursor = orders.length > 50 ? orders[49].id : null;
  return ok({ orders: orders.slice(0, 50), nextCursor });
});
