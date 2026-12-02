FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.base.json ./
COPY api/package.json ./api/package.json
COPY batch/package.json ./batch/package.json
COPY web/package.json ./web/package.json
RUN npm ci --no-audit --no-fund
COPY web ./web
ARG VITE_GA_ID=""
ENV VITE_GA_ID=$VITE_GA_ID
RUN npm run build -w web

FROM nginx:1.27-alpine AS runtime
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html
EXPOSE 80
