FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/types/package.json packages/types/package.json

RUN npm ci --ignore-scripts

COPY apps/api apps/api
COPY packages/types packages/types

RUN npm rebuild sharp argon2 \
  && npm run build --workspace=@dwell/types \
  && npm run build --workspace=@dwell/api

# Runtime reads the application and writes temporary media under /tmp. Keep
# dependencies root-owned instead of copying the entire tree into a chown layer.
USER node
WORKDIR /app/apps/api

EXPOSE 4000
CMD ["node", "dist/main.js"]
