import { createClient, type RedisClientType } from 'redis';
import { redisConfig } from '@/config/redis';
import { logger } from '@/config/logger';

class RedisService {
  private client: RedisClientType | null = null;

  public async connect(): Promise<RedisClientType> {
    if (this.client) {
      return this.client;
    }

    try {
      this.client = createClient({
        url: redisConfig.url,
      });

      this.client.on('error', (err) => {
        logger.error({ err }, 'Redis client connection error');
      });

      this.client.on('connect', () => {
        logger.info('Redis connection established');
      });

      this.client.on('ready', () => {
        logger.info('✅ Redis client ready for operations');
      });

      await this.client.connect();
      return this.client;
    } catch (error) {
      logger.error({ error }, 'Failed to initialize Redis connection');
      throw error;
    }
  }

  public getClient(): RedisClientType {
    if (!this.client) {
      throw new Error('Redis client is not connected. Call connect() first.');
    }
    return this.client;
  }

  public async get(key: string): Promise<string | null> {
    try {
      return await this.getClient().get(key);
    } catch (error) {
      logger.error({ error, key }, `Redis error fetching key: ${key}`);
      return null;
    }
  }

  public async set(
    key: string,
    value: string,
    ttlSeconds?: number,
  ): Promise<boolean> {
    try {
      if (ttlSeconds) {
        await this.getClient().set(key, value, {
          EX: ttlSeconds,
        });
      } else {
        await this.getClient().set(key, value);
      }
      return true;
    } catch (error) {
      logger.error({ error, key }, `Redis error setting key: ${key}`);
      return false;
    }
  }

  public async del(key: string): Promise<boolean> {
    try {
      const result = await this.getClient().del(key);
      return result > 0;
    } catch (error) {
      logger.error({ error, key }, `Redis error deleting key: ${key}`);
      return false;
    }
  }

  public async disconnect(): Promise<void> {
    if (this.client) {
      await this.client.disconnect();
      logger.info('Redis client disconnected');
      this.client = null;
    }
  }
}

export const redisService = new RedisService();
