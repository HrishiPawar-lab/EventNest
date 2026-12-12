import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../app.js';
import { createPublicEventCache } from './publicEvents.js';

function fakeRedis() {
  const values = new Map();
  return {
    status: 'ready',
    values,
    async get(key) {
      return values.get(key) ?? null;
    },
    async set(key, value, mode, ttl) {
      assert.equal(mode, 'EX');
      assert.equal(ttl, 20);
      values.set(key, value);
    },
    async incr(key) {
      const next = Number(values.get(key) ?? 0) + 1;
      values.set(key, String(next));
      return next;
    },
  };
}

test('matched public event routes cache successful responses and event writes invalidate them', async (t) => {
  const redisClient = fakeRedis();
  const calls = { list: 0, nearby: 0, detail: 0 };
  let privateReads = 0;
  let qrReads = 0;
  const eventId = '507f191e810c19729de860ea';
  let eventName = 'First name';
  const app = createApp({
    redisClient,
    eventService: {
      async listPublic(query) {
        calls.list += 1;
        return {
          items: [{ name: eventName }],
          total: 1,
          page: query.page,
          limit: query.limit,
        };
      },
      async listNearby() {
        calls.nearby += 1;
        return [{ name: eventName, distanceMeters: 1000 }];
      },
      async getPublic() {
        calls.detail += 1;
        return { name: eventName };
      },
      async create() {
        eventName = 'Second name';
        return { _id: eventId, name: eventName, status: 'draft' };
      },
    },
    venueService: {
      async list() {
        privateReads += 1;
        return { items: [], total: 0, page: 1, limit: 20 };
      },
    },
    paymentService: {
      async getTicketToken() {
        qrReads += 1;
        return { token: `credential-${qrReads}` };
      },
    },
    readAuth: () => ({ isAuthenticated: true, userId: 'clerk_test' }),
    userModel: {
      async findOne() {
        return {
          _id: eventId,
          roles: ['organizer'],
          accountStatus: 'active',
          verification: { emailVerified: true },
        };
      },
    },
  });
  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  for (const path of [
    '/api/events?limit=8',
    '/api/events/nearby?latitude=19&longitude=72',
    `/api/events/${eventId}`,
  ]) {
    for (let i = 0; i < 2; i += 1) {
      const response = await fetch(`${base}${path}`);
      assert.equal(response.status, 200);
      assert.match(JSON.stringify(await response.json()), /First name/);
    }
  }
  assert.deepEqual(calls, { list: 1, nearby: 1, detail: 1 });

  for (let i = 0; i < 2; i += 1) {
    const venues = await fetch(`${base}/api/venues`);
    assert.equal(venues.status, 200);
    const qr = await fetch(`${base}/api/tickets/${eventId}/qr`);
    assert.equal(qr.status, 200);
    assert.equal(qr.headers.get('Cache-Control'), 'no-store');
    assert.deepEqual(await qr.json(), {
      data: { token: `credential-${i + 1}` },
    });
  }
  assert.equal(privateReads, 2);
  assert.equal(qrReads, 2);

  const created = await fetch(`${base}/api/organizer/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      venueId: eventId,
      name: 'Second name',
      startDate: '2027-02-01T18:00:00.000Z',
      endDate: '2027-02-01T21:00:00.000Z',
      maxAttendees: 10,
      ticketPrice: 100,
    }),
  });
  assert.equal(created.status, 201);

  for (const path of [
    '/api/events?limit=8',
    '/api/events/nearby?latitude=19&longitude=72',
    `/api/events/${eventId}`,
  ]) {
    const response = await fetch(`${base}${path}`);
    assert.equal(response.status, 200);
    assert.match(JSON.stringify(await response.json()), /Second name/);
  }
  assert.deepEqual(calls, { list: 2, nearby: 2, detail: 2 });
});

test('cache bypasses missing and failed Redis without changing database responses', async () => {
  const redisClient = fakeRedis();
  const warnings = [];
  const cache = createPublicEventCache(redisClient, {
    warn: (message) => warnings.push(message),
  });
  let loads = 0;
  const load = async () => ({ number: ++loads });

  assert.deepEqual(await cache.read('list', {}, load), { number: 1 });
  assert.deepEqual(await cache.read('list', {}, load), { number: 1 });
  redisClient.status = 'reconnecting';
  assert.deepEqual(await cache.read('list', {}, load), { number: 2 });
  await cache.invalidate();
  redisClient.status = 'ready';
  redisClient.get = async () => {
    throw new Error('Redis is down');
  };
  assert.deepEqual(await cache.read('list', {}, load), { number: 3 });
  assert.deepEqual(await cache.read('list', {}, load), { number: 4 });
  assert.deepEqual(warnings, [
    'EventNest Redis cache unavailable; using database results.',
  ]);

  const absent = createPublicEventCache(null);
  assert.deepEqual(await absent.read('list', {}, load), { number: 5 });
});

test('an invalidation during a cache miss cannot store an older result', async () => {
  const redisClient = fakeRedis();
  const cache = createPublicEventCache(redisClient);
  let loads = 0;
  const first = await cache.read('detail', 'event-1', async () => {
    loads += 1;
    await cache.invalidate();
    return { name: 'Before update' };
  });
  assert.deepEqual(first, { name: 'Before update' });
  assert.deepEqual(
    await cache.read('detail', 'event-1', async () => {
      loads += 1;
      return { name: 'After update' };
    }),
    { name: 'After update' },
  );
  assert.equal(loads, 2);
});
