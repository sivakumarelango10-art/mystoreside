/** Pure loyalty maths, shared by server and UI. Amounts in paise. */

/** Points for an order: earnPer100 points per whole ₹100 of goods (shipping doesn't earn). */
export function pointsFor(goodsPaise: number, earnPer100: number) {
  if (goodsPaise <= 0 || earnPer100 <= 0) return 0;
  return Math.floor(goodsPaise / 10_000) * earnPer100;
}

/** What a number of points is worth, in whole rupees (paise rounded down to the rupee). */
export function pointsValue(points: number, pointValuePaise: number) {
  return Math.floor((points * pointValuePaise) / 100) * 100;
}

/** Can this balance be turned into a coupon of `points`? Returns a reason when not. */
export function redeemProblem(balance: number, points: number, minRedeem: number) {
  if (!Number.isInteger(points) || points <= 0) return "Choose how many points to use.";
  if (points < minRedeem) return `You can redeem ${minRedeem} points or more at a time.`;
  if (points > balance) return "You don't have that many points yet.";
  return null;
}
