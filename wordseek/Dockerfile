# WordSeek next to Mogger Games. Started by ../games.sh, which also brings Postgres and Redis.
FROM oven/bun:1.4.4-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile && rm -rf /root/.bun/install/cache
COPY . .
USER bun
# The tables first, then the bot. If Postgres or Mogger Games is not there yet it stops, and Docker starts it again.
CMD ["sh", "-c", "bun run db:migrate latest && exec bun run src/index.ts"]
