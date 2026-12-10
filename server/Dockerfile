FROM node:24-slim AS build
WORKDIR /app
RUN npm install --global typescript@5.9.3
COPY server ./server
COPY shared ./shared
WORKDIR /app/server
RUN tsc -p tsconfig.json

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/server/dist ./dist
EXPOSE 3000
CMD ["node", "dist/server/src/index.js"]
