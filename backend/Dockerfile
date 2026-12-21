FROM node:20-alpine

WORKDIR /app

# Install production dependencies first for better Docker layer caching.
COPY package*.json ./
RUN npm ci --omit=dev

# Copy application source and SQL migrations.
COPY src ./src
COPY database ./database

ENV NODE_ENV=production
EXPOSE 5000

# Run pending migrations, seed admin if missing, then start the API server.
CMD ["sh", "-c", "node database/migrate.js && node database/seed.js && node src/server.js"]
