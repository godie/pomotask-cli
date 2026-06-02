/**
 * agent/status.ts — Get agent status
 *
 * Retrieves status for the current agent.
 */

import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";
import { InvalidAgentError, NetworkError } from "../../lib/errors.js";
import { writeJson } from "../../lib/output.js";

export async function getAgentStatus(): Promise<void> {
  try {
    const agentId = getAgentId();
    const client = getConvexClient();

    const result = await withTimeout(
      client.query("agents:getAgentStatus" as any, {
        agentId: agentId as any,
      }),
    );

    const status = result as Record<string, unknown> | null;

    writeJson({
      ok: true,
      command: "agent status",
      data: status ?? {
        agentId,
        status: "unknown",
        tasksClaimed: 0,
        tasksCompleted: 0,
        lastActive: Date.now(),
      },
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to get agent status");
  }
}