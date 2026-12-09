import { ApiError, ok, route } from "@/lib/api";
import { apiAdmin } from "@/lib/auth";
import { retryDeadJob } from "@/lib/queue";
import { audit } from "@/lib/audit";

type Ctx = { params: Promise<{ id: string }> };

/** Puts a dead-lettered job back in the queue with a fresh set of attempts. */
export const POST = route<Ctx>(async (_req, { params }) => {
  const admin = await apiAdmin();
  const { id } = await params;
  if (!(await retryDeadJob(id))) throw new ApiError(409, "Only failed jobs can be retried.");
  await audit({ actorId: admin.id, actorEmail: admin.email, action: "job.retry", target: id });
  return ok({ queued: true });
});
