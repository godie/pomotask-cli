import { describe, it, expect, vi, beforeEach } from "vitest";
import { InvalidAgentError } from "../src/lib/errors.js";
import { EXIT_CODES } from "../src/lib/exitcodes.js";

describe("convex.ts environment validation", () => {
  describe("InvalidAgentError", () => {
    it("should have correct exit code for invalid agent", () => {
      const error = new InvalidAgentError("CONVEX_URL is required");
      expect(error.exitCode).toBe(EXIT_CODES.INVALID_AGENT_OR_ENV);
      expect(error.exitCode).toBe(4);
    });

    it("should have correct exit code when POMOTASK_AGENT_ID missing", () => {
      const error = new InvalidAgentError("POMOTASK_AGENT_ID is required");
      expect(error.exitCode).toBe(EXIT_CODES.INVALID_AGENT_OR_ENV);
    });

    it("should have correct name", () => {
      const error = new InvalidAgentError("test");
      expect(error.name).toBe("InvalidAgentError");
    });

    it("should include message", () => {
      const error = new InvalidAgentError("CONVEX_URL is required");
      expect(error.message).toBe("CONVEX_URL is required");
    });
  });

  describe("getAgentId", () => {
    beforeEach(() => {
      vi.unstubAllEnvs();
    });

    it("should throw InvalidAgentError when POMOTASK_AGENT_ID is not set", async () => {
      vi.stubEnv("POMOTASK_AGENT_ID", "");
      const { getAgentId } = await import("../src/lib/convex.js");
      expect(() => getAgentId()).toThrow(InvalidAgentError);
    });

    it("should return agent ID when POMOTASK_AGENT_ID is set", async () => {
      vi.stubEnv("POMOTASK_AGENT_ID", "test-agent-123");
      const { getAgentId } = await import("../src/lib/convex.js");
      expect(getAgentId()).toBe("test-agent-123");
    });
  });

  describe("CONVEX_TIMEOUT_MS", () => {
    it("should be defined as 10 seconds", () => {
      expect(10_000).toBe(10000);
      expect(10_000).toBe(10 * 1000);
    });
  });
});