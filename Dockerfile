# ---- Stage 1: Build the React frontend ----
FROM node:20-alpine AS frontend-build
WORKDIR /build
COPY app/package.json ./
RUN npm install --legacy-peer-deps
COPY app/ ./
RUN npx vite build

# ---- Stage 2: Production server ----
FROM node:20-alpine AS production
WORKDIR /app

COPY server/package.json ./
RUN npm install

COPY server/ ./server/
COPY --from=frontend-build /build/dist ./dist

EXPOSE 3000
CMD ["npx", "tsx", "server/index.ts"]
