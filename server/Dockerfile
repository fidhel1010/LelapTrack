# The API only uses Bun's built-in modules (SQL, password hashing), so there is nothing to install.
FROM oven/bun:1.4-alpine
WORKDIR /app
COPY server ./server
COPY db ./db
USER bun
EXPOSE 8787
CMD ["bun", "server/index.ts"]
