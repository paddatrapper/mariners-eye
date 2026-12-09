#======================================================================================#
# Frontend builder
#======================================================================================#
FROM node:26-trixie AS frontend

WORKDIR /build

RUN npm install -g corepack && corepack enable

COPY .yarnrc.yml package.json yarn.lock .
RUN --mount=type=cache,target=/root/.cache/yarn \
    YARN_CACHE_FOLDER=/root/.cache/yarn yarn install --immutable

COPY . .
RUN --mount=type=cache,target=/root/.cache/yarn \
    YARN_CACHE_FOLDER=/root/.cache/yarn yarn build

#======================================================================================#
# Production image
#======================================================================================#
FROM nginxinc/nginx-unprivileged:1.30-alpine AS mariners-eye

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=frontend /build/dist /usr/share/nginx/html
