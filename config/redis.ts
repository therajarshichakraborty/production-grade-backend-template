import { env } from './env';

export const redisConfig = {
  url: env.REDIS_URL,
  options: {
    maxRetriesPerRequest: null, // Essential for BullMQ compatibility
    enableReadyCheck: true,
  },
};
