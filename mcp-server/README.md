# Langfuse MCP Server

Model Context Protocol (MCP) server for [Langfuse](https://langfuse.com) LLM observability platform.

## Features

- **Trace inspection**: List and view LLM traces with observations and scores
- **Scoring**: Create NUMERIC, CATEGORICAL, or BOOLEAN scores for traces
- **Dataset management**: List datasets and add evaluation items
- **Dual transport**: HTTP for Docker/remote, stdio for Claude Code

## Quick Start

### Docker (recommended for server deployment)

```bash
docker run -d \
  --name langfuse-mcp \
  -p 3001:3001 \
  -e LANGFUSE_HOST=http://your-langfuse:3000 \
  -e LANGFUSE_PUBLIC_KEY=pk-lf-... \
  -e LANGFUSE_SECRET_KEY=sk-lf-... \
  brookfieldai/langfuse-mcp-server:latest
```

### Local Development (stdio for Claude Code)

```bash
cd mcp-server
npm install
npm run build

# Run with stdio transport
LANGFUSE_HOST=http://localhost:3000 \
LANGFUSE_PUBLIC_KEY=pk-lf-... \
LANGFUSE_SECRET_KEY=sk-lf-... \
MCP_TRANSPORT=stdio \
node dist/index.js
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `LANGFUSE_HOST` | Yes | - | Langfuse API URL |
| `LANGFUSE_PUBLIC_KEY` | Yes | - | Langfuse public API key |
| `LANGFUSE_SECRET_KEY` | Yes | - | Langfuse secret API key |
| `MCP_TRANSPORT` | No | `http` | Transport mode: `http` or `stdio` |
| `MCP_HTTP_PORT` | No | `3001` | HTTP server port |
| `MCP_HTTP_HOST` | No | `0.0.0.0` | HTTP server bind address |

## MCP Tools

| Tool | Description |
|------|-------------|
| `langfuse_list_traces` | Query recent traces with pagination and filtering |
| `langfuse_get_trace` | Get trace details with observations and scores |
| `langfuse_create_score` | Score a trace (NUMERIC/CATEGORICAL/BOOLEAN) |
| `langfuse_list_datasets` | List available evaluation datasets |
| `langfuse_create_dataset_item` | Add input/expected_output to dataset |

## Claude Code Integration

Add to your Claude Code MCP configuration (`~/.config/claude/mcp.json`):

```json
{
  "mcpServers": {
    "langfuse": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/index.js"],
      "env": {
        "LANGFUSE_HOST": "http://localhost:3000",
        "LANGFUSE_PUBLIC_KEY": "pk-lf-...",
        "LANGFUSE_SECRET_KEY": "sk-lf-...",
        "MCP_TRANSPORT": "stdio"
      }
    }
  }
}
```

## HTTP API Endpoints

When running in HTTP mode:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/mcp` | GET | SSE connection for MCP protocol |
| `/mcp` | POST | Send MCP message (requires `mcp-session-id` header) |

## Building

```bash
# Development
npm run dev

# Production build
npm run build

# Type check
npm run typecheck

# Docker build
docker build -t langfuse-mcp-server .
```

## License

MIT
