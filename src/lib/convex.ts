import { ConvexClient } from "convex/browser";
import { InvalidAgentError, NetworkError } from "./errors.js";

function getEnvVar(name: string): string | undefined {
  return process.env[name];
}

export function validateEnvironment(): void {
  const url = getEnvVar("CONVEX_URL");
  const agentId = getEnvVar("POMOTASK_AGENT_ID");
  if (!url || !agentId) {
    throw new InvalidAgentError(
      !url ? "CONVEX_URL is required" : "POMOTASK_AGENT_ID is required",
    );
  }
}

export function getAgentId(): string {
  const id = getEnvVar("POMOTASK_AGENT_ID");
  if (!id) {
    throw new InvalidAgentError("POMOTASK_AGENT_ID is required");
  }
  return id;
}

let convexClient: ConvexClient | null = null;

export function getConvexClient(): ConvexClient {
  if (!convexClient) {
    const url = getEnvVar("CONVEX_URL");
    if (!url) {
      throw new InvalidAgentError("CONVEX_URL is required");
    }
    convexClient = new ConvexClient(url);
  }
  return convexClient;
}

export function closeClient(): void {
  if (convexClient) {
    convexClient.close();
    convexClient = null;
  }
}

export const CONVEX_TIMEOUT_MS = 10_000;

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number = CONVEX_TIMEOUT_MS,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new NetworkError(`Operation timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
  }
}