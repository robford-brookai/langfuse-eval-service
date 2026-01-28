#!/usr/bin/env bash
# =============================================================================
# Secret Generation Script for Langfuse Eval Service
# =============================================================================
# Generates cryptographically secure secrets for the .env file.
# Run this script after copying .env.example to .env
#
# Usage: ./scripts/generate-secrets.sh
# =============================================================================

set -euo pipefail

ENV_FILE="${1:-.env}"

if [[ ! -f "$ENV_FILE" ]]; then
    echo "Error: $ENV_FILE not found"
    echo "Run: cp .env.example .env"
    exit 1
fi

echo "Generating secrets for $ENV_FILE..."

# Generate a random alphanumeric password (32 chars)
generate_password() {
    openssl rand -base64 32 | tr -dc 'a-zA-Z0-9' | head -c 32
}

# Generate a hex key (64 hex chars = 256 bits)
generate_hex_key() {
    openssl rand -hex 32
}

# Generate a base64 secret (for NextAuth)
generate_base64_secret() {
    openssl rand -base64 32
}

# Replace a value in the env file
replace_env() {
    local key="$1"
    local value="$2"

    if grep -q "^${key}=" "$ENV_FILE"; then
        # macOS and Linux compatible sed
        if [[ "$OSTYPE" == "darwin"* ]]; then
            sed -i '' "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
        else
            sed -i "s|^${key}=.*|${key}=${value}|" "$ENV_FILE"
        fi
        echo "  Updated: $key"
    else
        echo "  Warning: $key not found in $ENV_FILE"
    fi
}

# Generate and replace all secrets
echo ""
echo "Generating database passwords..."
replace_env "POSTGRES_PASSWORD" "$(generate_password)"
replace_env "CLICKHOUSE_PASSWORD" "$(generate_password)"
replace_env "REDIS_PASSWORD" "$(generate_password)"

echo ""
echo "Generating MinIO credentials..."
replace_env "MINIO_ROOT_PASSWORD" "$(generate_password)"

echo ""
echo "Generating Langfuse security keys..."
replace_env "NEXTAUTH_SECRET" "$(generate_base64_secret)"
replace_env "ENCRYPTION_KEY" "$(generate_hex_key)"
replace_env "ENCRYPTION_SALT" "$(generate_password | head -c 16)"

echo ""
echo "Done! Secrets have been generated."
echo ""
echo "Next steps:"
echo "  1. Start the stack: docker compose up -d"
echo "  2. Open http://localhost:3000"
echo "  3. Create an account and project"
echo "  4. Go to Settings > API Keys > Create API Key"
echo "  5. Add LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY to $ENV_FILE"
echo "  6. Restart the MCP server: docker compose restart langfuse-mcp"
