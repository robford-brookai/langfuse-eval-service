# =============================================================================
# Langfuse MCP Server - Multi-stage Docker Build
# =============================================================================
# MCP (Model Context Protocol) server for Langfuse LLM observability platform.
# Provides tools for trace inspection, scoring, and dataset management.
#
# Build: docker build -t langfuse-mcp-server .
# Run:   docker run -p 3001:3001 -e MCP_TRANSPORT=http langfuse-mcp-server
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Build
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies
COPY package.json package-lock.json* ./
RUN npm ci

# Copy source and build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 2: Production
# -----------------------------------------------------------------------------
FROM node:22-alpine AS production

# OCI Image Labels (https://github.com/opencontainers/image-spec/blob/main/annotations.md)
LABEL org.opencontainers.image.title="Langfuse MCP Server"
LABEL org.opencontainers.image.description="Model Context Protocol server for Langfuse LLM observability"
LABEL org.opencontainers.image.version="1.0.0"
LABEL org.opencontainers.image.vendor="Brookfield AI"
LABEL org.opencontainers.image.licenses="MIT"
LABEL org.opencontainers.image.source="https://github.com/brookfield-ai/langfuse-mcp-server"
LABEL org.opencontainers.image.documentation="https://github.com/brookfield-ai/langfuse-mcp-server#readme"

WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S mcpuser && \
    adduser -u 1001 -S mcpuser -G mcpuser

# Install production dependencies only
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy built artifacts
COPY --from=builder /app/dist ./dist

# Switch to non-root user
USER mcpuser

# Environment defaults
ENV NODE_ENV=production
ENV MCP_TRANSPORT=http
ENV MCP_HTTP_PORT=3001
ENV MCP_HTTP_HOST=0.0.0.0

# Expose HTTP port
EXPOSE 3001

# Health check for HTTP mode (uses wget since curl isn't in alpine by default)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -q -O- http://127.0.0.1:${MCP_HTTP_PORT}/health || exit 1

CMD ["node", "dist/index.js"]
