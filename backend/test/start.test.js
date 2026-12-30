import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'node:net';
import { loadConfig } from '../src/config.js';
import { startServer } from '../src/start.js';

test('starts health endpoint with validated config and an injected DB connection', async () => {
  const probe = createServer().listen(0);
  await new Promise((resolve) => probe.once('listening', resolve));
  const port = probe.address().port;
  await new Promise((resolve, reject) =>
    probe.close((error) => (error ? reject(error) : resolve())),
  );

  const config = loadConfig({
    PORT: String(port),
    MONGODB_URI: 'mongodb://unused',
    CLERK_PUBLISHABLE_KEY: 'pk_test_placeholder',
    CLERK_SECRET_KEY: 'sk_test_placeholder',
    CLERK_WEBHOOK_SIGNING_SECRET: 'whsec_test_placeholder',
    CLOUDINARY_CLOUD_NAME: 'eventnest-test',
    CLOUDINARY_API_KEY: 'key-test',
    CLOUDINARY_API_SECRET: 'secret-test',
    SENDGRID_API_KEY: 'sendgrid-test-key',
    SENDGRID_FROM_EMAIL: 'tickets@example.com',
  });
  let connectedUri;
  let clerkMiddlewareOptions;
  let cloudinaryConfig;
  let emailConfig;
  let emailWorkerStopped = false;
  const server = await startServer(config, {
    configureMedia: (value) => {
      cloudinaryConfig = value;
    },
    connect: async (uri) => {
      connectedUri = uri;
    },
    makeClerkMiddleware: (options) => {
      clerkMiddlewareOptions = options;
      return (_request, _response, next) => next();
    },
    startEmailWorker: (value) => {
      emailConfig = value;
      return () => {
        emailWorkerStopped = true;
      };
    },
  });

  try {
    const response = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { status: 'ok' });
    assert.equal(connectedUri, 'mongodb://unused');
    assert.deepEqual(cloudinaryConfig, {
      cloudName: 'eventnest-test',
      apiKey: 'key-test',
      apiSecret: 'secret-test',
    });
    assert.equal(clerkMiddlewareOptions.publishableKey, 'pk_test_placeholder');
    assert.equal(clerkMiddlewareOptions.secretKey, undefined);
    assert.deepEqual(emailConfig, {
      apiKey: 'sendgrid-test-key',
      from: 'tickets@example.com',
    });
    assert.equal(
      typeof clerkMiddlewareOptions.clerkClient.users.getUser,
      'function',
    );
  } finally {
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
    assert.equal(emailWorkerStopped, true);
  }
});

test('closes MongoDB connection when HTTP port is already in use', async () => {
  const occupied = createServer().listen(0);
  await new Promise((resolve) => occupied.once('listening', resolve));

  const calls = [];
  try {
    await assert.rejects(
      startServer(
        { port: occupied.address().port, mongodbUri: 'mongodb://unused' },
        {
          connect: async () => {
            calls.push('connect');
          },
          disconnect: async () => {
            calls.push('disconnect');
          },
        },
      ),
      { code: 'EADDRINUSE' },
    );
    assert.deepEqual(calls, ['connect', 'disconnect']);
  } finally {
    await new Promise((resolve, reject) =>
      occupied.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

test('connects configured Redis before listening and closes it on startup failure', async () => {
  const calls = [];
  const redisConfig = { url: 'redis://localhost:6379' };
  const redisClient = {};
  const server = await startServer(
    { port: 0, mongodbUri: 'mongodb://unused', redis: redisConfig },
    {
      connect: async () => calls.push('mongo connect'),
      connectRedis: async (config) => {
        assert.equal(config, redisConfig);
        calls.push('redis connect');
        return redisClient;
      },
      startExpiryWorker: () => () => {},
    },
  );
  try {
    assert.deepEqual(calls, ['mongo connect', 'redis connect']);
    assert.equal(server.redisClient, redisClient);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const occupied = createServer().listen(0);
  await new Promise((resolve) => occupied.once('listening', resolve));
  calls.length = 0;
  try {
    await assert.rejects(
      startServer(
        {
          port: occupied.address().port,
          mongodbUri: 'mongodb://unused',
          redis: redisConfig,
        },
        {
          connect: async () => calls.push('mongo connect'),
          connectRedis: async () => {
            calls.push('redis connect');
            return redisClient;
          },
          disconnectRedis: async (client) => {
            assert.equal(client, redisClient);
            calls.push('redis disconnect');
          },
          disconnect: async () => calls.push('mongo disconnect'),
        },
      ),
      { code: 'EADDRINUSE' },
    );
    assert.deepEqual(calls, [
      'mongo connect',
      'redis connect',
      'redis disconnect',
      'mongo disconnect',
    ]);
  } finally {
    await new Promise((resolve) => occupied.close(resolve));
  }
});

test('starts without cache when configured Redis cannot connect', async () => {
  const calls = [];
  const server = await startServer(
    {
      port: 0,
      mongodbUri: 'mongodb://unused',
      redis: { url: 'redis://localhost:6379' },
    },
    {
      connect: async () => calls.push('mongo connect'),
      connectRedis: async () => {
        calls.push('redis connect');
        throw new Error('Redis could not be reached');
      },
      startExpiryWorker: () => () => {},
      logger: {
        warn: (message) => calls.push(message),
      },
    },
  );
  try {
    assert.equal(server.redisClient, undefined);
    assert.deepEqual(calls, [
      'mongo connect',
      'redis connect',
      'EventNest Redis unavailable; continuing without cache.',
    ]);
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/health`,
    );
    assert.equal(response.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
