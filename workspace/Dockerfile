FROM node:22-bookworm-slim

ENV NODE_ENV=production \
    PORT=8787 \
    AUTOMARKET_DB=/var/lib/automarket/automarket.sqlite \
    AUTOMARKET_UPLOAD_DIR=/var/lib/automarket/uploads

WORKDIR /app

COPY --chown=node:node server.mjs ./server.mjs
COPY --chown=node:node public ./public
COPY --chown=node:node scripts/production-preflight.mjs ./scripts/production-preflight.mjs

RUN mkdir -p /var/lib/automarket/uploads \
    && chown -R node:node /var/lib/automarket /app

USER node

EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8787/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["sh", "-c", "node scripts/production-preflight.mjs && exec node server.mjs"]
