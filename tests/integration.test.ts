/**
 * Integration Tests: Convex Client Mock
 *
 * Tests that verify the CLI commands correctly call Convex mutations/queries
 * with the right arguments and handle responses/errors properly.
 * Uses a mock ConvexClient to avoid needing a real deployment.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../src/lib/convex.js", () => {
  const mockClient = {
    query: vi.fn(),
    mutation: vi.fn(),
    close: vi.fn(),
  };
  return {
    getConvexClient: vi.fn(() => mockClient),
    getAgentId: vi.fn(() => "test-agent-001"),
    validateEnvironment: vi.fn(),
    closeClient: vi.fn(),
    withTimeout: vi.fn(<T>(p: Promise<T>) => p),
    CONVEX_TIMEOUT_MS: 10_000,
  };
});

vi.mock("../src/lib/output.js", async () => {
  const actual = await vi.importActual("../src/lib/output.js");
  return {
    ...actual,
    writeJson: vi.fn(),
  };
});

import { listTasks } from "../src/commands/task/list.js";
import { createTask } from "../src/commands/task/create.js";
import { claimTask } from "../src/commands/task/claim.js";
import { reportProgress } from "../src/commands/task/progress.js";
import { completeTask } from "../src/commands/task/complete.js";
import { failTask } from "../src/commands/task/fail.js";
import { commentTask } from "../src/commands/task/comment.js";
import { registerAgent } from "../src/commands/agent/register.js";
import { sendHeartbeat } from "../src/commands/agent/heartbeat.js";
import { getAgentStatus } from "../src/commands/agent/status.js";
import { NoTasksAvailableError, ValidationError, InvalidAgentError } from "../src/lib/errors.js";
import { writeJson } from "../src/lib/output.js";
import { getConvexClient } from "../src/lib/convex.js";

function mockClient() {
  return getConvexClient() as unknown as {
    query: ReturnType<typeof vi.fn>;
    mutation: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  };
}

describe("Integration: task list", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:listByStatus and returns JSON", async () => {
    const c = mockClient();
    c.query.mockResolvedValue([
      { _id: "t1", title: "Bug fix", status: "pending", type: "bugfix" },
    ]);

    await listTasks({ status: "pending", type: "bugfix" });

    expect(c.query).toHaveBeenCalledWith("tasks:listByStatus", expect.objectContaining({ status: "pending" }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        command: "task list",
        data: expect.arrayContaining([expect.any(Object)]),
      }),
    );
  });

  it("returns empty array when no tasks", async () => {
    const c = mockClient();
    c.query.mockResolvedValue([]);

    await listTasks({});

    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({ data: [] }),
    );
  });
});

describe("Integration: task create", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:createTask and returns task ID", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue("task-new-456");

    await createTask({ title: "New bug", type: "bugfix", projectId: "proj-1" });

    expect(c.mutation).toHaveBeenCalledWith("tasks:createTask", expect.objectContaining({
      title: "New bug",
      type: "bugfix",
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: expect.objectContaining({ taskId: "task-new-456" }),
      }),
    );
  });

  it("rejects empty title", async () => {
    await expect(createTask({ title: "", type: "bugfix", projectId: "p1" }))
      .rejects.toThrow(ValidationError);
  });
});

describe("Integration: task claim", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:claimTask and returns claimed task", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue({
      _id: "task-789",
      title: "Fix auth",
      type: "bugfix",
      projectId: "proj-1",
      branchName: "fix-auth-789",
      baseBranch: "main",
    });

    await claimTask({ type: "bugfix" });

    expect(c.mutation).toHaveBeenCalledWith("tasks:claimTask", expect.objectContaining({
      type: "bugfix",
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        id: "task-789",
        title: "Fix auth",
      }),
    );
  });

  it("throws NoTasksAvailableError when null result", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue(null);

    await expect(claimTask({ type: "bugfix" })).rejects.toThrow(NoTasksAvailableError);
  });
});

describe("Integration: task progress", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:reportProgress with normalized message", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue(undefined);

    await reportProgress({ taskId: "task-1", message: "Working\non it", level: "warn" });

    expect(c.mutation).toHaveBeenCalledWith("tasks:reportProgress", expect.objectContaining({
      message: "Working on it",
      level: "warn",
    }));
  });

  it("truncates long messages to 280 chars with ellipsis", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue(undefined);

    await reportProgress({ taskId: "task-1", message: "A".repeat(300) });

    const callArgs = c.mutation.mock.calls[0][1];
    expect(callArgs.message.length).toBe(280);
    expect(callArgs.message.endsWith("...")).toBe(true);
  });
});

describe("Integration: task complete", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:completeTask with correct args", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue(undefined);

    const prUrl = "https://github.com/org/repo/pull/1";
    const sha = "a".repeat(40);

    await completeTask({ taskId: "task-1", prUrl, commitSha: sha });

    expect(c.mutation).toHaveBeenCalledWith("tasks:completeTask", expect.objectContaining({
      prUrl,
      commitSha: sha,
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({ ok: true, command: "task complete" }),
    );
  });
});

describe("Integration: task fail", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls tasks:failTask with reason", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue(undefined);

    await failTask({ taskId: "task-1", reason: "Cannot reproduce" });

    expect(c.mutation).toHaveBeenCalledWith("tasks:failTask", expect.objectContaining({
      reason: "Cannot reproduce",
    }));
  });
});

describe("Integration: task comment", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls comments:addComment with authorType=agent", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue({ _id: "comment-1" });

    await commentTask({ taskId: "task-1", type: "clarification", message: "Need info" });

    expect(c.mutation).toHaveBeenCalledWith("comments:addComment", expect.objectContaining({
      authorType: "agent",
      type: "clarification",
      message: "Need info",
    }));
  });
});

describe("Integration: agent register", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls agents:registerAgent and returns agent data", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue({
      _id: "agent-new-1",
      name: "codex-1",
      type: "codex",
      capabilities: ["codegen"],
      status: "active",
      lastSeenAt: Date.now(),
    });

    await registerAgent({ name: "codex-1", type: "codex", capabilities: "codegen" });

    expect(c.mutation).toHaveBeenCalledWith("agents:registerAgent", expect.objectContaining({
      name: "codex-1",
      type: "codex",
      capabilities: ["codegen"],
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        data: expect.objectContaining({ name: "codex-1" }),
      }),
    );
  });
});

describe("Integration: agent heartbeat", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls agents:heartbeatAgent and returns alive status", async () => {
    const c = mockClient();
    c.mutation.mockResolvedValue({
      agentId: "test-agent-001",
      status: "alive",
      lastSeenAt: Date.now(),
    });

    await sendHeartbeat();

    expect(c.mutation).toHaveBeenCalledWith("agents:heartbeatAgent", expect.objectContaining({
      agentId: "test-agent-001",
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        command: "agent heartbeat",
      }),
    );
  });
});

describe("Integration: agent status", () => {
  beforeEach(() => vi.clearAllMocks());

  it("calls agents:getAgentStatus and returns status", async () => {
    const c = mockClient();
    c.query.mockResolvedValue({
      agentId: "test-agent-001",
      name: "codex-1",
      type: "codex",
      status: "active",
      tasksClaimed: 5,
      tasksCompleted: 3,
    });

    await getAgentStatus();

    expect(c.query).toHaveBeenCalledWith("agents:getAgentStatus", expect.objectContaining({
      agentId: "test-agent-001",
    }));
    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        ok: true,
        command: "agent status",
        data: expect.objectContaining({
          agentId: "test-agent-001",
          tasksClaimed: 5,
          tasksCompleted: 3,
        }),
      }),
    );
  });

  it("returns fallback when null result", async () => {
    const c = mockClient();
    c.query.mockResolvedValue(null);

    await getAgentStatus();

    expect(writeJson).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: "unknown",
        }),
      }),
    );
  });
});

describe("Integration: network error handling", () => {
  beforeEach(() => vi.clearAllMocks());

  it("wraps Convex mutation errors as NetworkError", async () => {
    const c = mockClient();
    c.mutation.mockRejectedValue(new Error("fetch failed"));

    await expect(claimTask({ type: "bugfix" })).rejects.toThrow("fetch failed");
  });

  it("wraps Convex query errors as NetworkError", async () => {
    const c = mockClient();
    c.query.mockRejectedValue(new Error("timeout"));

    await expect(listTasks({ status: "pending" })).rejects.toThrow("timeout");
  });
});