import { z } from "zod";
import { clientIp, ok, parseBody, route } from "@/lib/api";
import { apiPublicStore } from "@/lib/storefront";
import { requestCode } from "@/lib/shopper";

type Ctx = { params: Promise<{ slug: string }> };

/** Emails a one-time sign-in code. Answers the same whether or not the email has ordered before. */
export const POST = route<Ctx>(async (req, { params }) => {
  const store = await apiPublicStore((await params).slug);
  const { email } = await parseBody(req, z.object({ email: z.string().trim().email("Enter a valid email").max(120) }));
  await requestCode(store, email, clientIp(req));
  return ok({ sent: true });
});
