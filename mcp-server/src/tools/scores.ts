/**
 * Score management tools for Langfuse MCP server
 */

import type { LangfuseClient } from "../services/langfuse-client.js";
import { formatScore } from "../utils/formatters.js";

export interface CreateScoreInput {
  traceId: string;
  observationId?: string;
  name: string;
  dataType: "NUMERIC" | "CATEGORICAL" | "BOOLEAN";
  value: number | string | boolean;
  comment?: string;
}

/**
 * Create a score for a trace or observation
 */
export async function createScore(
  client: LangfuseClient,
  input: CreateScoreInput
): Promise<string> {
  const score = await client.createScore({
    traceId: input.traceId,
    observationId: input.observationId,
    name: input.name,
    value: input.value,
    dataType: input.dataType,
    comment: input.comment,
  });

  return formatScore(score);
}
