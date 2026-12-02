FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY api/package.json ./api/package.json
COPY batch/package.json ./batch/package.json
COPY web/package.json ./web/package.json
RUN npm ci --no-audit --no-fund
COPY batch ./batch
RUN npm run build -w batch && npm prune --omit=dev --no-audit --no-fund

FROM node:24-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/batch/dist ./batch/dist
COPY --from=build /app/batch/package.json ./batch/package.json
WORKDIR /app/batch
USER node
ENTRYPOINT ["node", "dist/index.js"]
CMD ["generate"]
