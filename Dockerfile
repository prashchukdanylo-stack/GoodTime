FROM node:22-slim AS builder

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json prisma.config.ts ./
COPY migrations ./migrations
COPY src/errors.ts src/players.ts src/server.ts ./src/
COPY src/prisma ./src/prisma
COPY src/repositories ./src/repositories
COPY src/services ./src/services
COPY src/utils ./src/utils
COPY src/validation ./src/validation

RUN npm run docker:emit


FROM node:22-slim AS runner

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY tsconfig.json prisma.config.ts ./
COPY migrations ./migrations
COPY src/errors.ts src/players.ts src/server.ts ./src/
COPY --from=builder /app/src/prisma ./src/prisma
COPY src/repositories ./src/repositories
COPY src/services ./src/services
COPY src/utils ./src/utils
COPY src/validation ./src/validation

EXPOSE 3000

CMD ["sh", "-c", "npm run docker:migrate && npm run seed && npm run server"]