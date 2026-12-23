import { type FastifyInstance } from 'fastify';
import {
  handleRegister,
  handleLogin,
  handleRefresh,
  handleLogout,
  handleMe,
} from '../controllers/auth.controller';
import { authGuard } from '@/features/auth/guards/auth.guard';

export async function authRoutes(app: FastifyInstance) {
  // Public Routes
  app.post('/register', handleRegister);
  app.post('/login', handleLogin);
  app.post('/refresh', handleRefresh);

  // Protected Routes
  app.register(async (protectedApp) => {
    protectedApp.addHook('preHandler', authGuard);

    protectedApp.post('/logout', handleLogout);
    protectedApp.get('/me', handleMe);
  });
}
