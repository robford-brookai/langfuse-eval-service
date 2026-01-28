/**
 * Zod schemas for score-related tool inputs
 */

import { z } from "zod";

/**
 * Score data types supported by Langfuse
 */
export const ScoreDataType = z.enum(["NUMERIC", "CATEGORICAL", "BOOLEAN"]);

/**
 * Schema for creating a score on a trace or observation
 */
export const CreateScoreInputSchema = z
  .object({
    traceId: z
      .string()
      .min(1)
      .describe("The trace ID to attach the score to"),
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
    dataType: ScoreDataType.describe(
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
  })
  .refine(
    (data) => {
      // Validate that value matches dataType
      switch (data.dataType) {
        case "NUMERIC":
          return typeof data.value === "number";
        case "CATEGORICAL":
          return typeof data.value === "string";
        case "BOOLEAN":
          return typeof data.value === "boolean";
        default:
          return false;
      }
    },
    {
      message: "Value type must match dataType (NUMERIC=number, CATEGORICAL=string, BOOLEAN=boolean)",
    }
  );

export type CreateScoreInput = z.infer<typeof CreateScoreInputSchema>;
