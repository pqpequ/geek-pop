# Multi-stage Dockerfile for Astro standalone server on Google Cloud Run
# Stage 1: Builder
FROM node:24-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG STRAPI_URL
ENV STRAPI_URL=${STRAPI_URL}
ENV NODE_ENV=production
RUN npm run build

# Stage 2: Runner
FROM node:24-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4321

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

# Cloud Run injects $PORT dynamically
EXPOSE 4321

CMD ["sh", "-c", "HOST=0.0.0.0 PORT=${PORT:-4321} node ./dist/server/entry.mjs"]
