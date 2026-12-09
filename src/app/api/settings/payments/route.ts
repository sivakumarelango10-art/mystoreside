import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { ApiError, ok, parseBody, route } from "@/lib/api";
import { apiStore } from "@/lib/auth";
import { paymentSettingsSchema } from "@/lib/validators";
import { encrypt } from "@/lib/crypto";

export const PUT = route(async (req) => {
  const { store, user } = await apiStore();
  const input = await parseBody(req, paymentSettingsSchema);
  if (input.upiEnabled && !input.upiId) throw new ApiError(400, "Add your UPI ID to accept UPI payments.");
  const hasSecret = Boolean(input.razorpayKeySecret || store.razorpayKeySecretEnc);
  if (input.razorpayEnabled && (!input.razorpayKeyId || !hasSecret)) {
    throw new ApiError(400, "Add your Razorpay Key ID and Key Secret to turn on online payments.");
  }
  if (input.razorpayKeyId && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(input.razorpayKeyId)) {
    throw new ApiError(400, "Razorpay Key ID should look like rzp_live_xxxx or rzp_test_xxxx.");
  }
  if (!input.upiEnabled && !input.codEnabled && !input.razorpayEnabled) {
    throw new ApiError(400, "Keep at least one payment method on so buyers can check out.");
  }
  await db.store.update({
    where: { id: store.id },
    data: {
      upiEnabled: input.upiEnabled,
      upiId: input.upiId,
      upiName: input.upiName,
      codEnabled: input.codEnabled,
      razorpayEnabled: input.razorpayEnabled,
      razorpayKeyId: input.razorpayKeyId,
      ...(input.razorpayKeySecret ? { razorpayKeySecretEnc: encrypt(input.razorpayKeySecret) } : {}),
      ...(input.razorpayWebhookSecret ? { razorpayWebhookSecEnc: encrypt(input.razorpayWebhookSecret) } : {}),
    },
  });
  await audit({ storeId: store.id, actorId: user.id, actorEmail: user.email, action: "settings.payments" });
  return ok({ ok: true });
});
