/**
 * Output formatters for MCP tool responses
 *
 * Formats Langfuse data into readable markdown for LLM consumption
 */

import type {
  Trace,
  TraceWithDetails,
  Score,
  Dataset,
  DatasetItem,
  PaginatedResponse,
  Observation,
} from "../services/langfuse-client.js";

/**
 * Truncate a string to a maximum length with ellipsis
 */
function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}

/**
 * Format unknown value as JSON string, handling circular refs
 */
function formatValue(value: unknown, maxLength = 500): string {
  if (value === null || value === undefined) return "null";

  try {
    const str = JSON.stringify(value, null, 2);
    return truncate(str, maxLength);
  } catch {
    return "[Unable to serialize]";
  }
}

/**
 * Format a list of traces for display
 */
export function formatTraceList(response: PaginatedResponse<Trace>): string {
  const { data, meta } = response;

  if (data.length === 0) {
    return "No traces found matching the specified criteria.";
  }

  const lines: string[] = [
    `## Traces (Page ${meta.page}/${meta.totalPages}, ${meta.totalItems} total)`,
    "",
  ];

  for (const trace of data) {
    lines.push(`### ${trace.name ?? "Unnamed Trace"}`);
    lines.push(`- **ID:** \`${trace.id}\``);
    lines.push(`- **Timestamp:** ${trace.timestamp}`);

    if (trace.userId) lines.push(`- **User:** ${trace.userId}`);
    if (trace.sessionId) lines.push(`- **Session:** ${trace.sessionId}`);
    if (trace.tags.length > 0) lines.push(`- **Tags:** ${trace.tags.join(", ")}`);

    lines.push("");
  }

  if (meta.page < meta.totalPages) {
    lines.push(`*Use page=${meta.page + 1} to see more results*`);
  }

  return lines.join("\n");
}

/**
 * Format a single trace with full details
 */
export function formatTrace(trace: TraceWithDetails): string {
  const lines: string[] = [
    `## Trace: ${trace.name ?? "Unnamed"}`,
    "",
    `**ID:** \`${trace.id}\``,
    `**Timestamp:** ${trace.timestamp}`,
  ];

  if (trace.userId) lines.push(`**User:** ${trace.userId}`);
  if (trace.sessionId) lines.push(`**Session:** ${trace.sessionId}`);
  if (trace.tags.length > 0) lines.push(`**Tags:** ${trace.tags.join(", ")}`);

  // Input/Output
  lines.push("");
  lines.push("### Input");
  lines.push("```json");
  lines.push(formatValue(trace.input, 1000));
  lines.push("```");

  lines.push("");
  lines.push("### Output");
  lines.push("```json");
  lines.push(formatValue(trace.output, 1000));
  lines.push("```");

  // Observations
  if (trace.observations.length > 0) {
    lines.push("");
    lines.push(`### Observations (${trace.observations.length})`);

    for (const obs of trace.observations) {
      lines.push("");
      lines.push(formatObservation(obs));
    }
  }

  // Scores
  if (trace.scores.length > 0) {
    lines.push("");
    lines.push(`### Scores (${trace.scores.length})`);

    for (const score of trace.scores) {
      lines.push("");
      lines.push(formatScoreInline(score));
    }
  }

  return lines.join("\n");
}

/**
 * Format an observation within a trace
 */
function formatObservation(obs: Observation): string {
  const lines: string[] = [
    `#### ${obs.type}: ${obs.name ?? "Unnamed"}`,
    `- **ID:** \`${obs.id}\``,
    `- **Start:** ${obs.startTime}`,
  ];

  if (obs.endTime) lines.push(`- **End:** ${obs.endTime}`);
  if (obs.model) lines.push(`- **Model:** ${obs.model}`);

  if (obs.usage) {
    const usage: string[] = [];
    if (obs.usage.input !== null) usage.push(`input: ${obs.usage.input}`);
    if (obs.usage.output !== null) usage.push(`output: ${obs.usage.output}`);
    if (obs.usage.total !== null) usage.push(`total: ${obs.usage.total}`);
    if (usage.length > 0) lines.push(`- **Tokens:** ${usage.join(", ")}`);
  }

  return lines.join("\n");
}

/**
 * Format a score for inline display
 */
function formatScoreInline(score: Score): string {
  const value =
    score.dataType === "NUMERIC"
      ? String(score.value)
      : score.dataType === "BOOLEAN"
        ? score.value
          ? "true"
          : "false"
        : `"${score.value}"`;

  let line = `- **${score.name}:** ${value} (${score.dataType})`;
  if (score.comment) line += ` - ${truncate(score.comment, 100)}`;

  return line;
}

/**
 * Format a newly created score
 */
export function formatScore(score: Score): string {
  const lines: string[] = [
    "## Score Created",
    "",
    `**ID:** \`${score.id}\``,
    `**Trace:** \`${score.traceId}\``,
  ];

  if (score.observationId) {
    lines.push(`**Observation:** \`${score.observationId}\``);
  }

  lines.push(`**Name:** ${score.name}`);
  lines.push(`**Type:** ${score.dataType}`);
  lines.push(`**Value:** ${formatScoreValue(score)}`);

  if (score.comment) {
    lines.push(`**Comment:** ${score.comment}`);
  }

  return lines.join("\n");
}

/**
 * Format score value based on data type
 */
function formatScoreValue(score: Score): string {
  switch (score.dataType) {
    case "NUMERIC":
      return String(score.value);
    case "BOOLEAN":
      return score.value ? "true" : "false";
    case "CATEGORICAL":
      return `"${score.value}"`;
    default:
      return String(score.value);
  }
}

/**
 * Format a list of datasets
 */
export function formatDatasetList(response: PaginatedResponse<Dataset>): string {
  const { data, meta } = response;

  if (data.length === 0) {
    return "No datasets found. Create one in the Langfuse UI first.";
  }

  const lines: string[] = [
    `## Datasets (Page ${meta.page}/${meta.totalPages}, ${meta.totalItems} total)`,
    "",
  ];

  for (const dataset of data) {
    lines.push(`### ${dataset.name}`);
    lines.push(`- **ID:** \`${dataset.id}\``);
    lines.push(`- **Created:** ${dataset.createdAt}`);
    lines.push(`- **Updated:** ${dataset.updatedAt}`);

    if (dataset.description) {
      lines.push(`- **Description:** ${truncate(dataset.description, 200)}`);
    }

    lines.push("");
  }

  if (meta.page < meta.totalPages) {
    lines.push(`*Use page=${meta.page + 1} to see more results*`);
  }

  return lines.join("\n");
}

/**
 * Format a newly created dataset item
 */
export function formatDatasetItem(item: DatasetItem, datasetName: string): string {
  const lines: string[] = [
    "## Dataset Item Created",
    "",
    `**ID:** \`${item.id}\``,
    `**Dataset:** ${datasetName}`,
    `**Created:** ${item.createdAt}`,
    "",
    "### Input",
    "```json",
    formatValue(item.input, 1000),
    "```",
  ];

  if (item.expectedOutput !== undefined) {
    lines.push("");
    lines.push("### Expected Output");
    lines.push("```json");
    lines.push(formatValue(item.expectedOutput, 1000));
    lines.push("```");
  }

  if (item.metadata && Object.keys(item.metadata).length > 0) {
    lines.push("");
    lines.push("### Metadata");
    lines.push("```json");
    lines.push(formatValue(item.metadata, 500));
    lines.push("```");
  }

  return lines.join("\n");
}
