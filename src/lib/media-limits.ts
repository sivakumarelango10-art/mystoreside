import type { Plan } from "@prisma/client";

/** How many files each plan's media library holds. */
export const MEDIA_LIMITS: Record<Plan, number> = { FREE: 60, GROWTH: 1000, PRO: 5000 };
