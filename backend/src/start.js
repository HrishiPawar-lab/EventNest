import mongoose from 'mongoose';
import { clerkMiddleware, createClerkClient } from '@clerk/express';
import { createApp } from './app.js';
import { configureCloudinary } from './config/cloudinary.js';
import { startReservationExpiryWorker } from './features/reservations/worker.js';
import { startPurchaseEmailWorker } from './features/notifications/purchaseEmail.js';
import { connectRedis as connectRedisClient } from './config/redis.js';

export async function startServer(
  config,
  {
    connect = (uri) =>
      mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 }),
    disconnect = () => mongoose.disconnect(),
    connectRedis = connectRedisClient,
    disconnectRedis = (client) => client.quit(),
    makeClerkMiddleware = clerkMiddleware,
    configureMedia = configureCloudinary,
    startExpiryWorker = startReservationExpiryWorker,
    startEmailWorker = startPurchaseEmailWorker,
    logger = console,
  } = {},
) {
  if (config.cloudinary) configureMedia(config.cloudinary);
  await connect(config.mongodbUri);

  let redisClient;
  try {
    if (config.redis) {
      try {
        redisClient = await connectRedis(config.redis, logger);
      } catch {
        logger.warn('EventNest Redis unavailable; continuing without cache.');
      }
    }
    return await new Promise((resolve, reject) => {
      const clerkClient = config.clerk?.secretKey
        ? createClerkClient({ secretKey: config.clerk.secretKey })
        : undefined;
      const server = createApp({
        frontendOrigin: config.frontendOrigin,
        webhookSigningSecret: config.clerk?.webhookSigningSecret,
        clerkClient,
        clerkSessionMiddleware: config.clerk?.publishableKey
          ? makeClerkMiddleware({
              publishableKey: config.clerk.publishableKey,
              clerkClient,
            })
          : undefined,
        mediaConfigured: Boolean(config.cloudinary),
        razorpayConfig: config.razorpay,
        redisClient,
      }).listen(config.port);
      const onError = (error) => {
        server.off('listening', onListening);
        reject(error);
      };
      const onListening = () => {
        server.off('error', onError);
        const stopExpiryWorker = startExpiryWorker();
        server.once('close', stopExpiryWorker);
        const stopEmailWorker = startEmailWorker(config.email, { logger });
        server.once('close', stopEmailWorker);
        server.redisClient = redisClient;
        resolve(server);
      };
      server.once('listening', onListening);
      server.once('error', onError);
    });
  } catch (startError) {
    const cleanupErrors = [];
    if (redisClient) {
      try {
        await disconnectRedis(redisClient);
      } catch (error) {
        cleanupErrors.push(error);
      }
    }
    try {
      await disconnect();
    } catch (disconnectError) {
      cleanupErrors.push(disconnectError);
    }
    if (cleanupErrors.length)
      throw new AggregateError(
        [startError, ...cleanupErrors],
        'Server startup and connection cleanup failed',
        { cause: startError },
      );
    throw startError;
  }
}
