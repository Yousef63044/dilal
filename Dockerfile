# دِلَال — single-container build (API + built client + SQLite on a volume)
FROM node:22-slim AS build
WORKDIR /app
# better-sqlite3 ships prebuilt binaries; keep build tools available just in case
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY . .
RUN npm install --no-save vite @vitejs/plugin-react && npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/server ./server
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/client/dist ./client/dist
COPY --from=build /app/client/public ./client/public
VOLUME ["/app/data"]
EXPOSE 3001
CMD ["node", "scripts/start.js"]
