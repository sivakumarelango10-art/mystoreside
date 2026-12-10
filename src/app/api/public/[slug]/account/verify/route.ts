import { z } from "zod";
import { clientIp, ok, parseBody, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { verifyCode } from "@/lib/shopper";

type Ctx = { params: Promise<{ slug: string }> };

export const POST = route<Ctx>(async (req, { params }) => {
  const store = await apiPublicStore((await params).slug);
  const input = await parseBody(req, z.object({ email: z.string().trim().email().max(120), code: z.string().trim().max(10) }));
  await verifyCode(store, input.email, input.code.replace(/\s/g, ""), clientIp(req));
  return ok({ signedIn: true });
});
