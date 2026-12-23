import { type FastifyReply, type FastifyRequest } from 'fastify';
import { UnauthorizedError } from '@/core/errors/app-error';

export async function authGuard(request: FastifyRequest, _reply: FastifyReply) {
  try {
    await request.jwtVerify();
  } catch (error) {
    throw new UnauthorizedError('Invalid or expired authentication token');
  }
}
