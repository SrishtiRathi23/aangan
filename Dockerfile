# syntax=docker/dockerfile:1

# ---- 1. dependencies, cached apart from source changes
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts --no-audit --no-fund

# ---- 2. build, then drop dev dependencies
FROM node:22-alpine AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build && npm prune --omit=dev --ignore-scripts --no-audit --no-fund

# ---- 3. small runtime image, unprivileged user
FROM node:22-alpine
WORKDIR /app
# adapter-node settings for Cloud Run:
# - BODY_SIZE_LIMIT caps request bodies at 4 KB before any handler runs
# - PROTOCOL_HEADER / ADDRESS_HEADER trust Google's front end for https origin (CSRF check) and client IP (rate limit)
ENV NODE_ENV=production \
    PORT=8080 \
    HOST=0.0.0.0 \
    BODY_SIZE_LIMIT=4096 \
    PROTOCOL_HEADER=x-forwarded-proto \
    ADDRESS_HEADER=x-forwarded-for \
    XFF_DEPTH=1
COPY --from=build --chown=node:node /app/build ./build
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/package.json ./package.json
USER node
EXPOSE 8080
CMD ["node", "build"]
