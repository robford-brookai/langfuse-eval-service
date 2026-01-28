/**
 * Trace inspection tools for Langfuse MCP server
 */

import type { LangfuseClient } from "../services/langfuse-client.js";
import { formatTrace, formatTraceList } from "../utils/formatters.js";

export interface ListTracesInput {
  page?: number;
  limit?: number;
  userId?: string;
  sessionId?: string;
  name?: string;
  tags?: string[];
  fromTimestamp?: string;
  toTimestamp?: string;
}

export interface GetTraceInput {
  traceId: string;
}

/**
 * List traces with pagination and filtering
 */
export async function listTraces(
  client: LangfuseClient,
  input: ListTracesInput
): Promise<string> {
  const result = await client.listTraces({
    page: input.page,
    limit: input.limit,
    userId: input.userId,
    sessionId: input.sessionId,
    name: input.name,
    tags: input.tags,
    fromTimestamp: input.fromTimestamp,
    toTimestamp: input.toTimestamp,
  });

  return formatTraceList(result);
}

/**
 * Get a single trace with its observations and scores
 */
export async function getTrace(
  client: LangfuseClient,
  input: GetTraceInput
): Promise<string> {
  const trace = await client.getTrace(input.traceId);
  return formatTrace(trace);
}
