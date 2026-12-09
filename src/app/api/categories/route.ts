import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { categorySchema } from "@/lib/validators";
import { PLANS } from "@/lib/plans";
import { slugify } from "@/lib/utils";

export const GET = route(async () => {
  const { store } = await apiStore();
  const categories = await db.category.findMany({
    where: { storeId: store.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return ok({ categories });
});

export const POST = route(async (req) => {
  const { store } = await apiStore();
  const input = await parseBody(req, categorySchema);
  const count = await db.category.count({ where: { storeId: store.id } });
  const limit = PLANS[store.plan].categories;
  if (count >= limit) throw new ApiError(402, `Your plan allows ${limit} categories. Upgrade for unlimited categories.`);
  let slug = slugify(input.name) || "category";
  if (await db.category.findUnique({ where: { storeId_slug: { storeId: store.id, slug } } })) slug = `${slug}-${count + 1}`;
  const category = await db.category.create({
    data: { storeId: store.id, name: input.name, slug, imageUrl: input.imageUrl, position: count },
  });
  return ok({ category });
});
