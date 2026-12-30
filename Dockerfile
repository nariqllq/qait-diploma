FROM node:24-slim AS build
WORKDIR /app
COPY . .
RUN npm ci --include=dev --prefix src/web && npm run build --prefix src/web \
 && npm ci --omit=dev --prefix src/review-service && npm ci --omit=dev --prefix src/gateway \
 && rm -rf src/web/node_modules && mkdir data

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production QAIT_PUBLIC=1 DATA_DIR=/app/data
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/data ./data
USER node
CMD ["node", "src/gateway/src/start.ts"]
