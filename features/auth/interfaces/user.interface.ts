import { type Document, type Model } from 'mongoose';

export interface UserAttributes {
  name: string;
  email: string;
  password?: string;
  role: 'user' | 'admin';
  refreshToken?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface UserDocument extends Omit<UserAttributes, 'password'>, Document {
  password: string;
  comparePassword(password: string): Promise<boolean>;
}

export type UserModel = Model<UserDocument>;
