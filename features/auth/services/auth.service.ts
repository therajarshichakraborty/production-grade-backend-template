import jwt from 'jsonwebtoken';
import { env } from '@/config/env';
import { User } from '../models/user.model';
import { type RegisterInput, type LoginInput } from '../schemas/auth.schema';
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} from '@/core/errors/app-error';
import { type UserDocument } from '../interfaces/user.interface';

interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  user: Omit<UserDocument, 'password' | 'comparePassword'>;
}

class AuthService {
  public async register(input: RegisterInput): Promise<Omit<UserDocument, 'password' | 'comparePassword'>> {
    const existingUser = await User.findOne({ email: input.email });
    if (existingUser) {
      throw new ConflictError('A user with this email address already exists');
    }

    const user = await User.create({
      name: input.name,
      email: input.email,
      password: input.password,
    });

    return user;
  }

  public async login(input: LoginInput): Promise<TokenResponse> {
    const user = await User.findOne({ email: input.email }).select('+password');
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isPasswordValid = await user.comparePassword(input.password);
    if (!isPasswordValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = this.generateTokens(user);

    user.refreshToken = tokens.refreshToken;
    await user.save();

    return {
      ...tokens,
      user,
    };
  }

  public async refresh(token: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };
      
      const user = await User.findById(decoded.userId).select('+refreshToken');
      if (!user || user.refreshToken !== token) {
        throw new UnauthorizedError('Invalid or expired refresh token');
      }

      const tokens = this.generateTokens(user);

      user.refreshToken = tokens.refreshToken;
      await user.save();

      return {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      };
    } catch (error) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }

  public async logout(userId: string): Promise<void> {
    const user = await User.findById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    user.refreshToken = undefined;
    await user.save();
  }

  private generateTokens(user: UserDocument): { accessToken: string; refreshToken: string } {
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role,
    };

    const accessToken = jwt.sign(payload, env.JWT_SECRET, {
      expiresIn: '15m', // Short-lived access token
    });

    const refreshToken = jwt.sign({ userId: user._id }, env.JWT_SECRET, {
      expiresIn: env.JWT_EXPIRES_IN, // Configured refresh token duration
    });

    return { accessToken, refreshToken };
  }
}

export const authService = new AuthService();
