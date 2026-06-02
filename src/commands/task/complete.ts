/**
 * task/complete.ts — Mark a task as completed
 *
 * Completes a task with PR URL and commit SHA.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError, InvalidAgentError } from "../../lib/errors.js";
import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";

export interface CompleteTaskOptions {
  taskId: string;
  prUrl: string;
  commitSha: string;
}

function isValidPrUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidCommitSha(sha: string): boolean {
  const isHex = /^[a-fA-F0-9]+$/.test(sha);
  return isHex && (sha.length === 40 || sha.length === 64);
}

export async function completeTask(options: CompleteTaskOptions): Promise<void> {
  try {
    if (!options.prUrl || !options.commitSha) {
      throw new ValidationError("--pr-url and --commit-sha are required");
    }

    if (!isValidPrUrl(options.prUrl)) {
      throw new ValidationError("Invalid PR URL format. Must be a valid HTTP(S) URL.");
    }

    if (!isValidCommitSha(options.commitSha)) {
      throw new ValidationError("Invalid commit SHA format. Must be 40 (SHA-1) or 64 (SHA-256) hex characters.");
    }

    const agentId = getAgentId();
    const client = getConvexClient();

    await withTimeout(
      client.mutation("tasks:completeTask" as any, {
        taskId: options.taskId as any,
        agentId: agentId as any,
        prUrl: options.prUrl,
        commitSha: options.commitSha,
      }),
    );

    writeJson({
      ok: true,
      command: "task complete",
      taskId: options.taskId,
      prUrl: options.prUrl,
      commitSha: options.commitSha,
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to complete task");
  }
}