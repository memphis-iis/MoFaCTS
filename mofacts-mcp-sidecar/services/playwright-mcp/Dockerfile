FROM mcr.microsoft.com/playwright/mcp@sha256:2dfc17e08e8db54678ec965ce9ffb4100be0aa68135774d761bac9035ceb6668

LABEL org.opencontainers.image.title="mofacts-playwright-mcp"
LABEL org.opencontainers.image.description="MoFaCTS Playwright MCP sidecar with project defaults"

USER root
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
USER node

COPY mofacts-entrypoint.cjs /app/mofacts-entrypoint.cjs

ENTRYPOINT ["node", "/app/mofacts-entrypoint.cjs"]
