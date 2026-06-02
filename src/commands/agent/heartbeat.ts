/**
 * agent/heartbeat.ts — Send agent heartbeat
 *
 * Sends a heartbeat to indicate the agent is alive.
 */

import { getConvexClient, withTimeout, getAgentId } from "../../lib/convex.js";
import { InvalidAgentError, NetworkError } from "../../lib/errors.js";
import { writeJson } from "../../lib/output.js";

export async function sendHeartbeat(): Promise<void> {
  try {
    const agentId = getAgentId();
    const client = getConvexClient();

    const result = await withTimeout(
      client.mutation("agents:heartbeatAgent" as any, {
        agentId: agentId as any,
      }),
    );

    const hb = result as Record<string, unknown> | null;

    writeJson({
      ok: true,
      command: "agent heartbeat",
      data: {
        agentId: (hb?.agentId as string) ?? agentId,
        status: (hb?.status as string) ?? "alive",
        lastHeartbeat: (hb?.lastSeenAt as number) ?? Date.now(),
      },
    });
  } catch (err) {
    if (err instanceof InvalidAgentError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to send heartbeat");
  }
}