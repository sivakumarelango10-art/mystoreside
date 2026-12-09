import { z } from "zod";

export const loyaltySettingsSchema = z.object({
  loyaltyEnabled: z.boolean(),
  loyaltyEarnPer100: z.number().int().min(1, "At least 1 point").max(100),
  loyaltyPointValue: z.number().int().min(1).max(10_000),
  loyaltyMinRedeem: z.number().int().min(1).max(100_000),
  referralEnabled: z.boolean(),
  referralPercent: z.number().int().min(1).max(50, "Keep referral discounts at 50% or less"),
  referralReward: z.number().int().min(0).max(100_000),
});
export type LoyaltySettings = z.infer<typeof loyaltySettingsSchema>;
