FROM node:26-bookworm-slim
ENV NODE_ENV=production PORT=8080 HOST=0.0.0.0 DATA_DIR=/data
WORKDIR /app
COPY package.json ./
COPY lib ./lib
COPY docs/home-photos/chicken-reference.jpg ./docs/home-photos/chicken-reference.jpg
COPY mobile ./mobile
COPY server.mjs ./
COPY scripts/dish-photo.mjs ./scripts/dish-photo.mjs
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.mjs"]
