# syntax=docker/dockerfile:1
# Public build configuration only. Never pass privileged keys as build arguments.
FROM python:3.12-slim-bookworm AS openapi
WORKDIR /app
COPY tools/openapi/requirements.txt tools/openapi/requirements.txt
RUN pip install --no-cache-dir -r tools/openapi/requirements.txt
COPY tools/openapi/ tools/openapi/
COPY specs/002-first-delivery/contracts/openapi.yaml specs/002-first-delivery/contracts/openapi.yaml
RUN python -c "from tools.openapi.validator import load_contract,Profile,check_versions; import json; from pathlib import Path; check_versions(); d=load_contract(); Profile(d).validate(); Path('/openapi.json').write_text(json.dumps(d),encoding='utf-8')"

FROM node:24-bookworm-slim AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
RUN npm ci --ignore-scripts --no-audit --no-fund

FROM dependencies AS build
COPY tsconfig.base.json ./
COPY config/environment.mjs config/environment.d.mts config/
COPY apps/web/index.html apps/web/tsconfig.json apps/web/vite.config.ts apps/web/
COPY apps/web/src/ apps/web/src/
COPY apps/web/public/ apps/web/public/
COPY apps/api/tsconfig.json apps/api/
COPY apps/api/src/ apps/api/src/
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_PUBLISHABLE_KEY
ARG VITE_API_BASE_URL
ENV UNIMARKET_ENV_SOURCE=process
RUN npm run build --workspace @unimarket/web && ./node_modules/.bin/tsc -p apps/api/tsconfig.json

FROM node:24-bookworm-slim AS production-dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/api/package.json apps/api/package.json
RUN npm ci --omit=dev --ignore-scripts --workspace @unimarket/api --include-workspace-root=false --no-audit --no-fund

FROM node:24-bookworm-slim AS production
WORKDIR /app
ENV NODE_ENV=production UNIMARKET_ENV_SOURCE=process PORT=8080
COPY --from=production-dependencies /app/node_modules/ node_modules/
COPY --from=production-dependencies /app/package.json package.json
COPY --from=production-dependencies /app/apps/api/package.json apps/api/package.json
COPY --from=build /app/apps/api/dist/ apps/api/dist/
COPY --from=build /app/apps/web/dist/ apps/web/dist/
COPY --from=openapi /openapi.json apps/api/generated/openapi.json
COPY config/environment.mjs config/
COPY docker/server.mjs docker/
USER node
EXPOSE 8080
CMD ["node", "docker/server.mjs"]
