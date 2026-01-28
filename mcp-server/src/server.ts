/**
 * Langfuse MCP Server
 *
 * Registers all tools and handles requests for the Model Context Protocol
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import {
  createLangfuseClient,
  type LangfuseClient,
} from "./services/langfuse-client.js";
import { listTraces, getTrace } from "./tools/traces.js";
import { createScore } from "./tools/scores.js";
import { listDatasets, createDatasetItem } from "./tools/datasets.js";

// Define Zod schemas inline for tool registration (SDK requires raw shapes)
const ListTracesSchema = {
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
  userId: z.string().optional().describe("Filter by user ID"),
  sessionId: z.string().optional().describe("Filter by session ID"),
  name: z.string().optional().describe("Filter by trace name (exact match)"),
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
};

const GetTraceSchema = {
  traceId: z
    .string()
    .min(1)
    .describe("The unique identifier of the trace to retrieve"),
};

const CreateScoreSchema = {
  traceId: z.string().min(1).describe("The trace ID to attach the score to"),
  observationId: z
    .string()
    .optional()
    .describe(
      "Optional observation ID within the trace to score a specific step"
    ),
  name: z
    .string()
    .min(1)
    .max(100)
    .describe(
      "Name of the score metric (e.g., 'relevance', 'accuracy', 'helpfulness')"
    ),
  dataType: z
    .enum(["NUMERIC", "CATEGORICAL", "BOOLEAN"])
    .describe(
      "Type of score: NUMERIC (float), CATEGORICAL (string), or BOOLEAN"
    ),
  value: z
    .union([z.number(), z.string(), z.boolean()])
    .describe(
      "Score value matching the dataType: number for NUMERIC, string for CATEGORICAL, boolean for BOOLEAN"
    ),
  comment: z
    .string()
    .max(1000)
    .optional()
    .describe("Optional comment explaining the score"),
};

const ListDatasetsSchema = {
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
    .describe("Number of datasets per page (max 100)"),
};

const CreateDatasetItemSchema = {
  datasetName: z
    .string()
    .min(1)
    .max(100)
    .describe("Name of the dataset to add the item to (must already exist)"),
  input: z
    .unknown()
    .describe(
      "Input data for the evaluation (typically the user query or context)"
    ),
  expectedOutput: z
    .unknown()
    .optional()
    .describe(
      "Expected output for comparison (ground truth, reference answer, etc.)"
    ),
  metadata: z
    .record(z.unknown())
    .optional()
    .describe("Additional metadata for the dataset item (tags, source, etc.)"),
};

/**
 * Create and configure the MCP server with all tools
 */
export function createServer(): McpServer {
  const server = new McpServer({
    name: "langfuse-eval",
    version: "1.0.0",
  });

  // Lazily initialize the client on first use
  let client: LangfuseClient | null = null;

  function getClient(): LangfuseClient {
    if (!client) {
      client = createLangfuseClient();
    }
    return client;
  }

  // =========================================================================
  // Tool: langfuse_list_traces
  // =========================================================================
  server.tool(
    "langfuse_list_traces",
    "List recent traces with pagination and filtering. Use to browse LLM interactions for evaluation.",
    ListTracesSchema,
    async (args) => {
      try {
        const result = await listTraces(getClient(), args);
        return { content: [{ type: "text" as const, text: result }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  // =========================================================================
  // Tool: langfuse_get_trace
  // =========================================================================
  server.tool(
    "langfuse_get_trace",
    "Get detailed information about a specific trace including all observations (spans, generations) and scores.",
    GetTraceSchema,
    async (args) => {
      try {
        const result = await getTrace(getClient(), args);
        return { content: [{ type: "text" as const, text: result }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  // =========================================================================
  // Tool: langfuse_create_score
  // =========================================================================
  server.tool(
    "langfuse_create_score",
    "Score a trace or observation. Supports NUMERIC (0-1 float), CATEGORICAL (string labels), and BOOLEAN types.",
    CreateScoreSchema,
    async (args) => {
      try {
        // Validate that value matches dataType
        const { dataType, value } = args;
        if (dataType === "NUMERIC" && typeof value !== "number") {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: NUMERIC dataType requires a number value",
              },
            ],
            isError: true,
          };
        }
        if (dataType === "CATEGORICAL" && typeof value !== "string") {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: CATEGORICAL dataType requires a string value",
              },
            ],
            isError: true,
          };
        }
        if (dataType === "BOOLEAN" && typeof value !== "boolean") {
          return {
            content: [
              {
                type: "text" as const,
                text: "Error: BOOLEAN dataType requires a boolean value",
              },
            ],
            isError: true,
          };
        }

        const result = await createScore(getClient(), args);
        return { content: [{ type: "text" as const, text: result }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  // =========================================================================
  // Tool: langfuse_list_datasets
  // =========================================================================
  server.tool(
    "langfuse_list_datasets",
    "List available evaluation datasets. Datasets contain input/expected_output pairs for systematic evaluation.",
    ListDatasetsSchema,
    async (args) => {
      try {
        const result = await listDatasets(getClient(), args);
        return { content: [{ type: "text" as const, text: result }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  // =========================================================================
  // Tool: langfuse_create_dataset_item
  // =========================================================================
  server.tool(
    "langfuse_create_dataset_item",
    "Add a new item to an evaluation dataset. Include input and optionally expected_output for ground truth comparison.",
    CreateDatasetItemSchema,
    async (args) => {
      try {
        const result = await createDatasetItem(getClient(), args);
        return { content: [{ type: "text" as const, text: result }] };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text" as const, text: `Error: ${message}` }],
          isError: true,
        };
      }
    }
  );

  return server;
}
