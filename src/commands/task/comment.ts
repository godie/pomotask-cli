/**
 * task/comment.ts — Add a comment to a task
 *
 * Adds a comment to a task with type and message.
 * Backend function not yet implemented — uses local placeholder.
 */

import { writeJson } from "../../lib/output.js";
import { NetworkError, ValidationError } from "../../lib/errors.js";

export interface CommentTaskOptions {
  taskId: string;
  type: string;
  message: string;
}

const VALID_COMMENT_TYPES = ["clarification", "response", "context", "progress"];

function isValidCommentType(type: string): boolean {
  return VALID_COMMENT_TYPES.includes(type.toLowerCase());
}

function isValidMessage(message: string): boolean {
  return message.trim().length > 0;
}

export async function commentTask(options: CommentTaskOptions): Promise<void> {
  try {
    if (!options.type || !options.message) {
      throw new ValidationError("--type and --message are required");
    }

    if (!isValidCommentType(options.type)) {
      throw new ValidationError(`Invalid comment type. Must be one of: ${VALID_COMMENT_TYPES.join(", ")}`);
    }

    if (!isValidMessage(options.message)) {
      throw new ValidationError("Comment message cannot be empty.");
    }

    // TODO: Backend comment function not yet implemented
    // When api.comments.addComment is available:
    // const client = getConvexClient();
    // await withTimeout(
    //   client.mutation(api.comments.addComment, {
    //     taskId: options.taskId,
    //     authorId: getAgentId(),
    //     authorType: "agent",
    //     type: options.type,
    //     message: options.message,
    //   }),
    // );

    writeJson({
      ok: true,
      command: "task comment",
      taskId: options.taskId,
      type: options.type,
      message: options.message,
    });
  } catch (err) {
    if (err instanceof ValidationError || err instanceof NetworkError) {
      throw err;
    }
    throw new NetworkError(err instanceof Error ? err.message : "Failed to add comment");
  }
}