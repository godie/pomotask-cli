/**
 * agent/register.ts — Register a new agent
 *
 * Registers an agent with name, type, and capabilities.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError } from "../../lib/errors.js";
import { getConvexClient, withTimeout } from "../../lib/convex.js";

export interface RegisterAgentOptions {
  name: string;
  type: string;
  capabilities: string;
}

function parseCapabilities(capabilitiesStr: string): string[] {
  return capabilitiesStr
    .split(",")
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

export async function registerAgent(options: RegisterAgentOptions): Promise<void> {
  try {
    if (!options.name || options.name.trim() === "") {
      throw new ValidationError("--name is required");
    }

    if (!options.type || options.type.trim() === "") {
      throw new ValidationError("--type is required");
    }

    const capabilities = options.capabilities
      ? parseCapabilities(options.capabilities)
      : [];

    const client = getConvexClient();

    const result = await withTimeout(
      client.mutation("agents:registerAgent" as any, {
        name: options.name,
        type: options.type,
        capabilities,
      }),
    );

    const agent = result as Record<string, unknown> | null;

    writeJson({
      ok: true,
      command: "agent register",
      data: {
        agentId: agent?._id as string ?? `agent-${Date.now()}`,
        name: options.name,
        type: options.type,
        capabilities,
        status: agent?.status as string ?? "active",
        registeredAt: agent?.lastSeenAt as number ?? Date.now(),
      },
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof NetworkError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to register agent");
  }
}