# syntax=docker/dockerfile:1.7

# 1. Install deps
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build (uses Next.js `output: "standalone"`)
FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Ensure progress.json and public/ exist so the runner stage can COPY them.
# (Git doesn't track empty dirs, so public/ may be missing in Cloud Build checkouts.)
RUN [ -f progress.json ] || echo '{}' > progress.json
RUN mkdir -p public
RUN npm run build

# 3. Minimal runtime image — only the standalone server, static assets, and public/
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0
ENV PORT=3000

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

# Bake the word list and the starting progress.json into the image so the
# container runs without any disk or volume mounts (suitable for Cloud Run).
COPY --from=builder /app/kotoba.md ./kotoba.md
COPY --from=builder /app/progress.json ./progress.json

EXPOSE 3000
CMD ["node", "server.js"]
