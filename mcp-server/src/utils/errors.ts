/**
 * Error handling utilities for MCP tools
 */

/**
 * Standard error response format for MCP tools
 */
export interface ToolError {
  code: string;
  message: string;
  details?: string;
}

/**
 * Error codes for categorizing failures
 */
export const ErrorCode = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  API_ERROR: "API_ERROR",
  AUTHENTICATION_ERROR: "AUTHENTICATION_ERROR",
  RATE_LIMIT: "RATE_LIMIT",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCodeType = (typeof ErrorCode)[keyof typeof ErrorCode];

/**
 * Custom error class for MCP tool failures
 */
export class McpToolError extends Error {
  readonly code: ErrorCodeType;
  readonly details?: string;

  constructor(code: ErrorCodeType, message: string, details?: string) {
    super(message);
    this.name = "McpToolError";
    this.code = code;
    this.details = details;
  }

  toResponse(): string {
    const lines = [`**Error:** ${this.message}`, `**Code:** ${this.code}`];

    if (this.details) {
      lines.push(`**Details:** ${this.details}`);
    }

    return lines.join("\n");
  }
}

/**
 * Wrap an async tool function with error handling
 */
export function withErrorHandling<TInput, TOutput extends string>(
  fn: (input: TInput) => Promise<TOutput>
): (input: TInput) => Promise<TOutput> {
  return async (input: TInput): Promise<TOutput> => {
    try {
      return await fn(input);
    } catch (error) {
      if (error instanceof McpToolError) {
        return error.toResponse() as TOutput;
      }

      if (error instanceof Error) {
        // Parse common API errors
        const message = error.message.toLowerCase();

        if (message.includes("401") || message.includes("unauthorized")) {
          return new McpToolError(
            ErrorCode.AUTHENTICATION_ERROR,
            "Authentication failed",
            "Check that LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY are set correctly"
          ).toResponse() as TOutput;
        }

        if (message.includes("404") || message.includes("not found")) {
          return new McpToolError(
            ErrorCode.NOT_FOUND,
            "Resource not found",
            error.message
          ).toResponse() as TOutput;
        }

        if (message.includes("429") || message.includes("rate limit")) {
          return new McpToolError(
            ErrorCode.RATE_LIMIT,
            "Rate limit exceeded",
            "Wait a moment and try again"
          ).toResponse() as TOutput;
        }

        return new McpToolError(
          ErrorCode.API_ERROR,
          "API request failed",
          error.message
        ).toResponse() as TOutput;
      }

      return new McpToolError(
        ErrorCode.INTERNAL_ERROR,
        "An unexpected error occurred",
        String(error)
      ).toResponse() as TOutput;
    }
  };
}

/**
 * Format Zod validation errors for user display
 */
export function formatValidationError(errors: Array<{ path: string[]; message: string }>): string {
  const lines = ["**Validation Error**", ""];

  for (const err of errors) {
    const path = err.path.length > 0 ? err.path.join(".") : "input";
    lines.push(`- **${path}:** ${err.message}`);
  }

  return lines.join("\n");
}
