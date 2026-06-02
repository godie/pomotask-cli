/**
 * agent/heartbeat.ts — Send agent heartbeat
 *
 * Sends a heartbeat to indicate the agent is alive.
 * Backend function not yet implemented — uses local placeholder.
 */

import { getAgentId } from "../../lib/convex.js";
import { InvalidAgentError, NetworkError } from "../../lib/errors.js";
import { writeJson } from "../../lib/output.js";

export async function sendHeartbeat(): Promise<void> {
  try {
    const agentId = getAgentId();

    // TODO: Backend agent heartbeat function not yet implemented
    // When api.agents.heartbeatAgent is available:
    // const client = getConvexClient();
    // await withTimeout(client.mutation(api.agents.heartbeatAgent, { agentId }));

    writeJson({
      ok: true,
      command: "agent heartbeat",
      data: {
        agentId,
        status: "alive",
        lastHeartbeat: new Date().toISOString(),
      },
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to send heartbeat");
  }
}