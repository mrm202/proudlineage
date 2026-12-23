# Single-service deployment image: Next.js (public) + embedded TypeScript API (loopback)
# + PostgreSQL migrations on boot. No Python worker, no separate backend service.
FROM node:22-alpine

WORKDIR /app
RUN apk add --no-cache libc6-compat

COPY package.json package-lock.json tsconfig.base.json ./
COPY packages ./packages
COPY services/api ./services/api
COPY apps/web ./apps/web
COPY apps/mobile/package.json ./apps/mobile/package.json
COPY db ./db
COPY scripts ./scripts

ENV NEXT_TELEMETRY_DISABLED=1
RUN npm ci --legacy-peer-deps \
  --workspace=@proudlineage/contracts \
  --workspace=@proudlineage/kinship-engine \
  --workspace=@proudlineage/gedcom \
  --workspace=@proudlineage/api \
  --workspace=@proudlineage/web \
  --include-workspace-root

RUN npm run build --workspace=@proudlineage/contracts \
  && npm run build --workspace=@proudlineage/kinship-engine \
  && npm run build --workspace=@proudlineage/gedcom \
  && npm run build --workspace=@proudlineage/api \
  && npm run build --workspace=@proudlineage/web

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "scripts/deploy-start.mjs"]
