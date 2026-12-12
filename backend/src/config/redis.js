import Redis from 'ioredis';
import { URL } from 'node:url';

export function loadRedisConfig(env = process.env) {
  if (!env.REDIS_URL?.trim()) return null;

  const url = env.REDIS_URL.trim();
  try {
    const parsed = new URL(url);
    if (!['redis:', 'rediss:'].includes(parsed.protocol) || !parsed.hostname) {
      throw new Error('Invalid Redis URL');
    }
  } catch {
    throw new Error('REDIS_URL must be a valid redis:// or rediss:// URL');
  }

  return { url };
}

export async function connectRedis(config, logger = console) {
  const client = new Redis(config.url, {
    lazyConnect: true,
    connectTimeout: 2000,
    commandTimeout: 250,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
  });
  client.on('error', () => {
    logger.error('EventNest Redis connection error.');
  });

  try {
    await client.connect();
    return client;
  } catch (error) {
    client.disconnect();
    throw new Error('Redis could not be reached', { cause: error });
  }
}
