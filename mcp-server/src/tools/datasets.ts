/**
 * Dataset management tools for Langfuse MCP server
 */

import type { LangfuseClient } from "../services/langfuse-client.js";
import { formatDatasetList, formatDatasetItem } from "../utils/formatters.js";

export interface ListDatasetsInput {
  page?: number;
  limit?: number;
}

export interface CreateDatasetItemInput {
  datasetName: string;
  input: unknown;
  expectedOutput?: unknown;
  metadata?: Record<string, unknown>;
}

/**
 * List available datasets with pagination
 */
export async function listDatasets(
  client: LangfuseClient,
  input: ListDatasetsInput
): Promise<string> {
  const result = await client.listDatasets({
    page: input.page,
    limit: input.limit,
  });

  return formatDatasetList(result);
}

/**
 * Create a dataset item (add evaluation data to a dataset)
 */
export async function createDatasetItem(
  client: LangfuseClient,
  input: CreateDatasetItemInput
): Promise<string> {
  const item = await client.createDatasetItem({
    datasetName: input.datasetName,
    input: input.input,
    expectedOutput: input.expectedOutput,
    metadata: input.metadata,
  });

  return formatDatasetItem(item, input.datasetName);
}
