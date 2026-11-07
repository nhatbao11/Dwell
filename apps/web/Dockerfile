FROM node:22-bookworm-slim

WORKDIR /app

ARG NEXT_PUBLIC_API_WS_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_WS_URL=${NEXT_PUBLIC_API_WS_URL}
ENV NEXT_TELEMETRY_DISABLED=1

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/types/package.json packages/types/package.json

RUN npm ci --ignore-scripts

COPY packages/types packages/types
COPY apps/web apps/web

RUN npm run build --workspace=@dwell/types \
  && npm run build --workspace=@dwell/web \
  && chown -R node:node /app

USER node
WORKDIR /app/apps/web

EXPOSE 3000
CMD ["npx", "next", "start", "-H", "0.0.0.0", "-p", "3000"]
