/**
 * Zod schemas for trace-related tool inputs
 */

import { z } from "zod";

/**
 * Schema for listing traces with pagination and filtering
 */
export const ListTracesInputSchema = z.object({
  page: z
    .number()
    .int()
    .min(1)
    .optional()
    .default(1)
    .describe("Page number (1-indexed)"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(10)
    .describe("Number of traces per page (max 100)"),
  userId: z
    .string()
    .optional()
    .describe("Filter by user ID"),
  sessionId: z
    .string()
    .optional()
    .describe("Filter by session ID"),
  name: z
    .string()
    .optional()
    .describe("Filter by trace name (exact match)"),
  tags: z
    .array(z.string())
    .optional()
    .describe("Filter by tags (traces must have all specified tags)"),
  fromTimestamp: z
    .string()
    .datetime()
    .optional()
    .describe("Filter traces created after this ISO timestamp"),
  toTimestamp: z
    .string()
    .datetime()
    .optional()
    .describe("Filter traces created before this ISO timestamp"),
});

export type ListTracesInput = z.infer<typeof ListTracesInputSchema>;

/**
 * Schema for getting a single trace by ID
 */
export const GetTraceInputSchema = z.object({
  traceId: z
    .string()
    .min(1)
    .describe("The unique identifier of the trace to retrieve"),
});

export type GetTraceInput = z.infer<typeof GetTraceInputSchema>;
