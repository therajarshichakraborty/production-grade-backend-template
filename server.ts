import { env } from '@/config/env';
import { logger } from '@/config/logger';
import { connectDatabase, disconnectDatabase } from '@/core/database/db.config';
import { redisService } from '@/core/cache/redis';
import { buildApp } from '@/app';

const startServer = async (): Promise<void> => {
  try {
    await connectDatabase();
    await redisService.connect();

    const app = await buildApp();

    await app.listen({
      host: env.HOST,
      port: env.PORT,
    });

    logger.info(
      {
        host: env.HOST,
        port: env.PORT,
        environment: env.NODE_ENV,
      },
      'Server started successfully',
    );

    const shutdown = async (signal: string) => {
      logger.info({ signal }, 'Shutting down server...');

      await app.close();
      logger.info('Fastify server connection closed.');

      await redisService.disconnect();
      await disconnectDatabase();

      process.exit(0);
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    logger.fatal({ error }, 'Failed to start server');
    process.exit(1);
  }
};

void startServer();
