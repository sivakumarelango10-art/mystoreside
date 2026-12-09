import { ApiError } from "./api";
import { log } from "./log";

/**
 * Circuit breaker for third-party services (Higgsfield, AI writing). After `threshold` failures in a row
 * the circuit opens and calls fail fast with a 503 for `coolDownMs`, so a slow or broken provider can't
 * tie up the store's own requests. One trial call is let through after the cool-down.
 * State is per instance, which is what we want: each instance protects its own capacity.
 */

type State = { failures: number; openUntil: number; trial: boolean };
const states = new Map<string, State>();

export function breakerState(name: string) {
  return states.get(name) ?? { failures: 0, openUntil: 0, trial: false };
}

export async function withBreaker<T>(name: string, label: string, fn: () => Promise<T>, opts: { threshold?: number; coolDownMs?: number; isFailure?: (e: unknown) => boolean } = {}): Promise<T> {
  const { threshold = 5, coolDownMs = 30_000 } = opts;
  const isFailure = opts.isFailure ?? ((e) => !(e instanceof ApiError) || e.status >= 500);
  const s = breakerState(name);
  const now = Date.now();
  if (s.openUntil > now) throw new ApiError(503, `${label} is having trouble right now. Try again in a minute.`);
  if (s.openUntil && s.trial) throw new ApiError(503, `${label} is having trouble right now. Try again in a minute.`);
  if (s.openUntil) s.trial = true;
  try {
    const out = await fn();
    states.set(name, { failures: 0, openUntil: 0, trial: false });
    return out;
  } catch (e) {
    if (isFailure(e)) {
      const failures = s.failures + 1;
      const open = failures >= threshold;
      states.set(name, { failures, openUntil: open ? now + coolDownMs : 0, trial: false });
      if (open) log("warn", "circuit opened", { service: name, failures });
    } else {
      states.set(name, { ...s, trial: false });
    }
    throw e;
  }
}
