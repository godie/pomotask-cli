/**
 * agent/register.ts — Register a new agent
 *
 * Registers an agent with name, type, and capabilities.
 * Backend function not yet implemented — uses local placeholder.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError } from "../../lib/errors.js";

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

    // TODO: Backend agent register function not yet implemented
    // When api.agents.registerAgent is available:
    // const client = getConvexClient();
    // const result = await withTimeout(
    //   client.mutation(api.agents.registerAgent, {
    //     name: options.name,
    //     type: options.type,
    //     capabilities,
    //   }),
    // );

    writeJson({
      ok: true,
      command: "agent register",
      data: {
        agentId: `agent-${Date.now()}`,
        name: options.name,
        type: options.type,
        capabilities,
        registeredAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof NetworkError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to register agent");
  }
}