/**
 * Zod schemas for experiment-related tool inputs
 *
 * Note: These are Phase 2 schemas, included here for completeness
 */

import { z } from "zod";

/**
 * Schema for running an experiment against a dataset
 */
export const RunExperimentInputSchema = z.object({
  datasetName: z
    .string()
    .min(1)
    .describe("Name of the dataset to evaluate against"),
  runName: z
    .string()
    .min(1)
    .max(100)
    .describe("Name for this experiment run"),
  description: z
    .string()
    .max(500)
    .optional()
    .describe("Description of what this experiment is testing"),
  metadata: z
    .record(z.unknown())
    .optional()
    .describe("Additional metadata (model version, parameters, etc.)"),
});

export type RunExperimentInput = z.infer<typeof RunExperimentInputSchema>;

/**
 * Schema for getting experiment run results
 */
export const GetExperimentRunInputSchema = z.object({
  runId: z
    .string()
    .min(1)
    .describe("The unique identifier of the experiment run"),
});

export type GetExperimentRunInput = z.infer<typeof GetExperimentRunInputSchema>;
