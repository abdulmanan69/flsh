# static page + basic auth, nothing else
FROM nginx:1.27-alpine

RUN apk add --no-cache openssl

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY docker/auth.sh /docker-entrypoint.d/40-auth.sh
RUN chmod +x /docker-entrypoint.d/40-auth.sh \
 && sed -i 's/\r$//' /docker-entrypoint.d/40-auth.sh

COPY index.html flsh.html app.js app.css /usr/share/nginx/html/
COPY assets /usr/share/nginx/html/assets
COPY vendor /usr/share/nginx/html/vendor
COPY build/artifacts.js build/sources.js build/verify.js build/logo-data.js /usr/share/nginx/html/build/

EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1/healthz || exit 1
