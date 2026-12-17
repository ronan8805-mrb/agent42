# ANSR voice server. Build from this folder (Railway: Root Directory = voice).
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY tsconfig.json ./
COPY src ./src
COPY assets ./assets
EXPOSE 8080
CMD ["npx", "tsx", "src/index.ts"]
