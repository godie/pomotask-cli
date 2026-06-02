/**
 * task/fail.ts — Mark a task as failed
 *
 * Marks a task as failed with a reason.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError, InvalidAgentError } from "../../lib/errors.js";
import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";

export interface FailTaskOptions {
  taskId: string;
  reason: string;
}

export async function failTask(options: FailTaskOptions): Promise<void> {
  try {
    if (!options.reason) {
      throw new ValidationError("--reason is required");
    }

    const agentId = getAgentId();
    const client = getConvexClient();

    await withTimeout(
      client.mutation("tasks:failTask" as any, {
        taskId: options.taskId as any,
        agentId: agentId as any,
        reason: options.reason,
      }),
    );

    writeJson({
      ok: true,
      command: "task fail",
      taskId: options.taskId,
      reason: options.reason,
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to mark task as failed");
  }
}