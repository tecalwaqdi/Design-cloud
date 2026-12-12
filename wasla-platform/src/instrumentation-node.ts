/** يشغّل منفّذ المهام داخل خادم Next عند تفعيل JOBS_INLINE (مناسب لخادم واحد) */
import { runDueJobs } from "./server/job-runner";

const g = globalThis as unknown as { __waslaJobs?: NodeJS.Timeout };

if (process.env.JOBS_INLINE === "true" && !g.__waslaJobs) {
  const tick = () => runDueJobs(50).catch((e) => console.error("[jobs]", e));
  g.__waslaJobs = setInterval(tick, 20_000);
  setTimeout(tick, 3_000);
}
