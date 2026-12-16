FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# generate solo necesita el esquema; la URL es un valor de relleno
RUN DATABASE_URL="postgresql://x:x@localhost:5432/x" npx prisma generate && npm run build

EXPOSE 3000
# Migraciones -> seed (idempotente) -> servidor
CMD ["sh", "-c", "npx prisma migrate deploy && npx tsx prisma/seed.ts && node dist/index.js"]