import { type FastifyInstance } from 'fastify';
import { authRoutes } from './routes/auth.routes';

export async function authModule(app: FastifyInstance) {
  await app.register(authRoutes);
}
