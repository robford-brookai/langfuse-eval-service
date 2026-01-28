/**
 * Zod schemas for dataset-related tool inputs
 */

import { z } from "zod";

/**
 * Schema for listing datasets with pagination
 */
export const ListDatasetsInputSchema = z.object({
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
});

export type ListDatasetsInput = z.infer<typeof ListDatasetsInputSchema>;

/**
 * Schema for creating a dataset item
 */
export const CreateDatasetItemInputSchema = z.object({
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
});

export type CreateDatasetItemInput = z.infer<typeof CreateDatasetItemInputSchema>;
