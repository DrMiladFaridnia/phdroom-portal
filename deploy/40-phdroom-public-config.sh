#!/bin/sh
set -eu

envsubst '${API_PROXY_URL} ${TEMPLATE_LOGIN_URL} ${ADMIN_LOGIN_URL}' \
  < /etc/phdroom/templates/default.conf.template \
  > /etc/nginx/conf.d/default.conf

envsubst '${TEMPLATE_LOGIN_URL} ${ADMIN_LOGIN_URL}' \
  < /etc/phdroom/templates/public-config.js.template \
  > /usr/share/nginx/html/public-config.js
