# syntax=docker/dockerfile:1

FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-slim AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl
RUN DATABASE_URL="postgresql://prisma:prisma@localhost:5432/prisma" npx prisma generate
RUN npm run build

FROM node:24-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY prisma ./prisma
COPY prisma.config.ts ./
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl
RUN npm ci --omit=dev && DATABASE_URL="postgresql://prisma:prisma@localhost:5432/prisma" npx prisma generate
COPY --from=builder /app/.next ./.next
COPY public ./public
COPY src/lib ./src/lib
COPY next.config.ts ./
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
