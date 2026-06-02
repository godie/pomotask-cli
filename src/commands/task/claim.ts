/**
 * task/claim.ts — Claim an available task
 *
 * Claims a task of the specified type for the current agent.
 */

import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";
import { writeJson, OutputFormat } from "../../lib/output.js";
import { NetworkError, NoTasksAvailableError, ValidationError, InvalidAgentError } from "../../lib/errors.js";

export interface ClaimTaskOptions {
  type: string;
  format?: OutputFormat;
}

export async function claimTask(options: ClaimTaskOptions): Promise<void> {
  try {
    if (!options.type || options.type.trim() === "") {
      throw new ValidationError("--type is required");
    }

    const agentId = getAgentId();
    const client = getConvexClient();

    const result = await withTimeout(
      client.mutation("tasks:claimTask" as any, {
        agentId: agentId as any,
        type: options.type,
      }),
    );

    if (!result) {
      throw new NoTasksAvailableError();
    }

    const task = result as Record<string, unknown>;

    writeJson({
      ok: true,
      command: "task claim",
      id: task._id as string,
      title: task.title as string,
      type: options.type,
      projectId: task.projectId as string,
      branchName: task.branchName as string | undefined,
      baseBranch: task.baseBranch as string | undefined,
    });
  } catch (err) {
    if (err instanceof NoTasksAvailableError || err instanceof ValidationError || err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to claim task");
  }
}