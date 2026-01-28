/**
 * Langfuse API Client Wrapper
 *
 * Provides typed access to Langfuse's REST API for trace inspection,
 * scoring, and dataset management.
 */

import Langfuse from "langfuse";

export interface LangfuseConfig {
  publicKey: string;
  secretKey: string;
  baseUrl: string;
}

export interface Trace {
  id: string;
  name: string | null;
  timestamp: string;
  userId: string | null;
  sessionId: string | null;
  metadata: Record<string, unknown> | null;
  input: unknown;
  output: unknown;
  tags: string[];
}

export interface TraceWithDetails extends Trace {
  observations: Observation[];
  scores: Score[];
}

export interface Observation {
  id: string;
  traceId: string;
  type: "GENERATION" | "SPAN" | "EVENT";
  name: string | null;
  startTime: string;
  endTime: string | null;
  model: string | null;
  input: unknown;
  output: unknown;
  metadata: Record<string, unknown> | null;
  usage: {
    input: number | null;
    output: number | null;
    total: number | null;
  } | null;
}

export interface Score {
  id: string;
  traceId: string;
  observationId: string | null;
  name: string;
  value: number | string | boolean;
  dataType: "NUMERIC" | "CATEGORICAL" | "BOOLEAN";
  comment: string | null;
  timestamp: string;
}

export interface Dataset {
  id: string;
  name: string;
  description: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface DatasetItem {
  id: string;
  datasetId: string;
  input: unknown;
  expectedOutput: unknown;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface CreateScoreParams {
  traceId: string;
  observationId?: string;
  name: string;
  value: number | string | boolean;
  dataType: "NUMERIC" | "CATEGORICAL" | "BOOLEAN";
  comment?: string;
}

export interface CreateDatasetItemParams {
  datasetName: string;
  input: unknown;
  expectedOutput?: unknown;
  metadata?: Record<string, unknown>;
}

export interface ListTracesParams {
  page?: number;
  limit?: number;
  userId?: string;
  sessionId?: string;
  name?: string;
  tags?: string[];
  fromTimestamp?: string;
  toTimestamp?: string;
}

export interface ListDatasetsParams {
  page?: number;
  limit?: number;
}

/**
 * Wrapper around Langfuse SDK with additional API methods
 */
export class LangfuseClient {
  private readonly client: Langfuse;
  private readonly baseUrl: string;
  private readonly headers: Record<string, string>;

  constructor(config: LangfuseConfig) {
    this.client = new Langfuse({
      publicKey: config.publicKey,
      secretKey: config.secretKey,
      baseUrl: config.baseUrl,
    });

    this.baseUrl = config.baseUrl;
    this.headers = {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${config.publicKey}:${config.secretKey}`).toString("base64")}`,
    };
  }

  /**
   * List traces with pagination and filtering
   */
  async listTraces(
    params: ListTracesParams = {}
  ): Promise<PaginatedResponse<Trace>> {
    const searchParams = new URLSearchParams();

    if (params.page !== undefined) searchParams.set("page", String(params.page));
    if (params.limit !== undefined)
      searchParams.set("limit", String(params.limit));
    if (params.userId) searchParams.set("userId", params.userId);
    if (params.sessionId) searchParams.set("sessionId", params.sessionId);
    if (params.name) searchParams.set("name", params.name);
    if (params.tags?.length)
      params.tags.forEach((tag) => searchParams.append("tags", tag));
    if (params.fromTimestamp)
      searchParams.set("fromTimestamp", params.fromTimestamp);
    if (params.toTimestamp)
      searchParams.set("toTimestamp", params.toTimestamp);

    const url = `${this.baseUrl}/api/public/traces?${searchParams.toString()}`;
    const response = await fetch(url, {
      method: "GET",
      headers: this.headers,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to list traces: ${response.status} - ${error}`);
    }

    return (await response.json()) as PaginatedResponse<Trace>;
  }

  /**
   * Get a single trace with its observations and scores
   */
  async getTrace(traceId: string): Promise<TraceWithDetails> {
    const url = `${this.baseUrl}/api/public/traces/${traceId}`;
    const response = await fetch(url, {
      method: "GET",
      headers: this.headers,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to get trace: ${response.status} - ${error}`);
    }

    return (await response.json()) as TraceWithDetails;
  }

  /**
   * Create a score for a trace or observation
   */
  async createScore(params: CreateScoreParams): Promise<Score> {
    const url = `${this.baseUrl}/api/public/scores`;
    const response = await fetch(url, {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify({
        traceId: params.traceId,
        observationId: params.observationId,
        name: params.name,
        value: params.value,
        dataType: params.dataType,
        comment: params.comment,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to create score: ${response.status} - ${error}`);
    }

    return (await response.json()) as Score;
  }

  /**
   * List available datasets
   */
  async listDatasets(
    params: ListDatasetsParams = {}
  ): Promise<PaginatedResponse<Dataset>> {
    const searchParams = new URLSearchParams();

    if (params.page !== undefined) searchParams.set("page", String(params.page));
    if (params.limit !== undefined)
      searchParams.set("limit", String(params.limit));

    const url = `${this.baseUrl}/api/public/datasets?${searchParams.toString()}`;
    const response = await fetch(url, {
      method: "GET",
      headers: this.headers,
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`Failed to list datasets: ${response.status} - ${error}`);
    }

    return (await response.json()) as PaginatedResponse<Dataset>;
  }

  /**
   * Create a dataset item using the SDK
   */
  async createDatasetItem(params: CreateDatasetItemParams): Promise<DatasetItem> {
    // Use SDK for dataset item creation as it handles the complexity
    const item = await this.client.createDatasetItem({
      datasetName: params.datasetName,
      input: params.input,
      expectedOutput: params.expectedOutput,
      metadata: params.metadata,
    });

    // Flush to ensure the item is persisted
    await this.client.flushAsync();

    return {
      id: item.id,
      datasetId: "", // SDK doesn't return this directly
      input: params.input,
      expectedOutput: params.expectedOutput,
      metadata: params.metadata ?? null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Shutdown the client and flush pending events
   */
  async shutdown(): Promise<void> {
    await this.client.shutdownAsync();
  }
}

/**
 * Create a configured Langfuse client from environment variables
 */
export function createLangfuseClient(): LangfuseClient {
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_SECRET_KEY;
  const baseUrl = process.env.LANGFUSE_HOST ?? "http://localhost:3000";

  if (!publicKey || !secretKey) {
    throw new Error(
      "LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY must be set. " +
        "Create API keys in Langfuse UI at Settings > API Keys."
    );
  }

  return new LangfuseClient({
    publicKey,
    secretKey,
    baseUrl,
  });
}
