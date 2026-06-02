/**
 * agent/status.ts — Get agent status
 *
 * Retrieves status for the current agent.
 * Backend function not yet implemented — uses local placeholder.
 */

import { getAgentId } from "../../lib/convex.js";
import { InvalidAgentError, NetworkError } from "../../lib/errors.js";
import { writeJson } from "../../lib/output.js";

export async function getAgentStatus(): Promise<void> {
  try {
    const agentId = getAgentId();

    // TODO: Backend agent status function not yet implemented
    // When api.agents.getAgentStatus is available:
    // const client = getConvexClient();
    // const status = await withTimeout(client.query(api.agents.getAgentStatus, { agentId }));

    writeJson({
      ok: true,
      command: "agent status",
      data: {
        agentId,
        status: "active",
        tasksClaimed: 0,
        tasksCompleted: 0,
        lastActive: new Date().toISOString(),
      },
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to get agent status");
  }
}