import { type FastifyReply, type FastifyRequest } from 'fastify';
import { authService } from '../services/auth.service';
import { User } from '../models/user.model';
import { NotFoundError } from '@/core/errors/app-error';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from '../schemas/auth.schema';

export async function handleRegister(request: FastifyRequest, reply: FastifyReply) {
  // Validate request body
  const body = registerSchema.parse(request.body);

  const user = await authService.register(body);

  return reply.status(201).send({
    success: true,
    message: 'User registered successfully',
    data: { user },
  });
}

export async function handleLogin(request: FastifyRequest, reply: FastifyReply) {
  // Validate request body
  const body = loginSchema.parse(request.body);

  const { accessToken, refreshToken, user } = await authService.login(body);

  // Set HTTP-only secure cookie for refresh token
  const isProd = process.env.NODE_ENV === 'production';
  reply.setCookie('refreshToken', refreshToken, {
    path: '/',
    secure: isProd,
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60, // 7 days matching token expiration
  });

  return reply.send({
    success: true,
    message: 'Logged in successfully',
    data: {
      accessToken,
      user,
    },
  });
}

export async function handleRefresh(request: FastifyRequest, reply: FastifyReply) {
  // Retrieve token from request body or cookies
  let token = (request.cookies.refreshToken) || null;

  if (!token) {
    const body = refreshTokenSchema.parse(request.body);
    token = body.refreshToken;
  }

  const { accessToken, refreshToken: newRefreshToken } = await authService.refresh(token);

  // Set HTTP-only secure cookie for new refresh token
  const isProd = process.env.NODE_ENV === 'production';
  reply.setCookie('refreshToken', newRefreshToken, {
    path: '/',
    secure: isProd,
    httpOnly: true,
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60,
  });

  return reply.send({
    success: true,
    data: {
      accessToken,
    },
  });
}

export async function handleLogout(request: FastifyRequest, reply: FastifyReply) {
  // request.user is set by jwtVerify in the authGuard
  const user = request.user as { userId: string };

  await authService.logout(user.userId);

  // Clear cookie
  reply.clearCookie('refreshToken', {
    path: '/',
  });

  return reply.send({
    success: true,
    message: 'Logged out successfully',
  });
}

export async function handleMe(request: FastifyRequest, reply: FastifyReply) {
  const userPayload = request.user as { userId: string };
  const user = await User.findById(userPayload.userId);
  if (!user) {
    throw new NotFoundError('User not found');
  }

  return reply.send({
    success: true,
    data: { user },
  });
}
