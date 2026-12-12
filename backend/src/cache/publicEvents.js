import { createHash } from 'node:crypto';

const versionKey = 'eventnest:cache:public-events:version';
const ttlSeconds = 20;

function keyFor(version, route, input) {
  const digest = createHash('sha256')
    .update(JSON.stringify([route, input]))
    .digest('hex');
  return `eventnest:cache:public-events:${version}:${digest}`;
}

export function createPublicEventCache(client, logger = console) {
  const ready = () => client?.status === 'ready';
  let warningIssued = false;
  const reportFailure = () => {
    if (!warningIssued)
      logger.warn('EventNest Redis cache unavailable; using database results.');
    warningIssued = true;
  };

  return {
    async read(route, input, load) {
      if (!ready()) return load();

      let version;
      let key;
      try {
        version = (await client.get(versionKey)) ?? '0';
        key = keyFor(version, route, input);
        const cached = await client.get(key);
        warningIssued = false;
        if (cached !== null) return JSON.parse(cached);
      } catch {
        reportFailure();
        return load();
      }

      const value = await load();
      if (!ready()) return value;
      try {
        const currentVersion = (await client.get(versionKey)) ?? '0';
        if (currentVersion === version)
          await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
        warningIssued = false;
      } catch {
        reportFailure();
      }
      return value;
    },
    async invalidate() {
      if (!ready()) return;
      try {
        await client.incr(versionKey);
        warningIssued = false;
      } catch {
        reportFailure();
      }
    },
  };
}
