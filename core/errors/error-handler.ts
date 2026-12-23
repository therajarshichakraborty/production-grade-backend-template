import { type FastifyError, type FastifyReply, type FastifyRequest } from 'fastify';
import { logger } from '@/config/logger';
import { AppError } from './app-error';

export function errorHandler(
  error: FastifyError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  // Log the error
  logger.error(
    {
      err: error,
      request: {
        method: request.method,
        url: request.url,
        ip: request.ip,
      },
    },
    error.message || 'An error occurred during request processing',
  );

  // If it's a known AppError
  if (error instanceof AppError) {
    return reply.status(error.statusCode).send({
      success: false,
      statusCode: error.statusCode,
      error: error.name || 'AppError',
      message: error.message,
    });
  }

  // Handle Mongoose duplicate key errors
  if ((error as any).code === 11000) {
    const field = Object.keys((error as any).keyValue || {})[0] || 'field';
    return reply.status(409).send({
      success: false,
      statusCode: 409,
      error: 'ConflictError',
      message: `${field.charAt(0).toUpperCase() + field.slice(1)} already exists`,
    });
  }

  // Handle Fastify Validation / Schema Errors (including Zod issues if they arise)
  if (error.validation) {
    return reply.status(400).send({
      success: false,
      statusCode: 400,
      error: 'ValidationError',
      message: 'Validation failed',
      details: error.validation.map((v) => ({
        field: v.instancePath || v.params.missingProperty || 'unknown',
        message: v.message || 'Invalid value',
      })),
    });
  }

  // Fallback for unhandled/internal exceptions
  const isProd = process.env.NODE_ENV === 'production';
  return reply.status(500).send({
    success: false,
    statusCode: 500,
    error: 'InternalServerError',
    message: isProd ? 'An internal server error occurred' : error.message,
    stack: isProd ? undefined : error.stack,
  });
}
