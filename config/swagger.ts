import { type FastifyDynamicSwaggerOptions } from '@fastify/swagger';
import { env } from './env';

export const swaggerConfig: FastifyDynamicSwaggerOptions = {
  openapi: {
    info: {
      title: env.APP_NAME,
      description: `Production-ready API documentation for ${env.APP_NAME}`,
      version: '1.0.0',
    },
    servers: [
      {
        url: `http://${env.HOST}:${env.PORT}`,
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
};
