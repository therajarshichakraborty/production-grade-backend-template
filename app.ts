import Fastify, { type FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import compress from '@fastify/compress';
import cookie from '@fastify/cookie';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import mongoose from 'mongoose';
import { env } from '@/config/env';
import { logger } from '@/config/logger';
import { swaggerConfig } from '@/config/swagger';
import { errorHandler } from '@/core/errors/error-handler';
import { authModule } from '@/features/auth/auth.module';
import { redisService } from '@/core/cache/redis';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger,
    trustProxy: true,
    disableRequestLogging: false,
    bodyLimit: 10 * 1024 * 1024,
    ignoreTrailingSlash: true,
    ignoreDuplicateSlashes: true,
    requestIdHeader: 'x-request-id',
    requestIdLogLabel: 'requestId',
  });

  app.setErrorHandler(errorHandler);

  await app.register(cors, {
    origin: env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(','),
    credentials: true,
  });

  await app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === 'production',
  });

  await app.register(compress);

  await app.register(cookie, {
    secret: env.JWT_SECRET,
    parseOptions: {},
  });

  await app.register(jwt, {
    secret: env.JWT_SECRET,
    cookie: {
      cookieName: 'token',
      signed: false,
    },
    sign: {
      expiresIn: env.JWT_EXPIRES_IN,
    },
  });

  let redisClient;
  try {
    redisClient = redisService.getClient();
  } catch {
    // Fallback to in-memory rate limiting if Redis client is not initialized
  }

  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX,
    timeWindow: env.RATE_LIMIT_WINDOW,
    redis: redisClient,
  });

  // -------------------------
  // Swagger Documentation
  // -------------------------
  await app.register(swagger, swaggerConfig);

  await app.register(swaggerUi, {
    routePrefix: `${env.API_PREFIX}/docs`,
    uiConfig: {
      docExpansion: 'list',
      deepLinking: false,
    },
  });

  // -------------------------
  // Register Modules / Routes
  // -------------------------
  await app.register(authModule, { prefix: `${env.API_PREFIX}/auth` });

  // Base Routes
  app.get('/', async () => {
    return {
      name: env.APP_NAME,
      version: '1.0.0',
      status: 'active',
    };
  });

  app.get(`${env.API_PREFIX}/health`, async (request, reply) => {
    const mongoConnected = mongoose.connection.readyState === 1;
    let redisConnected = false;
    try {
      const client = redisService.getClient();
      redisConnected = client.isOpen;
    } catch {
      // Redis not initialized or connected
    }

    const isHealthy = mongoConnected && redisConnected;

    if (!isHealthy) {
      reply.status(503);
    }

    return {
      status: isHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services: {
        database: mongoConnected ? 'up' : 'down',
        cache: redisConnected ? 'up' : 'down',
      },
    };
  });

  return app;
}

export default buildApp;
