FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY api/package.json ./api/package.json
COPY batch/package.json ./batch/package.json
COPY web/package.json ./web/package.json
RUN npm ci --no-audit --no-fund
COPY api ./api
RUN npm run build -w api && npm prune --omit=dev --no-audit --no-fund

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/api/dist ./api/dist
COPY --from=build /app/api/migrations ./api/migrations
COPY --from=build /app/api/package.json ./api/package.json
WORKDIR /app/api
USER node
EXPOSE 3001
CMD ["node", "dist/index.js"]
