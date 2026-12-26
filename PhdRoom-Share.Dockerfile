FROM docker.arvancloud.ir/nginx:1.27-alpine

COPY deploy/public_nginx.conf.template /etc/phdroom/templates/default.conf.template
COPY deploy/public-config.js.template /etc/phdroom/templates/public-config.js.template
COPY deploy/40-phdroom-public-config.sh /docker-entrypoint.d/40-phdroom-public-config.sh
COPY PhdRoom-Share.html /usr/share/nginx/html/PhdRoom-Share.html
RUN ln -sf PhdRoom-Share.html /usr/share/nginx/html/index.html \
    && chmod +x /docker-entrypoint.d/40-phdroom-public-config.sh

EXPOSE 80
