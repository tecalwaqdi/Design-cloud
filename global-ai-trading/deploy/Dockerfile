# syntax=docker/dockerfile:1
# One file, five images: api (also worker, watchdog, migrations and server commands), web, browser, quant, nginx.
# Behind a company proxy: docker build --secret id=extra_ca,src=ca.pem --build-arg HTTPS_PROXY=...
FROM node:22-alpine AS build
WORKDIR /src
ENV CI=1 NEXT_TELEMETRY_DISABLED=1 NODE_EXTRA_CA_CERTS=/run/secrets/extra_ca NODE_NO_WARNINGS=1
RUN --mount=type=secret,id=extra_ca npm install -g --silent pnpm@10
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY apps/browser-worker/package.json apps/browser-worker/
RUN --mount=type=secret,id=extra_ca pnpm install --frozen-lockfile
COPY apps apps
# The web build bakes in the address of the API inside the private network.
RUN --mount=type=secret,id=extra_ca API_URL=http://api:4000 pnpm -r build
RUN --mount=type=secret,id=extra_ca pnpm --filter @gat/api deploy --legacy --prod /out/api && cp -r apps/api/dist /out/api/ && cd /out/api && npx prisma generate \
 && pnpm --filter @gat/browser-worker --dir /src deploy --legacy --prod /out/browser && cp -r /src/apps/browser-worker/dist /out/browser/

FROM postgres:16-alpine AS pg
RUN mkdir -p /pg/bin /pg/lib && cp /usr/local/bin/pg_dump /usr/local/bin/pg_restore /usr/local/bin/psql /pg/bin/ \
 && for f in $(ldd /usr/local/bin/pg_dump /usr/local/bin/pg_restore /usr/local/bin/psql | awk '/=>/ {print $3}' | sort -u | grep -v ld-musl); do cp -L "$f" /pg/lib/; done

FROM node:22-alpine AS api
ENV NODE_ENV=production HOST=0.0.0.0 LD_LIBRARY_PATH=/opt/pg/lib PATH=/opt/pg/bin:/usr/local/bin:/usr/bin:/bin
COPY --from=pg /pg /opt/pg
WORKDIR /app
COPY --from=build /out/api ./
USER node
EXPOSE 4000
CMD ["node", "dist/main.js"]

FROM node:22-alpine AS web
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /src/apps/web/.next/standalone ./
COPY --from=build /src/apps/web/.next/static ./apps/web/.next/static
COPY --from=build /src/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]

# The version must match playwright-core in apps/browser-worker/package.json.
FROM mcr.microsoft.com/playwright:v1.63.0-noble AS browser
ENV NODE_ENV=production HOST=0.0.0.0 BROWSER_PORT=4100
WORKDIR /app
COPY --from=build /out/browser ./
USER pwuser
EXPOSE 4100
CMD ["node", "dist/server.js"]

FROM python:3.12-slim AS quant
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /app
COPY services/quant/pyproject.toml services/quant/uv.lock ./
RUN --mount=type=secret,id=extra_ca sh -c 'if [ -s /run/secrets/extra_ca ]; then export SSL_CERT_FILE=/run/secrets/extra_ca PIP_CERT=/run/secrets/extra_ca; fi; pip install -q --root-user-action=ignore uv && uv sync --frozen --no-dev --no-install-project --no-cache'
COPY services/quant/gat_quant gat_quant
COPY services/quant/fonts fonts
RUN useradd -u 1000 app
USER app
EXPOSE 8000
CMD [".venv/bin/uvicorn", "gat_quant.app:app", "--host", "0.0.0.0", "--port", "8000", "--log-level", "warning"]
