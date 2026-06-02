/**
 * E2E Tests: Task Workflows
 *
 * Tests the complete task lifecycle: claim → progress → complete/fail
 *
 * Happy-path tests require a real Convex deployment (set CONVEX_URL and POMOTASK_AGENT_ID).
 * Validation tests run without a backend and verify CLI input handling and exit codes.
 */

import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { CliResult, parseJsonOutput, parseJsonOutputAs, runCli, TEST_ENV } from "./helpers.js";

const CONVEX_AVAILABLE = Boolean(
  process.env.CONVEX_URL && process.env.POMOTASK_AGENT_ID &&
  process.env.CONVEX_URL !== "https://dummy.convex.cloud",
);

const describeIf = (condition: boolean) => condition ? describe : describe.skip;
const validPrUrl = "https://github.com/org/repo/pull/123";
const validCommitSha = "abcdef0123456789abcdef0123456789abcdef01";

describeIf(CONVEX_AVAILABLE)("task claim - E2E (with backend)", () => {
  it("should claim a task and return task details with exit code 0", async () => {
    const result = await runCli(["task", "claim", "--type", "bugfix"], {
      env: TEST_ENV,
    });

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task claim",
    });
  });
});

describe("task claim - E2E (validation only)", () => {
  it("should reject empty type with exit code 3", async () => {
    const result = await runCli(["task", "claim", "--type", ""], {
      env: TEST_ENV,
    });

    expect(result.exitCode).toBe(3);
  });

  it("should reject whitespace-only type with exit code 3", async () => {
    const result = await runCli(["task", "claim", "--type", "   "], {
      env: TEST_ENV,
    });

    expect(result.exitCode).toBe(3);
  });
});

describe("task claim - E2E (environment validation)", () => {
  it("should exit with code 4 when CONVEX_URL is missing", async () => {
    const env = { ...TEST_ENV };
    delete env.CONVEX_URL;
    const result = await runCli(["task", "claim", "--type", "bugfix"], { env });

    expect(result.exitCode).toBe(4);
    expect(result.stderr).toContain("CONVEX_URL is required");
  });

  it("should exit with code 4 when POMOTASK_AGENT_ID is missing", async () => {
    const env = { ...TEST_ENV };
    delete env.POMOTASK_AGENT_ID;
    const result = await runCli(["task", "claim", "--type", "bugfix"], { env });

    expect(result.exitCode).toBe(4);
    expect(result.stderr).toContain("POMOTASK_AGENT_ID is required");
  });
});

describeIf(CONVEX_AVAILABLE)("task progress - E2E (with backend)", () => {
  it("should report progress with default level info", async () => {
    const result = await runCli(
      ["task", "progress", "task-123", "Working on fix"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task progress",
      level: "info",
    });
  });

  it("should support warn level", async () => {
    const result = await runCli(
      ["task", "progress", "task-123", "Warning: may break", "--level", "warn"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output.level).toBe("warn");
  });

  it("should truncate message longer than 280 characters", async () => {
    const longMessage = "A".repeat(500);
    const result = await runCli(
      ["task", "progress", "task-123", longMessage],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output.message.length).toBe(280);
    expect(output.message.endsWith("...")).toBe(true);
  });
});

describeIf(CONVEX_AVAILABLE)("task complete - E2E (with backend)", () => {
  it("should complete task with valid PR URL and commit SHA", async () => {
    const result = await runCli(
      ["task", "complete", "task-123", "--pr-url", validPrUrl, "--commit-sha", validCommitSha],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task complete",
      taskId: "task-123",
      prUrl: validPrUrl,
      commitSha: validCommitSha,
    });
  });
});

describe("task complete - E2E (validation only)", () => {
  it("should reject invalid PR URL with exit code 3", async () => {
    const result = await runCli(
      ["task", "complete", "task-123", "--pr-url", "not-a-url", "--commit-sha", validCommitSha],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
    expect(result.stderr).toContain("Invalid PR URL");
  });

  it("should reject invalid commit SHA length with exit code 3", async () => {
    const result = await runCli(
      ["task", "complete", "task-123", "--pr-url", validPrUrl, "--commit-sha", "abc123"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
    expect(result.stderr).toContain("Invalid commit SHA");
  });

  it("should reject non-hex commit SHA with exit code 3", async () => {
    const result = await runCli(
      ["task", "complete", "task-123", "--pr-url", validPrUrl, "--commit-sha", "gggggggggggggggggggggggggggggggggggggggg"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
    expect(result.stderr).toContain("Invalid commit SHA");
  });
});

describeIf(CONVEX_AVAILABLE)("task fail - E2E (with backend)", () => {
  it("should fail task with reason", async () => {
    const result = await runCli(
      ["task", "fail", "task-123", "--reason", "Cannot reproduce issue"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task fail",
      taskId: "task-123",
      reason: "Cannot reproduce issue",
    });
  });
});

describe("task fail - E2E (validation only)", () => {
  it("should reject empty reason with exit code 3", async () => {
    const result = await runCli(
      ["task", "fail", "task-123", "--reason", ""],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
    expect(result.stderr).toContain("--reason is required");
  });
});

describeIf(CONVEX_AVAILABLE)("task list - E2E (with backend)", () => {
  it("should list tasks with filters", async () => {
    const result = await runCli(
      ["task", "list", "--status", "pending", "--type", "bugfix"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({ ok: true, command: "task list" });
    expect(Array.isArray(output.data)).toBe(true);
  });
});

describeIf(CONVEX_AVAILABLE)("task create - E2E (with backend)", () => {
  it("should create a task with required fields", async () => {
    const result = await runCli(
      ["task", "create", "--title", "Fix bug in auth", "--type", "bugfix", "--project", "proj-1"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task create",
    });
  });
});

describeIf(CONVEX_AVAILABLE)("task comment - E2E (with backend)", () => {
  it("should add a comment to a task", async () => {
    const result = await runCli(
      ["task", "comment", "task-123", "--type", "clarification", "--message", "Need more details"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(0);
    const output = parseJsonOutput(result.stdout);
    expect(output).toMatchObject({
      ok: true,
      command: "task comment",
    });
  });
});

describe("task comment - E2E (validation only)", () => {
  it("should reject empty type with exit code 3", async () => {
    const result = await runCli(
      ["task", "comment", "task-123", "--type", "   ", "--message", "Some message"],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
  });

  it("should reject empty message with exit code 3", async () => {
    const result = await runCli(
      ["task", "comment", "task-123", "--type", "clarification", "--message", "   "],
      { env: TEST_ENV },
    );

    expect(result.exitCode).toBe(3);
  });
});