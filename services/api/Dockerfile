FROM node:22-alpine AS base
WORKDIR /app
COPY package.json package-lock.json* tsconfig.base.json ./
COPY packages ./packages
COPY services/api ./services/api
RUN npm ci --workspace=@proudlineage/contracts --workspace=@proudlineage/kinship-engine --workspace=@proudlineage/gedcom --workspace=@proudlineage/api --include-workspace-root
RUN npm run build --workspace=@proudlineage/contracts \
  && npm run build --workspace=@proudlineage/kinship-engine \
  && npm run build --workspace=@proudlineage/gedcom \
  && npm run build --workspace=@proudlineage/api

ENV NODE_ENV=production
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:4000/v1/ready || exit 1
CMD ["node", "services/api/dist/index.js"]
