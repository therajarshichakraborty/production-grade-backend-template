# Build Stage
FROM oven/bun:1.1-alpine AS builder
WORKDIR /app

# Copy configuration files for install
COPY package.json bun.lock tsconfig.json ./

# Install all dependencies (including devDependencies for build)
RUN bun install --frozen-lockfile

# Copy the rest of the source code (using .dockerignore to skip node_modules/dist)
COPY . .

# Build the application
RUN bun run build

# Production Stage
FROM oven/bun:1.1-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

# Copy configuration files and install production dependencies only
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# Copy built code from builder stage
COPY --from=builder /app/dist ./dist

# Use non-root bun user for security
USER bun

# Expose port (must match PORT env var, defaults to 5000)
EXPOSE 5000

# Start the application using built ESM bundle
CMD ["bun", "dist/server.js"]