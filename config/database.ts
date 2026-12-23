import { env } from './env';

export const databaseConfig = {
  uri: env.MONGO_URI,
  options: {
    autoIndex: env.NODE_ENV !== 'production',
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    maxPoolSize: 20,
    minPoolSize: 5,
    maxIdleTimeMS: 60000,
    retryWrites: true,
  },
};
