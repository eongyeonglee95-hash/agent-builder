FROM node:26-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY dist ./dist
COPY scripts/build-client.mjs ./scripts/build-client.mjs
RUN npm run build

FROM node:26-bookworm-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY lib ./lib
COPY supabase ./supabase
COPY scripts/migrate-cloud.mjs ./scripts/migrate-cloud.mjs
COPY server.mjs ./server.mjs
# Runs as root so family mode can write its SQLite files to the mounted volume (/data on Fly.io).
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
