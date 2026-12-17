# Serves the built site with nginx. Build the site first (`npm run build`, the
# `build` CI job): it needs the git submodules and the git history for
# "last updated" dates, which the Docker build context does not have.
FROM nginx:1.27-alpine
COPY deploy/nginx/docs.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY docs/.vitepress/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/healthz >/dev/null || exit 1
