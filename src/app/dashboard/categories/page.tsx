import { requireStore } from "@/lib/auth";
import { db } from "@/lib/db";
import { PLANS, limitLabel } from "@/lib/plans";
import { PageHeader } from "@/components/ui";
import { CategoryManager } from "@/components/dashboard/category-manager";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { store } = await requireStore();
  const categories = await db.category.findMany({
    where: { storeId: store.id },
    orderBy: [{ position: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  const plan = PLANS[store.plan];
  return (
    <div className="max-w-3xl">
      <PageHeader title="Categories" description={`Group products so buyers find things faster. ${limitLabel(plan.categories)} on ${plan.name}.`} />
      <CategoryManager
        initial={categories.map((c) => ({ id: c.id, name: c.name, count: c._count.products }))}
        limit={plan.categories === Infinity ? null : plan.categories}
      />
    </div>
  );
}
