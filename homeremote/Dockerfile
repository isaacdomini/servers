FROM node:22-alpine
WORKDIR /app
COPY server.js kitchen.js config.json ./
COPY public ./public
ENV NODE_ENV=production PORT=8099 DATA_DIR=/data
USER node
EXPOSE 8099
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8099/healthz || exit 1
CMD ["node", "server.js"]
