# Build stage. deploy/release.sh builds only this stage and copies dist/ out
# into a new release folder on the host.
FROM node:22-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
# Item pages and sitemaps come from live data, so every release passes a new
# value here to stop Docker from reusing a cached build with stale content.
ARG CACHE_BUST=manual
RUN echo "build $CACHE_BUST" && npm run build

# Standalone image for local testing. Production runs a stock nginx
# container that serves the release folders instead (see docker-compose.yml).
FROM nginx:alpine

COPY --from=builder /app/dist /srv/site/current
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
