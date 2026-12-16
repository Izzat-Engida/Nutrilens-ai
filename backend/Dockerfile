# NutriLens API. Build: docker build -t nutrilens-api .   (from backend/)
# Run with docker-compose.yml (API + Postgres), or on Render / any container host.

FROM node:22-bookworm-slim AS build
WORKDIR /app
# npm 10 crashes resolving this dependency tree.
RUN npm install -g npm@11
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
ENV NODE_ENV=production \
    UPLOAD_DIR=/app/data/uploads
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# Local photo storage (PHOTO_STORAGE=local) writes here; mount a volume on it.
RUN mkdir -p /app/data/uploads && chown -R node:node /app/data
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Migrations run on start (one instance), then it listens on PORT.
CMD ["node", "dist/main.js"]
