import { ok, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { signOutShopper } from "@/lib/shopper";

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route<Ctx>(async (_req, { params }) => {
  const store = await apiPublicStore((await params).slug);
  await signOutShopper(store);
  return ok({ signedOut: true });
});
