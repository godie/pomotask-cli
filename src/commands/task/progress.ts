/**
 * task/progress.ts — Report progress on a task
 *
 * Reports progress with optional level (info|warn|error).
 * Normalizes message to single line, truncates to 280 chars.
 */

import { writeJson } from "../../lib/output.js";
import { normalizeProgressMessage } from "../../lib/index.js";
import { NetworkError, InvalidAgentError } from "../../lib/errors.js";
import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";

export interface ProgressOptions {
  taskId: string;
  message: string;
  level?: "info" | "warn" | "error";
}

export async function reportProgress(options: ProgressOptions): Promise<void> {
  try {
    const normalizedMessage = normalizeProgressMessage(options.message);
    const level: "info" | "warn" | "error" = options.level || "info";
    const agentId = getAgentId();
    const client = getConvexClient();

    await withTimeout(
      client.mutation("tasks:reportProgress" as any, {
        taskId: options.taskId as any,
        agentId: agentId as any,
        message: normalizedMessage,
        level,
      }),
    );

    writeJson({
      ok: true,
      command: "task progress",
      taskId: options.taskId,
      message: normalizedMessage,
      level,
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to report progress");
  }
}