FROM node:24-alpine
WORKDIR /app
# Pick up Alpine security fixes newer than the base image.
RUN apk upgrade --no-cache
COPY package.json ./
# npm is only needed to install; removing it drops its bundled deps (tar, glob, ...) from the runtime image.
RUN npm install --omit=dev --no-audit --no-fund \
 && rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /root/.npm
COPY . .
CMD ["node", "--require", "./tracing.js", "server.js"]
