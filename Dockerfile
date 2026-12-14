# The admin console (static files), served on port 80 inside the Docker network. The main Caddy (pebblo-frontend)
# answers on ADMIN_DOMAIN with HTTPS and passes requests here. Built by pebblo-backend/deploy/compose.yml.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . ./
ARG VITE_API_URL
ARG VITE_APP_URL
RUN test -n "$VITE_API_URL" || (echo "Set --build-arg VITE_API_URL" && exit 1)
RUN npm run build

FROM caddy:2-alpine
COPY --from=build /app/dist /srv/admin
COPY Caddyfile /etc/caddy/Caddyfile
