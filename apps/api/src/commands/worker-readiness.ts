import { rm, writeFile } from "node:fs/promises";

// An optional container startup probe; not a database/Redis availability probe.
export async function resetWorkerReadiness() {
  if (process.env.WORKER_READY_FILE)
    await rm(process.env.WORKER_READY_FILE, { force: true });
}

export async function markWorkerReady() {
  if (process.env.WORKER_READY_FILE)
    await writeFile(process.env.WORKER_READY_FILE, "ready\n", { mode: 0o600 });
}
