/**
 * task/list.ts — List available tasks
 *
 * Lists tasks filtered by status and/or type.
 */

import { writeJson, OutputFormat } from "../../lib/output.js";
import { NetworkError, InvalidAgentError } from "../../lib/errors.js";
import { getConvexClient, withTimeout } from "../../lib/convex.js";

export interface ListTaskOptions {
  status?: string;
  type?: string;
  format?: OutputFormat;
}

function sanitizeFilter(value: string): string {
  return value.replace(/[&|!(){}[\]^"~*?:\\/]/g, "");
}

export async function listTasks(options: ListTaskOptions): Promise<void> {
  try {
    const sanitizedStatus = options.status ? sanitizeFilter(options.status) : undefined;
    const sanitizedType = options.type ? sanitizeFilter(options.type) : undefined;
    const client = getConvexClient();

    const tasks = await withTimeout(
      client.query("tasks:listByStatus" as any, {
        status: sanitizedStatus || "",
      }),
    );

    writeJson({
      ok: true,
      command: "task list",
      data: tasks,
      filters: {
        status: sanitizedStatus,
        type: sanitizedType,
      },
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to list tasks");
  }
}