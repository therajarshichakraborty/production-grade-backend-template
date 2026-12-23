import mongoose from 'mongoose';
import { databaseConfig } from '@/config/database';
import { logger } from '@/config/logger';

export const connectDatabase = async (): Promise<void> => {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(databaseConfig.uri, databaseConfig.options);

    logger.info('MongoDB connected successfully');
  } catch (error) {
    logger.fatal({ error }, 'Failed to connect to MongoDB');
    process.exit(1);
  }
};

mongoose.connection.on('connected', () => { logger.info('MongoDB connection established')});
mongoose.connection.on('disconnected', () => {logger.warn('MongoDB connection lost/disconnected')});
mongoose.connection.on('reconnected', () => {logger.info('MongoDB connection reestablished')});
mongoose.connection.on('error', (error) => { logger.error({ error }, 'MongoDB connection error occurred')});

export const disconnectDatabase = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    logger.info('MongoDB connection closed.');
  }
};
