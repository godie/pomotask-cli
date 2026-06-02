/**
 * task/create.ts — Create a new task
 *
 * Creates a new task with title, type, and project ID.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError, InvalidAgentError } from "../../lib/errors.js";
import { getConvexClient, withTimeout } from "../../lib/convex.js";

export interface CreateTaskOptions {
  title: string;
  type: string;
  projectId: string;
}

export async function createTask(options: CreateTaskOptions): Promise<void> {
  try {
    if (!options.title || !options.type || !options.projectId) {
      throw new ValidationError("--title, --type, and --project are required");
    }

    const client = getConvexClient();

    const taskId = await withTimeout(
      client.mutation("tasks:createTask" as any, {
        projectId: options.projectId as any,
        title: options.title,
        type: options.type,
      }),
    );

    writeJson({
      ok: true,
      command: "task create",
      data: {
        taskId: taskId as string,
        title: options.title,
        type: options.type,
        projectId: options.projectId,
      },
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof NetworkError || err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to create task");
  }
}