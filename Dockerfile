# One Hope public server: game page + online Retro Fighter (HTTP) + party hub (/ws), all on one port.
# Cloud Run: see docs/Public-Server.md. Keep it to ONE instance: matches and party rooms live in memory.
FROM node:22-slim
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN cd server && npm ci --omit=dev
COPY server/src server/src
COPY server/public server/public
COPY party/package.json party/party-rules.js party/
COPY shared shared
COPY web/index.html web/index.html
COPY audio audio
COPY assets assets
ENV HOST=0.0.0.0 PORT=8080 NODE_ENV=production
EXPOSE 8080
CMD ["node", "server/src/server.js"]
