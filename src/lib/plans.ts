import type { Plan } from "@prisma/client";

export type PlanLimits = {
  id: Plan;
  name: string;
  monthly: number; // paise
  yearly: number; // paise
  blurb: string;
  products: number; // Infinity = unlimited
  ordersPerMonth: number;
  categories: number;
  photosPerProduct: number;
  aiCredits: number;
  /** Campaign emails a month. */
  emailsPerMonth: number;
  coupons: boolean;
  csvImport: boolean;
  weightShipping: boolean;
  advancedAnalytics: boolean;
  cartNudges: boolean;
  themeCustomization: boolean;
  highlights: string[];
};

export const PLANS: Record<Plan, PlanLimits> = {
  FREE: {
    id: "FREE",
    name: "Starter",
    monthly: 0,
    yearly: 0,
    blurb: "Try selling with a real store link. No card needed.",
    products: 10,
    ordersPerMonth: 10,
    categories: 2,
    photosPerProduct: 4,
    aiCredits: 3,
    emailsPerMonth: 500,
    coupons: false,
    csvImport: false,
    weightShipping: false,
    advancedAnalytics: false,
    cartNudges: false,
    themeCustomization: false,
    highlights: [
      "10 products, 2 categories",
      "10 orders a month",
      "UPI, COD and Razorpay checkout",
      "Abandoned cart list",
      "Visual store builder and templates",
      "3 AI descriptions a month",
    ],
  },
  GROWTH: {
    id: "GROWTH",
    name: "Growth",
    monthly: 34900,
    yearly: 349000,
    blurb: "For sellers getting steady orders every week.",
    products: 150,
    ordersPerMonth: 300,
    categories: Infinity,
    photosPerProduct: 8,
    aiCredits: 60,
    emailsPerMonth: 5_000,
    coupons: true,
    csvImport: true,
    weightShipping: true,
    advancedAnalytics: true,
    cartNudges: true,
    themeCustomization: true,
    highlights: [
      "150 products, unlimited categories",
      "300 orders a month",
      "Coupons and cart-recovery nudges",
      "Bulk CSV import",
      "Weight-based shipping",
      "Full analytics, countdowns, pop-ups and custom CSS",
      "60 AI descriptions a month",
    ],
  },
  PRO: {
    id: "PRO",
    name: "Pro",
    monthly: 89900,
    yearly: 799000,
    blurb: "No caps. For brands running on volume.",
    products: Infinity,
    ordersPerMonth: Infinity,
    categories: Infinity,
    photosPerProduct: 12,
    aiCredits: 200,
    emailsPerMonth: 50_000,
    coupons: true,
    csvImport: true,
    weightShipping: true,
    advancedAnalytics: true,
    cartNudges: true,
    themeCustomization: true,
    highlights: [
      "Unlimited products and orders",
      "12 photos per product",
      "Everything in Growth",
      "200 AI descriptions a month",
      "Priority support",
    ],
  },
};

export const planOrder: Plan[] = ["FREE", "GROWTH", "PRO"];

export function limitLabel(n: number) {
  return n === Infinity ? "Unlimited" : n.toLocaleString("en-IN");
}

export function monthKey(d = new Date()) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function startOfMonth(d = new Date()) {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
}
