FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json* tsconfig.base.json ./
COPY packages ./packages
COPY apps/web ./apps/web
RUN npm ci --workspace=@proudlineage/contracts --workspace=@proudlineage/kinship-engine --workspace=@proudlineage/web --include-workspace-root
ENV NEXT_OUTPUT_STANDALONE=true
RUN npm run build --workspace=@proudlineage/contracts \
  && npm run build --workspace=@proudlineage/kinship-engine \
  && npm run build --workspace=@proudlineage/web

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/apps/web/.next/standalone ./
COPY --from=builder /app/apps/web/.next/static ./apps/web/.next/static
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
