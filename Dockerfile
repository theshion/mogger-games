FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production DATA_DIR=/data NODE_OPTIONS=--no-warnings
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && mkdir /data && chown node /data
COPY server ./server
COPY public ./public
USER node
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=4s CMD wget -qO- http://127.0.0.1:8080/health || exit 1
CMD ["node", "server/index.js"]
